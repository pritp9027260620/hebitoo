from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import random
import httpx
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Literal
import uuid
from datetime import datetime, date, timezone, timedelta


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# ---------- Mongo ----------
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

# ---------- Push relay ----------
PUSH_BASE_URL = "https://integrations.emergentagent.com"
PUSH_KEY = os.environ.get("EMERGENT_PUSH_KEY", "placeholder")
_push_client = httpx.AsyncClient(
    base_url=PUSH_BASE_URL,
    headers={"X-Push-Key": PUSH_KEY},
    timeout=10.0,
)

# ---------- LLM (Emergent) ----------
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")

# ---------- App ----------
app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("habitoo")


def utcnow():
    return datetime.now(timezone.utc)


def today_str() -> str:
    return date.today().isoformat()


# ==============================================================
# Models
# ==============================================================
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nickname: str
    avatar_emoji: str = "🦊"
    points: int = 0
    coins: int = 0
    level: int = 1
    streak_count: int = 0
    motivation_meter: int = 0  # 0..100
    last_active_date: Optional[str] = None
    created_at: datetime = Field(default_factory=utcnow)


class UserCreate(BaseModel):
    nickname: str
    avatar_emoji: Optional[str] = "🦊"


class UserUpdate(BaseModel):
    nickname: Optional[str] = None
    avatar_emoji: Optional[str] = None


