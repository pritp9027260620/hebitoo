import React, { useEffect } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withSpring,
} from "react-native-reanimated";
import { colors, spacing, radius, shadow } from "../theme";

export default function HabitCard({
  title,
  icon,
  difficulty,
  color,
  completed,
  onPress,
  testID,
}: {
  title: string;
  icon: string;
  difficulty: string;
  color?: string;
  completed: boolean;
  onPress: () => void;
  testID?: string;
}) {
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);

  useEffect(() => {
    if (completed) {
      scale.value = withSequence(
        withTiming(0.94, { duration: 100 }),
        withSpring(1, { damping: 5 })
      );
      rotate.value = withSequence(
        withTiming(-3, { duration: 60 }),
        withTiming(3, { duration: 60 }),
        withTiming(0, { duration: 60 })
      );
    }
  }, [completed]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }],
  }));

  const handlePress = async () => {
    if (completed) return;
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onPress();
  };

  const bg = completed ? colors.success : (color || colors.brandPrimary);
  const diffLabel = difficulty === "easy" ? "Easy" : difficulty === "medium" ? "Medium" : "Hard";

  return (
    <Animated.View style={[styles.card, animStyle, completed && styles.cardDone]} testID={testID}>
      <View style={[styles.iconBox, { backgroundColor: colors.brandTertiary }]}>
        <Text style={styles.iconText}>{icon}</Text>
      </View>
      <View style={styles.middle}>
        <Text style={[styles.title, completed && styles.titleDone]}>{title}</Text>
        <View style={styles.metaRow}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>{diffLabel}</Text>
          </View>
        </View>
      </View>
      <Pressable
        onPress={handlePress}
        style={[styles.checkBtn, { backgroundColor: bg }]}
        testID={`${testID}-check`}
        hitSlop={8}
      >
        <Text style={styles.checkIcon}>{completed ? "✓" : "○"}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  cardDone: {
    backgroundColor: "#F4FBF7",
    borderColor: colors.success,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  iconText: { fontSize: 26 },
  middle: { flex: 1 },
  title: { fontSize: 17, fontWeight: "800", color: colors.onSurface },
  titleDone: { textDecorationLine: "line-through", color: colors.muted },
  metaRow: { flexDirection: "row", marginTop: 4 },
  pill: {
    backgroundColor: colors.surfaceTertiary,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  pillText: { fontSize: 11, color: colors.onSurfaceTertiary, fontWeight: "700" },
  checkBtn: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  checkIcon: { color: "#fff", fontSize: 24, fontWeight: "900" },
});
