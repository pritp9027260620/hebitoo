const BASE = process.env.EXPO_PUBLIC_BACKEND_URL || "";
const API = `${BASE}/api`;

async function request<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  const ct = res.headers.get("content-type") || "";
  return (ct.includes("application/json") ? await res.json() : (await res.text())) as T;
}

export const api = {
  // users
  createUser: (nickname: string, avatar_emoji = "🦊") =>
    request("/users", { method: "POST", body: JSON.stringify({ nickname, avatar_emoji }) }),
  getUser: (id: string) => request(`/users/${id}`),
  updateUser: (id: string, body: any) =>
    request(`/users/${id}`, { method: "PATCH", body: JSON.stringify(body) }),

  // habits
  listHabits: (userId: string) => request(`/habits?user_id=${userId}`),
  habitsToday: (userId: string) => request(`/habits/today?user_id=${userId}`),
  createHabit: (body: any) => request(`/habits`, { method: "POST", body: JSON.stringify(body) }),
  updateHabit: (id: string, body: any) =>
    request(`/habits/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteHabit: (id: string) => request(`/habits/${id}`, { method: "DELETE" }),
  completeHabit: (id: string) => request(`/habits/${id}/complete`, { method: "POST" }),
  completionsToday: (userId: string) => request(`/completions/today?user_id=${userId}`),
  completions: (userId: string, days = 7) => request(`/completions?user_id=${userId}&days=${days}`),

  // milestones
  listMilestones: (userId: string) => request(`/milestones?user_id=${userId}`),
  createMilestone: (body: any) => request(`/milestones`, { method: "POST", body: JSON.stringify(body) }),
  deleteMilestone: (id: string) => request(`/milestones/${id}`, { method: "DELETE" }),

  // alarms
  listAlarms: (userId: string) => request(`/alarms?user_id=${userId}`),
  createAlarm: (body: any) => request(`/alarms`, { method: "POST", body: JSON.stringify(body) }),
  updateAlarm: (id: string, body: any) =>
    request(`/alarms/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteAlarm: (id: string) => request(`/alarms/${id}`, { method: "DELETE" }),
  alarmDismissed: (id: string) => request(`/alarms/${id}/dismissed`, { method: "POST" }),

  // program packs
  listPacks: () => request(`/program-packs`),
  joinPack: (packId: string, userId: string) =>
    request(`/program-packs/${packId}/join`, { method: "POST", body: JSON.stringify({ user_id: userId }) }),

  // badges
  listBadges: (userId: string) => request(`/badges?user_id=${userId}`),
  badgeCatalog: () => request(`/badges/catalog`),

  // summary
  weeklySummary: (userId: string) => request(`/summary/weekly?user_id=${userId}`),

  // ai
  motivate: (userId: string, event: string) =>
    request(`/ai/motivate`, { method: "POST", body: JSON.stringify({ user_id: userId, event }) }),

  // push
  registerPush: (body: any) => request(`/register-push`, { method: "POST", body: JSON.stringify(body) }),

  // waitlist
  joinWaitlist: (email: string) =>
    request(`/waitlist`, { method: "POST", body: JSON.stringify({ email }) }),
};