class Habit(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    icon: str = "⭐"
    frequency: Literal["daily", "weekly", "custom"] = "daily"
    days_of_week: List[int] = Field(default_factory=lambda: [0, 1, 2, 3, 4, 5, 6])
    reminder_time: Optional[str] = None  # "HH:MM"
    difficulty: Literal["easy", "medium", "hard"] = "easy"
    is_custom: bool = True
    is_active: bool = True
    is_paused: bool = False
    program_pack_id: Optional[str] = None
    color: str = "#FF8833"
    created_at: datetime = Field(default_factory=utcnow)


class HabitCreate(BaseModel):
    user_id: str
    title: str
    icon: Optional[str] = "⭐"
    frequency: Optional[str] = "daily"
    days_of_week: Optional[List[int]] = None
    reminder_time: Optional[str] = None
    difficulty: Optional[str] = "easy"
    color: Optional[str] = "#FF8833"


class HabitUpdate(BaseModel):
    title: Optional[str] = None
    icon: Optional[str] = None
    frequency: Optional[str] = None
    days_of_week: Optional[List[int]] = None
    reminder_time: Optional[str] = None
    difficulty: Optional[str] = None
    is_active: Optional[bool] = None
    is_paused: Optional[bool] = None
    color: Optional[str] = None


class HabitCompletion(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    habit_id: str
    user_id: str
    date: str  # ISO date YYYY-MM-DD
    rating: int = 5
    points_earned: int = 10
    coins_earned: int = 2
    message: str = ""
    completed_at: datetime = Field(default_factory=utcnow)


class Milestone(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    target_value: int
    current_progress: int = 0
    reward_type: str = "badge"  # badge | title | multiplier
    reward_label: str = ""
    is_custom: bool = True
    is_completed: bool = False
    created_at: datetime = Field(default_factory=utcnow)


class MilestoneCreate(BaseModel):
    user_id: str
    title: str
    target_value: int
    reward_type: Optional[str] = "badge"
    reward_label: Optional[str] = ""


class Alarm(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    label: str = "Wake up!"
    time: str  # HH:MM
    days_of_week: List[int] = Field(default_factory=lambda: [0, 1, 2, 3, 4, 5, 6])
    dismiss_challenge_type: Literal["math", "shake", "type_word", "tap_target"] = "math"
    is_active: bool = True
    created_at: datetime = Field(default_factory=utcnow)


class AlarmCreate(BaseModel):
    user_id: str
    label: Optional[str] = "Wake up!"
    time: str
    days_of_week: Optional[List[int]] = None
    dismiss_challenge_type: Optional[str] = "math"


class Badge(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    code: str
    title: str
    emoji: str
    description: str = ""
    unlocked_at: datetime = Field(default_factory=utcnow)


class RegisterPushBody(BaseModel):
    user_id: str
    platform: str
    device_token: str


class WaitlistEntry(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    created_at: datetime = Field(default_factory=utcnow)


class WaitlistCreate(BaseModel):
    email: str


# ==============================================================
# Static content: motivational lines + program packs
# ==============================================================
MOTIVATIONAL_LINES = [
    "Boom! You just out-disciplined your bed.",
    "Look at you, being all consistent and stuff.",
    "Habitoo is doing a happy dance for you!",
    "One habit down, laziness in tears.",
    "Future you just fist-bumped past you.",
    "Streak sniffing, habit hunting champion!",
    "Certified motivated human detected.",
    "You're basically a productivity wizard now.",
    "That was smoother than melted butter.",
    "Achievement unlocked: Actually Did It.",
    "Somewhere, a self-help book is proud.",
    "Sofa 0 — You 1.",
    "Your future self is buying you a coffee.",
    "Habits: 1, Excuses: 0. Nice.",
    "You're glowing. Or maybe that's the confetti.",
]

MISSED_LINES = [
    "No stress — even Habitoo takes naps.",
    "Missed one? Tomorrow's cheering for you.",
    "Fresh start button loaded. Beep boop.",
]

PROGRAM_PACKS = [
    {
        "id": "pack_weight_loss",
        "title": "Weight Loss Journey",
        "description": "A 4-week nudge toward a lighter, happier you.",
        "icon": "🏃",
        "color": "#FF6C11",
        "tasks": [
            {"title": "Walk 5,000 steps", "icon": "👟", "difficulty": "easy"},
            {"title": "Drink 8 glasses of water", "icon": "💧", "difficulty": "easy"},
            {"title": "No sugar today", "icon": "🚫🍬", "difficulty": "medium"},
            {"title": "20 min workout", "icon": "🏋️", "difficulty": "medium"},
        ],
        "suggested_milestones": [
            {"title": "7-Day Streak", "target_value": 7, "reward_label": "Sofa Slayer"},
            {"title": "Lose First 1kg", "target_value": 30, "reward_label": "Featherweight"},
        ],
    },
    {
        "id": "pack_daily_runner",
        "title": "Daily Runner",
        "description": "Lace up. Small runs, big wins.",
        "icon": "🏃‍♂️",
        "color": "#2ECA7F",
        "tasks": [
            {"title": "Run 2km", "icon": "🏃", "difficulty": "medium"},
            {"title": "Stretch 5 minutes", "icon": "🧘", "difficulty": "easy"},
            {"title": "Sleep by 11pm", "icon": "🌙", "difficulty": "easy"},
        ],
        "suggested_milestones": [
            {"title": "First 10km Total", "target_value": 5, "reward_label": "Road Rookie"},
        ],
    },
    {
        "id": "pack_habit_reset",
        "title": "Habit Reset",
        "description": "A gentle reboot for tired routines.",
        "icon": "🔄",
        "color": "#FFB822",
        "tasks": [
            {"title": "Wake before 8am", "icon": "☀️", "difficulty": "medium"},
            {"title": "10 min meditation", "icon": "🧘", "difficulty": "easy"},
            {"title": "No phone in bed", "icon": "📵", "difficulty": "medium"},
        ],
        "suggested_milestones": [
            {"title": "5-Day Reset", "target_value": 5, "reward_label": "Zen Cadet"},
        ],
    },
    {
        "id": "pack_digital_detox",
        "title": "Digital Detox",
        "description": "Screens off, life on.",
        "icon": "📵",
        "color": "#3BC9B6",
        "tasks": [
            {"title": "No social media before noon", "icon": "🚫📱", "difficulty": "medium"},
            {"title": "Read 10 pages", "icon": "📖", "difficulty": "easy"},
            {"title": "Walk without phone", "icon": "🚶", "difficulty": "easy"},
        ],
        "suggested_milestones": [
            {"title": "3-Day Detox", "target_value": 3, "reward_label": "Screen Slayer"},
        ],
    },
]

BADGE_CATALOG = {
    "first_habit": {"title": "First Step", "emoji": "👣", "description": "Completed your very first habit."},
    "streak_3": {"title": "On a Roll", "emoji": "🔥", "description": "3-day streak. Keep going!"},
    "streak_7": {"title": "Week Warrior", "emoji": "🏆", "description": "7-day streak. Certified beast."},
    "streak_30": {"title": "Habit Hero", "emoji": "🦸", "description": "30 days. You're basically a legend now."},
    "hundred_points": {"title": "Century Club", "emoji": "💯", "description": "Racked up 100 points."},
    "alarm_slayer": {"title": "Alarm Slayer", "emoji": "⏰", "description": "Dismissed an alarm with brains, not snooze."},
}


# ==============================================================
# Helpers
# ==============================================================
def clean(doc: dict) -> dict:
    if doc and "_id" in doc:
        doc = {k: v for k, v in doc.items() if k != "_id"}
    return doc


async def award_badge(user_id: str, code: str) -> Optional[dict]:
    if code not in BADGE_CATALOG:
        return None
    exists = await db.badges.find_one({"user_id": user_id, "code": code}, {"_id": 0})
    if exists:
        return None
    meta = BADGE_CATALOG[code]
    badge = Badge(
        user_id=user_id, code=code,
        title=meta["title"], emoji=meta["emoji"], description=meta["description"],
    )
    await db.badges.insert_one(badge.model_dump())
    return badge.model_dump()


async def generate_ai_line(user_nickname: str, event: str) -> Optional[str]:
    if not EMERGENT_LLM_KEY:
        return None
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"habitoo-{uuid.uuid4()}",
            system_message=(
                "You are Habitoo, a playful, slightly cheeky mascot for a habit "
                "tracking app. Reply with ONE short (<=14 words), fun, "
                "encouraging one-liner. No emoji spam (max 1)."
            ),
        ).with_model("anthropic", "claude-haiku-4-5-20251001")
        msg = UserMessage(text=f"User {user_nickname} just {event}. Cheer them on.")
        resp = await chat.send_message(msg)
        return str(resp).strip().strip('"').strip()[:160]
    except Exception as e:
        logger.warning(f"AI line failed: {e}")
        return None


# ==============================================================
# Push relay
# ==============================================================
@api_router.post("/register-push", status_code=201)
async def register_push(body: RegisterPushBody):
    try:
        resp = await _push_client.post("/api/v1/push/users/register", json=body.model_dump())
        if resp.status_code == 401:
            raise HTTPException(500, "EMERGENT_PUSH_KEY missing or invalid")
        if resp.status_code >= 500:
            raise HTTPException(502, "Push provider unavailable")
        resp.raise_for_status()
    except HTTPException:
        raise
    except Exception as e:
        logger.warning(f"register-push failed: {e}")
    return {"status": "registered"}


async def send_push(recipients: List[str], data: dict) -> None:
    if not recipients:
        return
    payload = {"recipients": recipients, "data": data}
    try:
        resp = await _push_client.post("/api/v1/push/trigger", json=payload)
        resp.raise_for_status()
    except Exception as e:
        logger.warning(f"send_push failed (non-blocking): {e}")


# ==============================================================
# Users
# ==============================================================
@api_router.get("/")
async def root():
    return {"message": "Habitoo API — up & wagging"}


@api_router.post("/users", response_model=User)
async def create_user(body: UserCreate):
    user = User(nickname=body.nickname, avatar_emoji=body.avatar_emoji or "🦊")
    await db.users.insert_one(user.model_dump())
    # seed 1 default milestone
    m = Milestone(
        user_id=user.id, title="First 100 XP",
        target_value=100, reward_type="badge",
        reward_label="Century Club", is_custom=False,
    )
    await db.milestones.insert_one(m.model_dump())
    return user


@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    doc = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "User not found")
    return User(**doc)


@api_router.patch("/users/{user_id}", response_model=User)
async def update_user(user_id: str, body: UserUpdate):
    updates = {k: v for k, v in body.model_dump().items() if v is not None}
    if updates:
        await db.users.update_one({"id": user_id}, {"$set": updates})
    doc = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "User not found")
    return User(**doc)


# ==============================================================
# Habits
# ==============================================================
@api_router.post("/habits", response_model=Habit)
async def create_habit(body: HabitCreate):
    data = body.model_dump(exclude_none=True)
    habit = Habit(**data)
    await db.habits.insert_one(habit.model_dump())
    return habit


@api_router.get("/habits", response_model=List[Habit])
async def list_habits(user_id: str):
    docs = await db.habits.find({"user_id": user_id}, {"_id": 0}).to_list(500)
    return [Habit(**d) for d in docs]


@api_router.get("/habits/today", response_model=List[Habit])
async def habits_today(user_id: str):
    weekday = datetime.now().weekday()
    docs = await db.habits.find(
        {"user_id": user_id, "is_active": True, "is_paused": False},
        {"_id": 0},
    ).to_list(500)
    result = []
    for d in docs:
        habit = Habit(**d)
        if habit.frequency == "daily" or weekday in habit.days_of_week:
            result.append(habit)
    return result


@api_router.patch("/habits/{habit_id}", response_model=Habit)
async def update_habit(habit_id: str, body: HabitUpdate):
    updates = {k: v for k, v in body.model_dump().items() if v is not None}
    if updates:
        await db.habits.update_one({"id": habit_id}, {"$set": updates})
    doc = await db.habits.find_one({"id": habit_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Habit not found")
    return Habit(**doc)


@api_router.delete("/habits/{habit_id}")
async def delete_habit(habit_id: str):
    await db.habits.delete_one({"id": habit_id})
    return {"ok": True}


# ==============================================================
# Habit completions
# ==============================================================
@api_router.post("/habits/{habit_id}/complete")
async def complete_habit(habit_id: str):
    habit_doc = await db.habits.find_one({"id": habit_id}, {"_id": 0})
    if not habit_doc:
        raise HTTPException(404, "Habit not found")
    habit = Habit(**habit_doc)

    d = today_str()
    already = await db.completions.find_one(
        {"habit_id": habit_id, "date": d}, {"_id": 0}
    )
    if already:
        raise HTTPException(400, "Already completed today")

    diff_points = {"easy": 10, "medium": 20, "hard": 30}
    points = diff_points.get(habit.difficulty, 10)
    coins = max(1, points // 5)
    message = random.choice(MOTIVATIONAL_LINES)

    completion = HabitCompletion(
        habit_id=habit_id, user_id=habit.user_id, date=d,
        rating=5, points_earned=points, coins_earned=coins, message=message,
    )
    await db.completions.insert_one(completion.model_dump())

    # update user stats + streak
    user_doc = await db.users.find_one({"id": habit.user_id}, {"_id": 0})
    if user_doc:
        user = User(**user_doc)
        prev_date = user.last_active_date
        yesterday = (date.today() - timedelta(days=1)).isoformat()
        if prev_date == d:
            new_streak = user.streak_count
        elif prev_date == yesterday:
            new_streak = user.streak_count + 1
        else:
            new_streak = 1
        new_points = user.points + points
        new_coins = user.coins + coins
        new_level = 1 + new_points // 100
        new_meter = min(100, user.motivation_meter + 15)
        await db.users.update_one(
            {"id": user.id},
            {"$set": {
                "points": new_points, "coins": new_coins,
                "level": new_level, "streak_count": new_streak,
                "motivation_meter": new_meter, "last_active_date": d,
            }},
        )

        # milestone progress
        milestones = await db.milestones.find(
            {"user_id": user.id, "is_completed": False}, {"_id": 0}
        ).to_list(200)
        newly_completed = []
        for m in milestones:
            new_prog = m["current_progress"] + 1
            done = new_prog >= m["target_value"]
            await db.milestones.update_one(
                {"id": m["id"]},
                {"$set": {"current_progress": new_prog, "is_completed": done}},
            )
            if done:
                newly_completed.append(m)

        # award badges
        new_badges = []
        first = await db.completions.count_documents({"user_id": user.id})
        for should, code in [
            (first == 1, "first_habit"),
            (new_streak >= 3, "streak_3"),
            (new_streak >= 7, "streak_7"),
            (new_streak >= 30, "streak_30"),
            (new_points >= 100, "hundred_points"),
        ]:
            if should:
                b = await award_badge(user.id, code)
                if b:
                    new_badges.append(b)

        return {
            "completion": completion.model_dump(),
            "points_earned": points,
            "coins_earned": coins,
            "message": message,
            "streak": new_streak,
            "total_points": new_points,
            "level": new_level,
            "motivation_meter": new_meter,
            "new_badges": new_badges,
            "milestones_completed": [clean(x) for x in newly_completed],
        }

    return {"completion": completion.model_dump(), "message": message}


@api_router.get("/completions")
async def list_completions(user_id: str, days: int = 7):
    since = (date.today() - timedelta(days=days - 1)).isoformat()
    docs = await db.completions.find(
        {"user_id": user_id, "date": {"$gte": since}}, {"_id": 0}
    ).to_list(1000)
    return docs


@api_router.get("/completions/today")
async def completions_today(user_id: str):
    d = today_str()
    docs = await db.completions.find(
        {"user_id": user_id, "date": d}, {"_id": 0}
    ).to_list(500)
    return docs


# ==============================================================
# Milestones
# ==============================================================
@api_router.post("/milestones", response_model=Milestone)
async def create_milestone(body: MilestoneCreate):
    m = Milestone(**body.model_dump(exclude_none=True))
    await db.milestones.insert_one(m.model_dump())
    return m


@api_router.get("/milestones", response_model=List[Milestone])
async def list_milestones(user_id: str):
    docs = await db.milestones.find({"user_id": user_id}, {"_id": 0}).to_list(200)
    return [Milestone(**d) for d in docs]


@api_router.delete("/milestones/{milestone_id}")
async def delete_milestone(milestone_id: str):
    await db.milestones.delete_one({"id": milestone_id})
    return {"ok": True}


# ==============================================================
# Alarms
# ==============================================================
@api_router.post("/alarms", response_model=Alarm)
async def create_alarm(body: AlarmCreate):
    a = Alarm(**body.model_dump(exclude_none=True))
    await db.alarms.insert_one(a.model_dump())
    return a


@api_router.get("/alarms", response_model=List[Alarm])
async def list_alarms(user_id: str):
    docs = await db.alarms.find({"user_id": user_id}, {"_id": 0}).to_list(200)
    return [Alarm(**d) for d in docs]


@api_router.patch("/alarms/{alarm_id}", response_model=Alarm)
async def update_alarm(alarm_id: str, body: dict):
    updates = {k: v for k, v in body.items() if v is not None}
    if updates:
        await db.alarms.update_one({"id": alarm_id}, {"$set": updates})
    doc = await db.alarms.find_one({"id": alarm_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Alarm not found")
    return Alarm(**doc)


@api_router.delete("/alarms/{alarm_id}")
async def delete_alarm(alarm_id: str):
    await db.alarms.delete_one({"id": alarm_id})
    return {"ok": True}


@api_router.post("/alarms/{alarm_id}/dismissed")
async def alarm_dismissed(alarm_id: str):
    doc = await db.alarms.find_one({"id": alarm_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Alarm not found")
    user_id = doc["user_id"]
    await db.users.update_one(
        {"id": user_id},
        {"$inc": {"points": 15, "coins": 3}},
    )
    b = await award_badge(user_id, "alarm_slayer")
    return {"ok": True, "points_earned": 15, "new_badge": b}


# ==============================================================
# Program packs
# ==============================================================
@api_router.get("/program-packs")
async def list_program_packs():
    return PROGRAM_PACKS


@api_router.get("/program-packs/{pack_id}")
async def get_program_pack(pack_id: str):
    for p in PROGRAM_PACKS:
        if p["id"] == pack_id:
            return p
    raise HTTPException(404, "Pack not found")


@api_router.post("/program-packs/{pack_id}/join")
async def join_program_pack(pack_id: str, body: dict):
    user_id = body.get("user_id")
    if not user_id:
        raise HTTPException(400, "user_id required")
    pack = next((p for p in PROGRAM_PACKS if p["id"] == pack_id), None)
    if not pack:
        raise HTTPException(404, "Pack not found")

    created_habits = []
    for t in pack["tasks"]:
        h = Habit(
            user_id=user_id, title=t["title"], icon=t["icon"],
            difficulty=t.get("difficulty", "easy"),
            is_custom=False, program_pack_id=pack_id,
            color=pack.get("color", "#FF8833"),
        )
        await db.habits.insert_one(h.model_dump())
        created_habits.append(h.model_dump())

    created_milestones = []
    for m in pack.get("suggested_milestones", []):
        ms = Milestone(
            user_id=user_id, title=m["title"],
            target_value=m["target_value"],
            reward_label=m.get("reward_label", ""),
            is_custom=False,
        )
        await db.milestones.insert_one(ms.model_dump())
        created_milestones.append(ms.model_dump())

    return {"habits": created_habits, "milestones": created_milestones}


# ==============================================================
# Badges
# ==============================================================
@api_router.get("/badges")
async def list_badges(user_id: str):
    docs = await db.badges.find({"user_id": user_id}, {"_id": 0}).to_list(200)
    return docs


@api_router.get("/badges/catalog")
async def badge_catalog():
    return [{"code": k, **v} for k, v in BADGE_CATALOG.items()]


# ==============================================================
# Weekly summary
# ==============================================================
@api_router.get("/summary/weekly")
async def weekly_summary(user_id: str):
    days = 7
    since = date.today() - timedelta(days=days - 1)
    docs = await db.completions.find(
        {"user_id": user_id, "date": {"$gte": since.isoformat()}}, {"_id": 0}
    ).to_list(1000)
    per_day = {}
    for i in range(days):
        d = (since + timedelta(days=i)).isoformat()
        per_day[d] = {"date": d, "count": 0, "points": 0}
    for c in docs:
        if c["date"] in per_day:
            per_day[c["date"]]["count"] += 1
            per_day[c["date"]]["points"] += c.get("points_earned", 0)
    total_points = sum(x["points"] for x in per_day.values())
    total_done = sum(x["count"] for x in per_day.values())
    return {
        "days": list(per_day.values()),
        "total_points": total_points,
        "total_done": total_done,
    }


# ==============================================================
# AI motivational line (mix strategy: milestone unlocks)
# ==============================================================
class AILineBody(BaseModel):
    user_id: str
    event: str = "completed a habit"


@api_router.post("/ai/motivate")
async def ai_motivate(body: AILineBody):
    user_doc = await db.users.find_one({"id": body.user_id}, {"_id": 0})
    nickname = user_doc.get("nickname", "champ") if user_doc else "champ"
    line = await generate_ai_line(nickname, body.event)
    if not line:
        line = random.choice(MOTIVATIONAL_LINES)
    return {"line": line}


# ==============================================================
# Waitlist (landing page email capture)
# ==============================================================
@api_router.post("/waitlist")
async def join_waitlist(body: WaitlistCreate):
    email = body.email.strip().lower()
    if "@" not in email or "." not in email or len(email) < 5:
        raise HTTPException(400, "Please enter a valid email")
    existing = await db.waitlist.find_one({"email": email}, {"_id": 0})
    if existing:
        return {"status": "already_on_list", "message": "You're already on the list! 🎉"}
    entry = WaitlistEntry(email=email)
    await db.waitlist.insert_one(entry.model_dump())
    return {"status": "joined", "message": "You're in! Habitoo will ping you at launch. 🚀"}


@api_router.get("/waitlist/count")
async def waitlist_count():
    n = await db.waitlist.count_documents({})
    return {"count": n}


# ==============================================================
# Wire up
# ==============================================================
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def _shutdown():
    client.close()
    await _push_client.aclose()
