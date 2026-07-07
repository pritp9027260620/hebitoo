"""
Habitoo backend regression tests.
Covers: users, habits, completions, milestones, program packs, alarms,
badges, weekly summary, AI motivate, register-push.
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "http://localhost:8001").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def user(session):
    r = session.post(f"{API}/users", json={"nickname": "TEST_user", "avatar_emoji": "🦊"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert "id" in data and data["nickname"] == "TEST_user"
    return data


# ---------- root ----------
def test_root(session):
    r = session.get(f"{API}/")
    assert r.status_code == 200
    assert "message" in r.json()


# ---------- Users ----------
class TestUsers:
    def test_create_user_seeds_milestone(self, session):
        r = session.post(f"{API}/users", json={"nickname": "TEST_seed"})
        assert r.status_code == 200
        uid = r.json()["id"]
        ms = session.get(f"{API}/milestones", params={"user_id": uid})
        assert ms.status_code == 200
        titles = [m["title"] for m in ms.json()]
        assert "First 100 XP" in titles, f"Default milestone missing: {titles}"

    def test_get_user(self, session, user):
        r = session.get(f"{API}/users/{user['id']}")
        assert r.status_code == 200
        assert r.json()["nickname"] == "TEST_user"

    def test_get_user_404(self, session):
        r = session.get(f"{API}/users/does-not-exist-uuid")
        assert r.status_code == 404


# ---------- Habits ----------
class TestHabits:
    def test_create_habit(self, session, user):
        r = session.post(f"{API}/habits", json={
            "user_id": user["id"], "title": "TEST_drink water",
            "difficulty": "easy", "icon": "💧",
        })
        assert r.status_code == 200, r.text
        h = r.json()
        assert h["title"] == "TEST_drink water"
        assert h["user_id"] == user["id"]
        pytest.habit_id = h["id"]

    def test_habits_today_includes_daily(self, session, user):
        r = session.get(f"{API}/habits/today", params={"user_id": user["id"]})
        assert r.status_code == 200
        ids = [h["id"] for h in r.json()]
        assert pytest.habit_id in ids

    def test_complete_habit_awards_xp(self, session, user):
        r = session.post(f"{API}/habits/{pytest.habit_id}/complete")
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["points_earned"] == 10
        assert data["coins_earned"] == 2
        assert data["streak"] >= 1
        assert data["motivation_meter"] >= 15
        assert "message" in data and data["message"]
        # first_habit badge on first completion
        codes = [b["code"] for b in data.get("new_badges", [])]
        assert "first_habit" in codes, f"first_habit missing: {codes}"

    def test_complete_habit_twice_same_day_400(self, session):
        r = session.post(f"{API}/habits/{pytest.habit_id}/complete")
        assert r.status_code == 400
        assert "Already completed" in r.text

    def test_completions_today(self, session, user):
        r = session.get(f"{API}/completions/today", params={"user_id": user["id"]})
        assert r.status_code == 200
        completions = r.json()
        assert len(completions) >= 1
        assert any(c["habit_id"] == pytest.habit_id for c in completions)

    def test_user_points_updated(self, session, user):
        r = session.get(f"{API}/users/{user['id']}")
        assert r.status_code == 200
        data = r.json()
        assert data["points"] >= 10
        assert data["coins"] >= 2
        assert data["streak_count"] >= 1


# ---------- Milestones ----------
class TestMilestones:
    def test_create_and_progress_milestone(self, session, user):
        # Create custom milestone with target=1
        r = session.post(f"{API}/milestones", json={
            "user_id": user["id"], "title": "TEST_ms",
            "target_value": 1, "reward_label": "Tester",
        })
        assert r.status_code == 200
        # Complete a new habit to tick progress
        h = session.post(f"{API}/habits", json={
            "user_id": user["id"], "title": "TEST_ms_habit",
        }).json()
        c = session.post(f"{API}/habits/{h['id']}/complete")
        assert c.status_code == 200
        # Check milestone completed
        ms = session.get(f"{API}/milestones", params={"user_id": user["id"]})
        completed_titles = [m["title"] for m in ms.json() if m["is_completed"]]
        assert "TEST_ms" in completed_titles, f"milestone not marked complete: {ms.json()}"


# ---------- Program Packs ----------
class TestProgramPacks:
    def test_list_packs(self, session):
        r = session.get(f"{API}/program-packs")
        assert r.status_code == 200
        packs = r.json()
        ids = {p["id"] for p in packs}
        assert ids == {
            "pack_weight_loss", "pack_daily_runner",
            "pack_habit_reset", "pack_digital_detox",
        }, f"Unexpected packs: {ids}"

    def test_join_pack(self, session, user):
        r = session.post(
            f"{API}/program-packs/pack_daily_runner/join",
            json={"user_id": user["id"]},
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert len(data["habits"]) == 3
        assert len(data["milestones"]) == 1
        # Verify habits show up
        h = session.get(f"{API}/habits", params={"user_id": user["id"]})
        titles = [x["title"] for x in h.json()]
        assert "Run 2km" in titles


# ---------- Alarms ----------
class TestAlarms:
    def test_alarm_crud_and_dismiss(self, session, user):
        # Create
        r = session.post(f"{API}/alarms", json={
            "user_id": user["id"], "time": "07:30",
            "label": "TEST_alarm", "dismiss_challenge_type": "math",
        })
        assert r.status_code == 200, r.text
        aid = r.json()["id"]
        # List
        lr = session.get(f"{API}/alarms", params={"user_id": user["id"]})
        assert lr.status_code == 200
        assert any(a["id"] == aid for a in lr.json())
        # Patch
        pr = session.patch(f"{API}/alarms/{aid}", json={"label": "TEST_updated"})
        assert pr.status_code == 200
        assert pr.json()["label"] == "TEST_updated"
        # Points before
        u_before = session.get(f"{API}/users/{user['id']}").json()["points"]
        # Dismiss
        dr = session.post(f"{API}/alarms/{aid}/dismissed")
        assert dr.status_code == 200
        assert dr.json()["points_earned"] == 15
        u_after = session.get(f"{API}/users/{user['id']}").json()["points"]
        assert u_after == u_before + 15
        # Alarm slayer badge
        bs = session.get(f"{API}/badges", params={"user_id": user["id"]}).json()
        assert any(b["code"] == "alarm_slayer" for b in bs)
        # Delete
        delr = session.delete(f"{API}/alarms/{aid}")
        assert delr.status_code == 200


# ---------- Badges ----------
class TestBadges:
    def test_badge_catalog(self, session):
        r = session.get(f"{API}/badges/catalog")
        assert r.status_code == 200
        codes = {b["code"] for b in r.json()}
        expected = {"first_habit", "streak_3", "streak_7", "streak_30",
                    "hundred_points", "alarm_slayer"}
        assert expected.issubset(codes)

    def test_user_badges(self, session, user):
        r = session.get(f"{API}/badges", params={"user_id": user["id"]})
        assert r.status_code == 200
        # Should have first_habit + alarm_slayer at least
        codes = {b["code"] for b in r.json()}
        assert "first_habit" in codes


# ---------- Weekly summary ----------
class TestWeeklySummary:
    def test_weekly_summary_shape(self, session, user):
        r = session.get(f"{API}/summary/weekly", params={"user_id": user["id"]})
        assert r.status_code == 200
        data = r.json()
        assert len(data["days"]) == 7
        assert "total_points" in data and "total_done" in data
        # At least 2 completions done during tests
        assert data["total_done"] >= 1


# ---------- AI motivate ----------
class TestAIMotivate:
    def test_ai_motivate_returns_line(self, session, user):
        r = session.post(f"{API}/ai/motivate", json={
            "user_id": user["id"], "event": "completed a habit",
        })
        assert r.status_code == 200
        data = r.json()
        assert "line" in data and isinstance(data["line"], str)
        assert len(data["line"]) > 0


# ---------- Register push ----------
class TestRegisterPush:
    def test_register_push_graceful(self, session, user):
        # With placeholder key, provider may 401; endpoint must still succeed
        # or return 500 for invalid key (documented behavior).
        r = session.post(f"{API}/register-push", json={
            "user_id": user["id"], "platform": "ios",
            "device_token": "TEST_devtoken",
        })
        # Server converts 401 -> 500 explicitly per spec (placeholder key path)
        assert r.status_code in (201, 500), r.text
        if r.status_code == 201:
            assert r.json().get("status") == "registered"
