import { useState } from "react";
import {
  View, Text, TextInput, StyleSheet, Pressable, ScrollView,
  KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { api } from "@/src/api";
import { getUserId } from "@/src/session";

const ICONS = ["⭐", "💧", "🏃", "📚", "🧘", "🍎", "🚫🍬", "🌙", "🏋️", "☀️", "📵", "🧹"];
const DIFFS = [
  { code: "easy", label: "Easy · 10 XP" },
  { code: "medium", label: "Medium · 20 XP" },
  { code: "hard", label: "Hard · 30 XP" },
];
const FREQS = [
  { code: "daily", label: "Daily" },
  { code: "weekly", label: "Weekly" },
];

export default function AddHabit() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [icon, setIcon] = useState("⭐");
  const [difficulty, setDifficulty] = useState("easy");
  const [frequency, setFrequency] = useState("daily");
  const [reminder, setReminder] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const id = await getUserId();
    if (!id || !title.trim()) return;
    setSaving(true);
    try {
      await api.createHabit({
        user_id: id,
        title: title.trim(),
        icon, difficulty, frequency,
        reminder_time: reminder || undefined,
      });
      router.back();
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} testID="cancel-habit-btn">
          <Text style={styles.cancel}>Cancel</Text>
        </Pressable>
        <Text style={styles.title}>New habit</Text>
        <View style={{ width: 60 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 140 }}>
          <Text style={styles.label}>{"What's the habit?"}</Text>
          <TextInput
            testID="habit-title-input"
            value={title}
            onChangeText={setTitle}
            style={styles.input}
            placeholder="e.g. Run 2km, Drink 8 glasses of water"
            placeholderTextColor={colors.muted}
            autoFocus
          />

          <Text style={styles.label}>Pick an icon</Text>
          <View style={styles.grid}>
            {ICONS.map((i) => (
              <Pressable
                key={i}
                testID={`icon-${i}`}
                onPress={() => setIcon(i)}
                style={[styles.iconChip, icon === i && styles.iconChipActive]}
              >
                <Text style={styles.iconText}>{i}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Difficulty</Text>
          {DIFFS.map((d) => (
            <Pressable
              key={d.code}
              testID={`difficulty-${d.code}`}
              onPress={() => setDifficulty(d.code)}
              style={[styles.optRow, difficulty === d.code && styles.optRowActive]}
            >
              <Text style={[styles.optText, difficulty === d.code && { color: "#fff" }]}>{d.label}</Text>
            </Pressable>
          ))}

          <Text style={styles.label}>Frequency</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {FREQS.map((f) => (
              <Pressable
                key={f.code}
                testID={`freq-${f.code}`}
                onPress={() => setFrequency(f.code)}
                style={[styles.freqChip, frequency === f.code && styles.freqChipActive]}
              >
                <Text style={[styles.freqText, frequency === f.code && { color: "#fff" }]}>{f.label}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Reminder time (optional)</Text>
          <TextInput
            testID="reminder-input"
            value={reminder}
            onChangeText={setReminder}
            style={styles.input}
            placeholder="HH:MM (e.g. 08:00)"
            placeholderTextColor={colors.muted}
            keyboardType="numbers-and-punctuation"
          />
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            style={[styles.saveBtn, (!title.trim() || saving) && { opacity: 0.5 }]}
            onPress={save}
            disabled={!title.trim() || saving}
            testID="save-habit-btn"
          >
            <Text style={styles.saveText}>{saving ? "Saving..." : "Create habit 🚀"}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: spacing.lg,
  },
  cancel: { color: colors.muted, fontWeight: "700", fontSize: 15, width: 60 },
  title: { fontSize: 18, fontWeight: "900", color: colors.onSurface },
  label: { fontSize: 12, fontWeight: "900", color: colors.muted, marginTop: spacing.lg, marginBottom: 8 },
  input: {
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.md,
    borderRadius: radius.md,
    fontSize: 16,
    color: colors.onSurface,
    fontWeight: "700",
    borderWidth: 2,
    borderColor: colors.border,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  iconChip: {
    width: 52, height: 52,
    borderRadius: radius.md,
    alignItems: "center", justifyContent: "center",
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2, borderColor: colors.border,
  },
  iconChipActive: { backgroundColor: colors.brandTertiary, borderColor: colors.brandPrimary },
  iconText: { fontSize: 24 },
  optRow: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary,
    marginBottom: 8,
    borderWidth: 2, borderColor: colors.border,
  },
  optRowActive: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  optText: { color: colors.onSurface, fontWeight: "800", fontSize: 14 },
  freqChip: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2, borderColor: colors.border,
    alignItems: "center",
  },
  freqChipActive: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  freqText: { color: colors.onSurface, fontWeight: "800" },
  footer: {
    position: "absolute", left: 0, right: 0, bottom: 0,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  saveBtn: {
    backgroundColor: colors.brandPrimary,
    padding: spacing.lg,
    borderRadius: radius.pill,
    alignItems: "center",
    ...shadow.card,
  },
  saveText: { color: "#fff", fontWeight: "900", fontSize: 16 },
});
