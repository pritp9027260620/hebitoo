import { useCallback, useState } from "react";
import {
  View, Text, ScrollView, StyleSheet, Pressable, Switch,
  TextInput, KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { api } from "@/src/api";
import { getUserId } from "@/src/session";

const CHALLENGES = [
  { code: "math", label: "Math", emoji: "➗" },
  { code: "shake", label: "Shake", emoji: "📳" },
  { code: "type_word", label: "Type Word", emoji: "⌨️" },
  { code: "tap_target", label: "Tap Target", emoji: "🎯" },
];

export default function AlarmsScreen() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [alarms, setAlarms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [time, setTime] = useState("07:00");
  const [label, setLabel] = useState("Wake up!");
  const [challenge, setChallenge] = useState("math");

  const load = useCallback(async () => {
    const id = await getUserId();
    if (!id) return;
    setUserId(id);
    const list: any = await api.listAlarms(id);
    setAlarms(list);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const create = async () => {
    if (!userId || !/^\d{2}:\d{2}$/.test(time)) return;
    await api.createAlarm({ user_id: userId, time, label, dismiss_challenge_type: challenge });
    setShowAdd(false);
    setLabel("Wake up!");
    setTime("07:00");
    setChallenge("math");
    load();
  };

  const toggle = async (a: any) => {
    await api.updateAlarm(a.id, { is_active: !a.is_active });
    load();
  };

  const del = async (id: string) => {
    await api.deleteAlarm(id);
    load();
  };

  const ring = (a: any) => {
    router.push({ pathname: "/alarm-ring", params: { id: a.id, challenge: a.dismiss_challenge_type, label: a.label } });
  };

  if (loading) {
    return <SafeAreaView style={styles.safe}><ActivityIndicator style={{ marginTop: 40 }} color={colors.brandPrimary} /></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Alarms</Text>
        <Pressable
          testID="add-alarm-btn"
          onPress={() => setShowAdd((s) => !s)}
          style={styles.fab}
        >
          <Text style={styles.fabText}>{showAdd ? "×" : "+"}</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
          {showAdd && (
            <View style={styles.addCard} testID="add-alarm-form">
              <Text style={styles.formLabel}>Time (HH:MM)</Text>
              <TextInput
                testID="alarm-time-input"
                value={time}
                onChangeText={setTime}
                style={styles.input}
                keyboardType="numbers-and-punctuation"
                placeholder="07:00"
                placeholderTextColor={colors.muted}
              />
              <Text style={styles.formLabel}>Label</Text>
              <TextInput
                testID="alarm-label-input"
                value={label}
                onChangeText={setLabel}
                style={styles.input}
                placeholder="Wake up!"
                placeholderTextColor={colors.muted}
              />
              <Text style={styles.formLabel}>Dismiss challenge</Text>
              <View style={styles.chRow}>
                {CHALLENGES.map((c) => (
                  <Pressable
                    key={c.code}
                    testID={`challenge-${c.code}`}
                    onPress={() => setChallenge(c.code)}
                    style={[styles.chChip, challenge === c.code && styles.chChipActive]}
                  >
                    <Text style={styles.chEmoji}>{c.emoji}</Text>
                    <Text style={[styles.chLabel, challenge === c.code && { color: "#fff" }]}>{c.label}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable style={styles.primaryBtn} onPress={create} testID="save-alarm-btn">
                <Text style={styles.primaryBtnText}>Save alarm</Text>
              </Pressable>
            </View>
          )}

          {alarms.length === 0 ? (
            <View style={styles.empty}>
              <Text style={{ fontSize: 48 }}>😴</Text>
              <Text style={styles.emptyText}>No alarms yet. Habitoo is snoring.</Text>
            </View>
          ) : (
            alarms.map((a, i) => {
              const ch = CHALLENGES.find((c) => c.code === a.dismiss_challenge_type);
              return (
                <View key={a.id} style={styles.alarmCard} testID={`alarm-card-${i}`}>
                  <Pressable onPress={() => ring(a)} style={{ flex: 1 }}>
                    <Text style={styles.time}>{a.time}</Text>
                    <Text style={styles.label}>{a.label}</Text>
                    <View style={styles.badgePill}>
                      <Text style={styles.badgePillText}>{ch?.emoji} {ch?.label}</Text>
                    </View>
                  </Pressable>
                  <View style={{ alignItems: "flex-end" }}>
                    <Switch
                      testID={`alarm-toggle-${i}`}
                      value={a.is_active}
                      onValueChange={() => toggle(a)}
                      trackColor={{ true: colors.brandPrimary, false: "#ddd" }}
                    />
                    <Pressable onPress={() => del(a.id)} testID={`alarm-delete-${i}`} style={{ marginTop: 8 }}>
                      <Text style={styles.deleteText}>Delete</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}

          {alarms.length > 0 && (
            <View style={styles.tip}>
              <Text style={styles.tipText}>💡 Tap a card to preview the wake-up challenge.</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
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
    justifyContent: "space-between",
  },
  title: { fontSize: 26, fontWeight: "900", color: colors.onSurface },
  fab: {
    width: 44, height: 44, borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
    alignItems: "center", justifyContent: "center",
    ...shadow.card,
  },
  fabText: { color: "#fff", fontSize: 24, fontWeight: "900" },
  addCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    marginBottom: spacing.lg,
    borderWidth: 1, borderColor: colors.border,
  },
  formLabel: { fontSize: 12, fontWeight: "800", color: colors.muted, marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: colors.surfaceTertiary,
    padding: spacing.md,
    borderRadius: radius.md,
    fontSize: 16,
    color: colors.onSurface,
    fontWeight: "700",
  },
  chRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chChip: {
    paddingHorizontal: 12, paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    flexDirection: "row",
    alignItems: "center",
  },
  chChipActive: { backgroundColor: colors.brandPrimary },
  chEmoji: { fontSize: 14, marginRight: 6 },
  chLabel: { fontWeight: "800", color: colors.onSurface, fontSize: 13 },
  primaryBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.brandPrimary,
    padding: spacing.md,
    borderRadius: radius.pill,
    alignItems: "center",
  },
  primaryBtnText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  alarmCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: "row",
    borderWidth: 1, borderColor: colors.border,
    ...shadow.soft,
  },
  time: { fontSize: 34, fontWeight: "900", color: colors.onSurface },
  label: { fontSize: 14, color: colors.muted, fontWeight: "700", marginBottom: 6 },
  badgePill: {
    alignSelf: "flex-start",
    backgroundColor: colors.brandTertiary,
    paddingHorizontal: 10, paddingVertical: 3,
    borderRadius: radius.pill,
  },
  badgePillText: { fontSize: 12, fontWeight: "800", color: colors.onBrandTertiary },
  deleteText: { color: colors.error, fontSize: 12, fontWeight: "700" },
  empty: { alignItems: "center", padding: spacing.xxl },
  emptyText: { color: colors.muted, marginTop: 8, fontWeight: "700" },
  tip: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.brandTertiary,
  },
  tipText: { fontSize: 12, color: colors.onBrandTertiary, fontWeight: "700" },
});
