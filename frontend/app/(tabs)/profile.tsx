import { useCallback, useState } from "react";
import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { api } from "@/src/api";
import { getUserId, clearUser } from "@/src/session";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function ProfileScreen() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const id = await getUserId();
    if (!id) return;
    const [u, s]: any = await Promise.all([api.getUser(id), api.weeklySummary(id)]);
    setUser(u);
    setSummary(s);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const reset = async () => {
    await clearUser();
    router.replace("/onboarding");
  };

  if (loading || !user) {
    return <SafeAreaView style={styles.safe}><ActivityIndicator style={{ marginTop: 40 }} color={colors.brandPrimary} /></SafeAreaView>;
  }

  const days = summary?.days || [];
  const maxCount = Math.max(1, ...days.map((d: any) => d.count));

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={styles.profileCard} testID="profile-header">
          <Text style={styles.avatar}>{user.avatar_emoji}</Text>
          <Text style={styles.nickname}>{user.nickname}</Text>
          <Text style={styles.sub}>Level {user.level} · 🔥 {user.streak_count}-day streak</Text>

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statVal}>{user.points}</Text>
              <Text style={styles.statLabel}>XP</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statVal}>🪙 {user.coins}</Text>
              <Text style={styles.statLabel}>Coins</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statVal}>{summary?.total_done || 0}</Text>
              <Text style={styles.statLabel}>Habits (7d)</Text>
            </View>
          </View>
        </View>

        <View style={styles.chartCard} testID="weekly-chart">
          <Text style={styles.chartTitle}>This week</Text>
          <View style={styles.chartRow}>
            {days.map((d: any, i: number) => {
              const h = 20 + (d.count / maxCount) * 100;
              const isMax = d.count === maxCount && d.count > 0;
              const dayIdx = new Date(d.date).getDay();
              return (
                <View key={d.date} style={styles.barCol}>
                  <View
                    style={[
                      styles.bar,
                      { height: h, backgroundColor: isMax ? colors.brandPrimary : colors.brandSecondary },
                    ]}
                  />
                  <Text style={styles.barCount}>{d.count}</Text>
                  <Text style={styles.barLabel}>{DAY_LABELS[dayIdx === 0 ? 6 : dayIdx - 1]}</Text>
                </View>
              );
            })}
          </View>
        </View>

        <Pressable style={styles.rowBtn} onPress={reset} testID="reset-profile-btn">
          <Text style={styles.rowBtnText}>🚪 Reset profile & restart onboarding</Text>
        </Pressable>

        <View style={styles.tip}>
          <Text style={styles.tipText}>
            💡 Habitoo says: Every day is a plot twist. Show up anyway.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  profileCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    padding: spacing.xl,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    alignItems: "center",
    borderWidth: 1, borderColor: colors.border,
    ...shadow.card,
  },
  avatar: { fontSize: 72 },
  nickname: { fontSize: 24, fontWeight: "900", color: colors.onSurface, marginTop: 4 },
  sub: { fontSize: 13, color: colors.muted, fontWeight: "700", marginTop: 4 },
  statsRow: {
    flexDirection: "row",
    marginTop: spacing.lg,
    justifyContent: "space-between",
    alignSelf: "stretch",
  },
  stat: { alignItems: "center", flex: 1 },
  statVal: { fontSize: 18, fontWeight: "900", color: colors.brandPrimary },
  statLabel: { fontSize: 11, color: colors.muted, fontWeight: "800", marginTop: 2 },
  chartCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.border,
  },
  chartTitle: { fontSize: 15, fontWeight: "900", color: colors.onSurface, marginBottom: spacing.md },
  chartRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    height: 140,
  },
  barCol: { alignItems: "center", flex: 1 },
  bar: { width: 22, borderTopLeftRadius: 10, borderTopRightRadius: 10 },
  barCount: { fontSize: 11, marginTop: 4, color: colors.onSurface, fontWeight: "800" },
  barLabel: { fontSize: 10, color: colors.muted, fontWeight: "700" },
  rowBtn: {
    marginTop: spacing.xl,
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
    alignItems: "center",
  },
  rowBtnText: { color: colors.onSurface, fontWeight: "800" },
  tip: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.brandTertiary,
  },
  tipText: { fontSize: 12, color: colors.onBrandTertiary, fontWeight: "700", textAlign: "center" },
});
