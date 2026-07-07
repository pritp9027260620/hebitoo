import { useEffect, useMemo, useRef, useState } from "react";
import {
  View, Text, StyleSheet, Pressable, TextInput, useWindowDimensions, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Accelerometer } from "expo-sensors";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming,
} from "react-native-reanimated";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { api } from "@/src/api";

const WORDS = ["habitoo", "sunshine", "cactus", "orbit", "waffle", "rocket", "banana", "cosmos"];

function MathChallenge({ onSolve }: { onSolve: () => void }) {
  const [a] = useState(() => 3 + Math.floor(Math.random() * 9));
  const [b] = useState(() => 3 + Math.floor(Math.random() * 9));
  const [op] = useState(() => (Math.random() > 0.5 ? "+" : "×"));
  const answer = op === "+" ? a + b : a * b;
  const [v, setV] = useState("");
  useEffect(() => {
    if (parseInt(v, 10) === answer) onSolve();
  }, [v]);
  return (
    <View>
      <Text style={styles.chLabel}>Solve to dismiss:</Text>
      <Text style={styles.chBig}>{a} {op} {b} = ?</Text>
      <TextInput
        testID="math-answer-input"
        style={styles.chInput}
        value={v}
        onChangeText={setV}
        keyboardType="number-pad"
        placeholder="Your answer"
        placeholderTextColor={colors.muted}
        autoFocus
      />
    </View>
  );
}

function TypeWordChallenge({ onSolve }: { onSolve: () => void }) {
  const target = useMemo(() => WORDS[Math.floor(Math.random() * WORDS.length)], []);
  const [v, setV] = useState("");
  useEffect(() => {
    if (v.trim().toLowerCase() === target) onSolve();
  }, [v]);
  return (
    <View>
      <Text style={styles.chLabel}>Type this word exactly:</Text>
      <Text style={styles.chBig}>{target}</Text>
      <TextInput
        testID="type-word-input"
        style={styles.chInput}
        value={v}
        onChangeText={setV}
        autoFocus
        autoCapitalize="none"
        placeholder="Type here..."
        placeholderTextColor={colors.muted}
      />
    </View>
  );
}

function ShakeChallenge({ onSolve }: { onSolve: () => void }) {
  const [count, setCount] = useState(0);
  const target = 10;
  const lastShake = useRef(0);
  useEffect(() => {
    if (Platform.OS === "web") return;
    let sub: any;
    try {
      Accelerometer.setUpdateInterval(120);
      sub = Accelerometer.addListener(({ x, y, z }) => {
        const mag = Math.sqrt(x * x + y * y + z * z);
        const now = Date.now();
        if (mag > 1.8 && now - lastShake.current > 300) {
          lastShake.current = now;
          setCount((c) => Math.min(target, c + 1));
        }
      });
    } catch {}
    return () => sub?.remove?.();
  }, []);
  useEffect(() => {
    if (count >= target) onSolve();
  }, [count]);
  return (
    <View style={{ alignItems: "center" }}>
      <Text style={styles.chLabel}>Shake the phone 10 times</Text>
      <Text style={styles.chBig}>{count} / {target}</Text>
      <Pressable
        testID="shake-tap-fallback"
        onPress={() => setCount((c) => Math.min(target, c + 1))}
        style={styles.tapFallback}
      >
        <Text style={styles.tapFallbackText}>Or tap here 10× (web)</Text>
      </Pressable>
    </View>
  );
}

