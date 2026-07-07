import { useCallback, useState } from "react";
import {
  View, Text, ScrollView, StyleSheet, Pressable, TextInput, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { api } from "@/src/api";
import { getUserId } from "@/src/session";

export default function MilestonesScreen() {
  const [userId, setUserId] = useState<string | null>(null);
  const [milestones, setMilestones] = useState<any[]>([]);
  const [badges, setBadges] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("7");
  const [reward, setReward] = useState("Badge");

  const load = useCallback(async () => {
    const id = await getUserId();
    if (!id) return;
    setUserId(id);
    const [ms, bs, cat]: any = await Promise.all([
      api.listMilestones(id),
      api.listBadges(id),
      api.badgeCatalog(),
    ]);
    setMilestones(ms);
    setBadges(bs);
    setCatalog(cat);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const add = async () => {
    if (!userId || !title.trim()) return;
    const t = parseInt(target, 10) || 7;
    await api.createMilestone({ user_id: userId, title: title.trim(), target_value: t, reward_label: reward });
    setTitle(""); setTarget("7"); setReward("Badge");
    setShowAdd(false);
    load();
  };

  const del = async (id: string) => {
    await api.deleteMilestone(id);
    load();
  };

  if (loading) return <SafeAreaView style={styles.safe}><ActivityIndicator style={{ marginTop: 40 }} color={colors.brandPrimary} /></SafeAreaView>;

  const unlockedCodes = new Set(badges.map((b) => b.code));

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Rewards</Text>
        <Pressable testID="add-milestone-btn" onPress={() => setShowAdd((s) => !s)} style={styles.fab}>
          <Text style={styles.fabText}>{showAdd ? "×" : "+"}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        {showAdd && (
          <View style={styles.addCard} testID="add-milestone-form">
            <Text style={styles.formLabel}>Milestone title</Text>
            <TextInput
              testID="milestone-title-input"
              value={title} onChangeText={setTitle}
              style={styles.input}
              placeholder="e.g. Run every day for 7 days"
              placeholderTextColor={colors.muted}
            />
            <Text style={styles.formLabel}>Target (habits to complete)</Text>
            <TextInput
              testID="milestone-target-input"
              value={target} onChangeText={setTarget}
              style={styles.input}
              keyboardType="numeric"
              placeholder="7"
              placeholderTextColor={colors.muted}
            />
            <Text style={styles.formLabel}>Reward label</Text>
            <TextInput
              testID="milestone-reward-input"
              value={reward} onChangeText={setReward}
              style={styles.input}
              placeholder="e.g. New sneakers 👟"
              placeholderTextColor={colors.muted}
            />
            <Pressable style={styles.primaryBtn} onPress={add} testID="save-milestone-btn">
              <Text style={styles.primaryBtnText}>Save milestone</Text>
            </Pressable>
          </View>
        )}

        <Text style={styles.sectionTitle}>🎯 Your milestones</Text>
        {milestones.length === 0 ? (
          <Text style={styles.emptyText}>Set your first goal — small ones count too!</Text>
        ) : (
          milestones.map((m, i) => {
            const pct = Math.min(100, Math.round((m.current_progress / m.target_value) * 100));
            return (
              <View key={m.id} style={styles.msCard} testID={`milestone-${i}`}>
                <View style={styles.msRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.msTitle}>{m.title}</Text>
                    <Text style={styles.msMeta}>
                      {m.current_progress} / {m.target_value}
                      {m.reward_label ? ` · 🎁 ${m.reward_label}` : ""}
                    </Text>
                  </View>
                  {m.is_completed ? (
                    <View style={styles.doneBadge}><Text style={styles.doneText}>Done ✓</Text></View>
                  ) : (
                    <Pressable onPress={() => del(m.id)} testID={`milestone-delete-${i}`}>
                      <Text style={styles.delMs}>Delete</Text>
                    </Pressable>
                  )}
                </View>
                <View style={styles.msTrack}>
                  <View style={[styles.msFill, { width: `${pct}%`, backgroundColor: m.is_completed ? colors.success : colors.brandPrimary }]} />
                </View>
              </View>
            );
          })
        )}

        <Text style={[styles.sectionTitle, { marginTop: spacing.xl }]}>🏆 Trophy shelf</Text>
        <View style={styles.grid}>
          {catalog.map((b: any, i: number) => {
            const unlocked = unlockedCodes.has(b.code);
            return (
              <View
                key={b.code}
                style={[styles.sticker, unlocked ? styles.stickerOn : styles.stickerOff]}
                testID={`badge-${b.code}`}
              >
                <Text style={[styles.stickerEmoji, !unlocked && { opacity: 0.25 }]}>{b.emoji}</Text>
                <Text style={[styles.stickerTitle, !unlocked && styles.stickerTitleOff]}>{b.title}</Text>
                <Text style={styles.stickerDesc}>{unlocked ? "Unlocked!" : "Locked"}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: {
    paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  title: { fontSize: 26, fontWeight: "900", color: colors.onSurface },
  fab: {
    width: 44, height: 44, borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center",
    ...shadow.card,
  },
  fabText: { color: "#fff", fontSize: 24, fontWeight: "900" },
  addCard: {
    marginHorizontal: spacing.lg, padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg,
    marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.border,
  },
  formLabel: { fontSize: 12, fontWeight: "800", color: colors.muted, marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: colors.surfaceTertiary, padding: spacing.md, borderRadius: radius.md,
    fontSize: 16, color: colors.onSurface, fontWeight: "700",
  },
  primaryBtn: {
    marginTop: spacing.lg, backgroundColor: colors.brandPrimary,
    padding: spacing.md, borderRadius: radius.pill, alignItems: "center",
  },
  primaryBtnText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  sectionTitle: { fontSize: 18, fontWeight: "900", color: colors.onSurface, paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  emptyText: { paddingHorizontal: spacing.lg, color: colors.muted, marginBottom: spacing.lg },
  msCard: {
    marginHorizontal: spacing.lg, marginBottom: spacing.md, padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.border, ...shadow.soft,
  },
  msRow: { flexDirection: "row", justifyContent: "space-between" },
  msTitle: { fontSize: 15, fontWeight: "800", color: colors.onSurface },
  msMeta: { fontSize: 12, color: colors.muted, marginTop: 2, fontWeight: "700" },
  msTrack: { marginTop: 10, height: 10, backgroundColor: colors.surfaceTertiary, borderRadius: radius.pill, overflow: "hidden" },
  msFill: { height: "100%", borderRadius: radius.pill },
  doneBadge: { backgroundColor: colors.success, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  doneText: { color: "#fff", fontWeight: "800", fontSize: 12 },
  delMs: { color: colors.error, fontWeight: "700", fontSize: 12 },
  grid: {
    flexDirection: "row", flexWrap: "wrap",
    paddingHorizontal: spacing.lg - 4,
    justifyContent: "flex-start",
  },
  sticker: {
    width: "31%",
    aspectRatio: 1,
    borderRadius: radius.lg,
    padding: spacing.sm,
    alignItems: "center", justifyContent: "center",
    margin: "1%",
    borderWidth: 2,
  },
  stickerOn: { backgroundColor: colors.brandTertiary, borderColor: colors.brandPrimary },
  stickerOff: { backgroundColor: colors.surfaceTertiary, borderColor: colors.border },
  stickerEmoji: { fontSize: 40 },
  stickerTitle: { fontSize: 12, fontWeight: "900", color: colors.onSurface, textAlign: "center", marginTop: 4 },
  stickerTitleOff: { color: colors.muted },
  stickerDesc: { fontSize: 10, color: colors.muted, marginTop: 2 },
});
