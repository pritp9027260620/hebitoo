import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { colors, spacing, radius } from "../theme";

const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

export default function StreakBar({
  completedDays,
  streak,
}: {
  completedDays: boolean[]; // length 7 mon..sun
  streak: number;
}) {
  const days = Array.from({ length: 7 }).map((_, i) => completedDays[i] ?? false);
  return (
    <View style={styles.wrap} testID="streak-bar">
      <View style={styles.header}>
        <Text style={styles.streakText}>🔥 {streak}-day streak</Text>
        <Text style={styles.subText}>Habitoo says: keep it hot!</Text>
      </View>
      <View style={styles.row}>
        {days.map((done, i) => (
          <View key={i} style={styles.dayCol}>
            <View style={[styles.dot, done && styles.dotDone]} testID={`streak-day-${i}`}>
              {done ? <Text style={styles.check}>✓</Text> : null}
            </View>
            <Text style={styles.dayLabel}>{DAY_LABELS[i]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: { marginBottom: spacing.md },
  streakText: { fontSize: 20, fontWeight: "800", color: colors.onSurface },
  subText: { fontSize: 13, color: colors.muted, marginTop: 2 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  dayCol: { alignItems: "center", flex: 1 },
  dot: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
    borderWidth: 2,
    borderColor: colors.border,
  },
  dotDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  check: { color: "#fff", fontWeight: "900", fontSize: 16 },
  dayLabel: { fontSize: 11, color: colors.muted, fontWeight: "700" },
});
