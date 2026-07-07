import { useState } from "react";
import {
  View, Text, TextInput, Pressable, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { api } from "@/src/api";
import { saveUser } from "@/src/session";

const AVATARS = ["🦊", "🐼", "🐯", "🐨", "🐶", "🐸", "🦁", "🐵"];

const STARTER_HABITS = [
  { title: "Drink 8 glasses of water", icon: "💧", difficulty: "easy" },
  { title: "Walk 5,000 steps", icon: "👟", difficulty: "easy" },
  { title: "Read 10 pages", icon: "📖", difficulty: "easy" },
  { title: "10 min meditation", icon: "🧘", difficulty: "easy" },
  { title: "No sugar today", icon: "🚫🍬", difficulty: "medium" },
  { title: "Sleep by 11pm", icon: "🌙", difficulty: "easy" },
];

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [nickname, setNickname] = useState("");
  const [avatar, setAvatar] = useState("🦊");
  const [picked, setPicked] = useState<number[]>([0, 1]);
  const [loading, setLoading] = useState(false);

  const toggle = (i: number) =>
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i].slice(0, 3)));

  const finish = async () => {
    if (!nickname.trim()) return;
    setLoading(true);
    try {
      const user: any = await api.createUser(nickname.trim(), avatar);
      for (const idx of picked) {
        const h = STARTER_HABITS[idx];
        await api.createHabit({
          user_id: user.id,
          title: h.title,
          icon: h.icon,
          difficulty: h.difficulty,
        });
      }
      await saveUser(user.id, user.nickname);
      router.replace("/(tabs)");
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {step === 0 && (
            <View style={styles.card} testID="onboarding-step-welcome">
              <Text style={styles.mascot}>{avatar}</Text>
              <Text style={styles.h1}>{"Hey! I'm Habitoo."}</Text>
              <Text style={styles.p}>
                {'Your slightly cheeky habit sidekick. Ready to turn "meh" into "heck yes"?'}
              </Text>
              <Pressable style={styles.primaryBtn} onPress={() => setStep(1)} testID="onboarding-next-1">
                <Text style={styles.primaryBtnText}>Let's go →</Text>
              </Pressable>
            </View>
          )}

          {step === 1 && (
            <View style={styles.card} testID="onboarding-step-nickname">
              <Text style={styles.h1}>What should I call you?</Text>
              <Text style={styles.p}>{"A nickname works. Or your alter-ego. No judgement."}</Text>
              <TextInput
                testID="onboarding-nickname-input"
                style={styles.input}
                value={nickname}
                onChangeText={setNickname}
                placeholder="e.g. Rocket, Nova, Jamie"
                placeholderTextColor={colors.muted}
                maxLength={20}
                autoFocus
              />
              <Text style={[styles.p, { marginTop: spacing.lg }]}>Pick a vibe:</Text>
              <View style={styles.avatarRow}>
                {AVATARS.map((a) => (
                  <Pressable
                    key={a}
                    testID={`onboarding-avatar-${a}`}
                    onPress={() => setAvatar(a)}
                    style={[styles.avatarBtn, avatar === a && styles.avatarBtnActive]}
                  >
                    <Text style={styles.avatarEmoji}>{a}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable
                style={[styles.primaryBtn, !nickname.trim() && styles.disabled]}
                disabled={!nickname.trim()}
                onPress={() => setStep(2)}
                testID="onboarding-next-2"
              >
                <Text style={styles.primaryBtnText}>Next →</Text>
              </Pressable>
            </View>
          )}

          {step === 2 && (
            <View style={styles.card} testID="onboarding-step-habits">
              <Text style={styles.h1}>Pick 1–3 starter habits</Text>
              <Text style={styles.p}>You can change these later. Baby steps 🐾</Text>
              <View style={{ marginTop: spacing.md }}>
                {STARTER_HABITS.map((h, i) => (
                  <Pressable
                    key={i}
                    testID={`onboarding-habit-${i}`}
                    style={[styles.habitRow, picked.includes(i) && styles.habitRowActive]}
                    onPress={() => toggle(i)}
                  >
                    <Text style={styles.habitIcon}>{h.icon}</Text>
                    <Text style={styles.habitTitle}>{h.title}</Text>
                    <View
                      style={[
                        styles.checkbox,
                        picked.includes(i) && { backgroundColor: colors.success, borderColor: colors.success },
                      ]}
                    >
                      {picked.includes(i) && <Text style={styles.checkboxTick}>✓</Text>}
                    </View>
                  </Pressable>
                ))}
              </View>
              <Pressable
                style={[styles.primaryBtn, (!picked.length || loading) && styles.disabled]}
                disabled={!picked.length || loading}
                onPress={finish}
                testID="onboarding-finish-btn"
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.primaryBtnText}>Start my quest! 🚀</Text>
                )}
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  scroll: { padding: spacing.lg, flexGrow: 1, justifyContent: "center" },
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  mascot: { fontSize: 96, textAlign: "center", marginBottom: spacing.md },
  h1: { fontSize: 28, fontWeight: "900", color: colors.onSurface, marginBottom: spacing.sm },
  p: { fontSize: 15, color: colors.muted, lineHeight: 22 },
  input: {
    marginTop: spacing.lg,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 18,
    color: colors.onSurface,
    borderWidth: 2,
    borderColor: colors.border,
    fontWeight: "700",
  },
  avatarRow: { flexDirection: "row", flexWrap: "wrap", marginTop: spacing.sm, gap: 8 },
  avatarBtn: {
    width: 56, height: 56,
    borderRadius: radius.md,
    alignItems: "center", justifyContent: "center",
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 2, borderColor: "transparent",
  },
  avatarBtnActive: { borderColor: colors.brandPrimary, backgroundColor: colors.brandTertiary },
  avatarEmoji: { fontSize: 28 },
  habitRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceTertiary,
    marginBottom: spacing.sm,
    borderWidth: 2,
    borderColor: "transparent",
  },
  habitRowActive: { borderColor: colors.brandPrimary },
  habitIcon: { fontSize: 24, marginRight: spacing.md },
  habitTitle: { flex: 1, fontSize: 15, fontWeight: "700", color: colors.onSurface },
  checkbox: {
    width: 24, height: 24, borderRadius: radius.pill,
    borderWidth: 2, borderColor: colors.border,
    alignItems: "center", justifyContent: "center",
    backgroundColor: colors.surfaceSecondary,
  },
  checkboxTick: { color: "#fff", fontWeight: "900" },
  primaryBtn: {
    marginTop: spacing.xl,
    backgroundColor: colors.brandPrimary,
    padding: spacing.lg,
    borderRadius: radius.pill,
    alignItems: "center",
  },
  primaryBtnText: { color: "#fff", fontWeight: "800", fontSize: 17 },
  disabled: { opacity: 0.5 },
});
