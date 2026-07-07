import React, { useEffect } from "react";
import { View, Text, StyleSheet, Pressable, useWindowDimensions } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
} from "react-native-reanimated";
import { colors, spacing, radius, shadow } from "../theme";
import Confetti from "./Confetti";

export default function RewardModal({
  visible,
  points,
  message,
  badge,
  onClose,
}: {
  visible: boolean;
  points: number;
  message: string;
  badge?: { title: string; emoji: string; description?: string } | null;
  onClose: () => void;
}) {
  const { width } = useWindowDimensions();
  const scale = useSharedValue(0);
  const wobble = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      scale.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.back(1.4)) });
      wobble.value = withRepeat(
        withSequence(
          withTiming(-5, { duration: 200 }),
          withTiming(5, { duration: 200 }),
          withTiming(0, { duration: 200 })
        ),
        -1,
        false
      );
    } else {
      scale.value = 0;
    }
  }, [visible]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${wobble.value}deg` }],
  }));

  if (!visible) return null;

  return (
    <View style={styles.overlay} testID="reward-modal">
      <Confetti show={visible} />
      <Animated.View style={[styles.card, style, { width: Math.min(width - 48, 340) }]}>
        <Text style={styles.emoji}>{badge?.emoji || "🎉"}</Text>
        <Text style={styles.title}>+{points} XP</Text>
        <Text style={styles.msg}>{message}</Text>
        {badge && (
          <View style={styles.badgeBox}>
            <Text style={styles.badgeTitle}>New badge: {badge.title}</Text>
            {badge.description ? <Text style={styles.badgeDesc}>{badge.description}</Text> : null}
          </View>
        )}
        <Pressable style={styles.btn} onPress={onClose} testID="reward-close-btn">
          <Text style={styles.btnText}>Awesome!</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: "rgba(45,42,38,0.55)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
    elevation: 999,
  },
  card: {
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.xl,
    borderRadius: radius.lg,
    alignItems: "center",
    ...shadow.card,
  },
  emoji: { fontSize: 64, marginBottom: spacing.sm },
  title: { fontSize: 36, fontWeight: "900", color: colors.brandPrimary },
  msg: {
    marginTop: spacing.sm,
    fontSize: 16,
    color: colors.onSurface,
    textAlign: "center",
    fontWeight: "600",
    lineHeight: 22,
  },
  badgeBox: {
    marginTop: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.brandTertiary,
    borderRadius: radius.md,
    alignItems: "center",
    alignSelf: "stretch",
  },
  badgeTitle: { fontWeight: "800", color: colors.onBrandTertiary, fontSize: 15 },
  badgeDesc: { fontSize: 12, color: colors.onBrandTertiary, marginTop: 2, textAlign: "center" },
  btn: {
    marginTop: spacing.xl,
    backgroundColor: colors.brandPrimary,
    paddingHorizontal: spacing.xl,
    paddingVertical: 14,
    borderRadius: radius.pill,
    alignSelf: "stretch",
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 16 },
});
