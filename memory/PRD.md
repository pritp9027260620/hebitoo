# Habitoo — PRD

## Overview
Playful, gamified habit tracker + lighthearted alarm clock. Users create habits, earn XP/coins/badges, build streaks, and dismiss alarms via mini-challenges.

## Tech
- Expo SDK 54 (React Native + expo-router)
- FastAPI + MongoDB (motor)
- Emergent LLM key (Claude Haiku 4.5) for AI motivational lines
- Emergent-managed push notifications (backend relay `/api/register-push` + `send_push`)
- Local reminders via `expo-notifications` (module-scope handler + Android channel)

## Data model
- `User` — id, nickname, avatar_emoji, points, coins, level, streak_count, motivation_meter, last_active_date
- `Habit` — id, user_id, title, icon, frequency, days_of_week, reminder_time, difficulty, is_active, is_paused, color, program_pack_id
- `HabitCompletion` — id, habit_id, user_id, date, rating, points_earned, coins_earned, message
- `Milestone` — id, user_id, title, target_value, current_progress, reward_type, reward_label, is_completed
- `Alarm` — id, user_id, label, time, days_of_week, dismiss_challenge_type, is_active
- `Badge` — id, user_id, code, title, emoji, description
- Static: `PROGRAM_PACKS` (weight_loss, daily_runner, habit_reset, digital_detox), `BADGE_CATALOG`, `MOTIVATIONAL_LINES`

## Key endpoints (all `/api/*`)
- Users: `POST /users`, `GET /users/{id}`, `PATCH /users/{id}`
- Habits: `POST /habits`, `GET /habits`, `GET /habits/today`, `PATCH/DELETE /habits/{id}`, `POST /habits/{id}/complete`
- Completions: `GET /completions`, `GET /completions/today`
- Milestones: `POST /milestones`, `GET /milestones`, `DELETE /milestones/{id}`
- Alarms: `POST /alarms`, `GET /alarms`, `PATCH/DELETE /alarms/{id}`, `POST /alarms/{id}/dismissed`
- Program packs: `GET /program-packs`, `GET /program-packs/{id}`, `POST /program-packs/{id}/join`
- Badges: `GET /badges`, `GET /badges/catalog`
- Summary: `GET /summary/weekly`
- AI: `POST /ai/motivate`
- Push: `POST /register-push` (relays to Emergent Push)

## Screens (mobile)
- `/onboarding` — 3-step, <60s (welcome → nickname/avatar → starter habits)
- `/(tabs)/` — Today's habits, motivation meter, streak bar, add habit CTA, programs shortcut
- `/(tabs)/alarms` — alarm CRUD + 4 challenge types
- `/(tabs)/milestones` — milestone CRUD + trophy shelf
- `/(tabs)/profile` — stats, weekly bar chart, reset
- `/add-habit`, `/programs`, `/alarm-ring` (mini-challenge dismissal)

## Alarm mini-challenges
- Math (addition/multiplication)
- Type Word (random word to retype)
- Shake (accelerometer 10× with tap fallback for web)
- Tap Target (moving pill to tap 5×)

## Rewards
- XP by difficulty (easy 10, med 20, hard 30). Coins = XP/5.
- Streak: +1 when yesterday completed, resets otherwise.
- Motivation meter: +15 per completion (cap 100).
- Badges auto-awarded: First Step, On a Roll (3), Week Warrior (7), Habit Hero (30), Century Club (100 XP), Alarm Slayer.
- Milestones tick +1 per habit completion; auto-marked done at target.

## Notes
- No auth. Local user id via AsyncStorage (`habitoo.user_id`).
- Push works only after publish + native build (Expo Go warning is expected).
- Motivational one-liners: static list default; AI (Claude Haiku) available via `POST /api/ai/motivate`.
