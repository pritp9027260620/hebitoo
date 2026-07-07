import { useCallback, useEffect, useState } from "react";
import {
  View, Text, ScrollView, Pressable, StyleSheet,
  RefreshControl, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { api } from "@/src/api";
import { getUserId } from "@/src/session";
import StreakBar from "@/src/components/StreakBar";
import HabitCard from "@/src/components/HabitCard";
import RewardModal from "@/src/components/RewardModal";

export default function Home() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [habits, setHabits] = useState<any[]>([]);
  const [doneToday, setDoneToday] = useState<Set<string>>(new Set());
  const [weekDays, setWeekDays] = useState<boolean[]>([false, false, false, false, false, false, false]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [reward, setReward] = useState<any>(null);

  const load = useCallback(async () => {
    const id = await getUserId();
    if (!id) return;
    setUserId(id);
    try {
      const [u, hs, ct, wk]: any = await Promise.all([
        api.getUser(id),
        api.habitsToday(id),
        api.completionsToday(id),
        api.weeklySummary(id),
      ]);
      setUser(u);
      setHabits(hs);
      setDoneToday(new Set(ct.map((c: any) => c.habit_id)));
      // build 7-day booleans (Mon..Sun) based on completions in wk.days
      // wk.days is chronological last 7 days; map by weekday of each day
      const map: Record<number, boolean> = {};
      (wk.days || []).forEach((d: any) => {
        const wd = new Date(d.date).getDay(); // 0=Sun..6=Sat
        const idx = wd === 0 ? 6 : wd - 1;
        map[idx] = d.count > 0;
      });
      setWeekDays([0, 1, 2, 3, 4, 5, 6].map((i) => !!map[i]));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => { load(); }, [load]);

  const onComplete = async (habitId: string) => {
    try {
      const res: any = await api.completeHabit(habitId);
      setDoneToday((s) => new Set([...s, habitId]));
      // update user stats optimistically
      setUser((u: any) => u ? { ...u, points: res.total_points, level: res.level, streak_count: res.streak, motivation_meter: res.motivation_meter } : u);
      setReward({
        points: res.points_earned,
        message: res.message,
        badge: (res.new_badges && res.new_badges[0]) || null,
      });
      // refresh week bar
      load();
    } catch (e) {
      console.log("complete error", e);
    }
  };

  if (loading || !user) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator style={{ marginTop: 40 }} size="large" color={colors.brandPrimary} />
      </SafeAreaView>
    );
  }

  const meter = user.motivation_meter || 0;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header} testID="home-header">
        <View style={{ flex: 1 }}>
          <Text style={styles.hi}>Hey, {user.nickname}! {user.avatar_emoji}</Text>
          <Text style={styles.subHi}>Lvl {user.level} · {user.points} XP · 🪙 {user.coins}</Text>
        </View>
        <Pressable
          testID="header-programs-btn"
          onPress={() => router.push("/programs")}
          style={styles.chipBtn}
        >
          <Text style={styles.chipBtnText}>🎯 Programs</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        <StreakBar completedDays={weekDays} streak={user.streak_count || 0} />

        <View style={styles.meterCard} testID="motivation-meter">
          <Text style={styles.meterLabel}>Motivation Meter</Text>
          <View style={styles.meterTrack}>
            <View style={[styles.meterFill, { width: `${meter}%` }]} />
          </View>
          <Text style={styles.meterHint}>
            {meter >= 80 ? "You're on fire! 🔥" : meter >= 40 ? "Building momentum..." : "Let's warm up 💫"}
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{"Today's habits"}</Text>
          <Pressable testID="add-habit-btn" onPress={() => router.push("/add-habit")}>
            <Text style={styles.addLink}>+ Add</Text>
          </Pressable>
        </View>

        {habits.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🍵</Text>
            <Text style={styles.emptyTitle}>All quiet on the habit front.</Text>
            <Text style={styles.emptyText}>{'Tap "+ Add" or grab a Program Pack.'}</Text>
          </View>
        ) : (
          habits.map((h: any, idx: number) => (
            <HabitCard
              key={h.id}
              testID={`habit-card-${idx}`}
              title={h.title}
              icon={h.icon}
              difficulty={h.difficulty}
              color={h.color}
              completed={doneToday.has(h.id)}
              onPress={() => onComplete(h.id)}
            />
          ))
        )}
      </ScrollView>

      <RewardModal
        visible={!!reward}
        points={reward?.points || 0}
        message={reward?.message || ""}
        badge={reward?.badge}
        onClose={() => setReward(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    flexDirection: "row",
    alignItems: "center",
  },
  hi: { fontSize: 22, fontWeight: "900", color: colors.onSurface },
  subHi: { fontSize: 13, color: colors.muted, marginTop: 2, fontWeight: "700" },
  chipBtn: {
    backgroundColor: colors.brandTertiary,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  chipBtnText: { color: colors.onBrandTertiary, fontWeight: "800", fontSize: 13 },
  meterCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.soft,
  },
  meterLabel: { fontSize: 13, color: colors.muted, fontWeight: "800", marginBottom: 8 },
  meterTrack: {
    height: 14,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  meterFill: { height: "100%", backgroundColor: colors.brandPrimary, borderRadius: radius.pill },
  meterHint: { marginTop: 8, fontSize: 12, color: colors.onSurface, fontWeight: "600" },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitle: { fontSize: 18, fontWeight: "900", color: colors.onSurface },
  addLink: { fontSize: 15, fontWeight: "800", color: colors.brandPrimary },
  empty: {
    alignItems: "center",
    padding: spacing.xl,
    marginHorizontal: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyEmoji: { fontSize: 48, marginBottom: spacing.sm },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: colors.onSurface },
  emptyText: { marginTop: 4, color: colors.muted, textAlign: "center" },
});