function TapTargetChallenge({ onSolve }: { onSolve: () => void }) {
  const [count, setCount] = useState(0);
  const target = 5;
  const pos = useSharedValue(0);
  const { width } = useWindowDimensions();
  useEffect(() => {
    pos.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 700 }),
        withTiming(0, { duration: 700 })
      ),
      -1,
      false
    );
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: pos.value * (width - 140) }],
  }));
  useEffect(() => {
    if (count >= target) onSolve();
  }, [count]);
  return (
    <View>
      <Text style={styles.chLabel}>Tap the moving button {target}×</Text>
      <Text style={[styles.chBig, { textAlign: "center" }]}>{count} / {target}</Text>
      <View style={{ height: 80, justifyContent: "center", marginTop: spacing.md }}>
        <Animated.View style={style}>
          <Pressable
            testID="moving-target-btn"
            onPress={() => setCount((c) => Math.min(target, c + 1))}
            style={styles.movingBtn}
          >
            <Text style={styles.movingText}>TAP</Text>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

export default function AlarmRing() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; challenge: string; label?: string }>();
  const challenge = String(params.challenge || "math");
  const label = String(params.label || "Wake up!");
  const [solved, setSolved] = useState(false);

  // pulsing time
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(withTiming(1.05, { duration: 800 }), withTiming(1, { duration: 800 })),
      -1,
      false
    );
  }, []);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  const time = new Date().toTimeString().slice(0, 5);

  const finish = async () => {
    if (solved) return;
    setSolved(true);
    try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
    try {
      if (params.id) await api.alarmDismissed(String(params.id));
    } catch {}
    setTimeout(() => router.back(), 1200);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
      </View>

      <Animated.View style={[styles.timeWrap, pulseStyle]}>
        <Text style={styles.time}>{time}</Text>
      </Animated.View>

      <View style={styles.card} testID="alarm-challenge-area">
        {solved ? (
          <View style={{ alignItems: "center" }}>
            <Text style={{ fontSize: 72 }}>🎉</Text>
            <Text style={styles.solvedText}>Nice! +15 XP</Text>
            <Text style={styles.solvedSub}>You out-brained your alarm.</Text>
          </View>
        ) : (
          <>
            {challenge === "math" && <MathChallenge onSolve={finish} />}
            {challenge === "type_word" && <TypeWordChallenge onSolve={finish} />}
            {challenge === "shake" && <ShakeChallenge onSolve={finish} />}
            {challenge === "tap_target" && <TapTargetChallenge onSolve={finish} />}
          </>
        )}
      </View>

      {!solved && (
        <Pressable style={styles.snooze} onPress={() => router.back()} testID="alarm-close-btn">
          <Text style={styles.snoozeText}>Close (no reward)</Text>
        </Pressable>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surfaceInverse },
  header: { alignItems: "center", paddingTop: spacing.lg },
  label: { color: colors.brandSecondary, fontWeight: "800", fontSize: 16 },
  timeWrap: { alignItems: "center", marginTop: spacing.lg, marginBottom: spacing.xl },
  time: { color: "#fff", fontSize: 72, fontWeight: "900", letterSpacing: -2 },
  card: {
    marginHorizontal: spacing.lg,
    padding: spacing.xl,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    ...shadow.card,
  },
  chLabel: { fontSize: 14, color: colors.muted, fontWeight: "800" },
  chBig: {
    fontSize: 40, fontWeight: "900", color: colors.onSurface, marginTop: 12, letterSpacing: 1,
  },
  chInput: {
    marginTop: spacing.lg,
    backgroundColor: colors.surfaceTertiary,
    padding: spacing.md,
    borderRadius: radius.md,
    fontSize: 22, fontWeight: "900",
    color: colors.onSurface,
    textAlign: "center",
  },
  movingBtn: {
    width: 100, height: 60, borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
    alignItems: "center", justifyContent: "center",
  },
  movingText: { color: "#fff", fontWeight: "900", fontSize: 16 },
  tapFallback: {
    marginTop: spacing.md,
    padding: 10, borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
  },
  tapFallbackText: { fontSize: 12, color: colors.onSurfaceTertiary, fontWeight: "700" },
  snooze: {
    alignSelf: "center",
    marginTop: spacing.xl,
    padding: 10,
  },
  snoozeText: { color: colors.muted, fontWeight: "700", fontSize: 13 },
  solvedText: { fontSize: 28, fontWeight: "900", color: colors.success, marginTop: spacing.sm },
  solvedSub: { fontSize: 14, color: colors.muted, marginTop: 4 },
});
