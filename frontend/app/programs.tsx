import { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { api } from "@/src/api";
import { getUserId } from "@/src/session";

export default function Programs() {
  const router = useRouter();
  const [packs, setPacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const p: any = await api.listPacks();
      setPacks(p);
      setLoading(false);
    })();
  }, []);

  const join = async (id: string) => {
    const uid = await getUserId();
    if (!uid) return;
    setJoining(id);
    try {
      await api.joinPack(id, uid);
      router.back();
    } finally {
      setJoining(null);
    }
  };

  if (loading) return <SafeAreaView style={styles.safe}><ActivityIndicator style={{ marginTop: 40 }} color={colors.brandPrimary} /></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} testID="close-programs-btn">
          <Text style={styles.cancel}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>Program Packs</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}>
        <Text style={styles.subtitle}>Guided challenges to kickstart a new habit rhythm.</Text>

        <View style={styles.grid}>
          {packs.map((p, i) => (
            <View key={p.id} style={[styles.card, { borderColor: p.color }]} testID={`pack-card-${i}`}>
              <View style={[styles.iconBox, { backgroundColor: p.color }]}>
                <Text style={styles.iconText}>{p.icon}</Text>
              </View>
              <Text style={styles.cardTitle}>{p.title}</Text>
              <Text style={styles.cardDesc}>{p.description}</Text>
              <View style={styles.tasks}>
                {p.tasks.map((t: any, j: number) => (
                  <View key={j} style={styles.taskRow}>
                    <Text style={styles.taskIcon}>{t.icon}</Text>
                    <Text style={styles.taskTitle}>{t.title}</Text>
                  </View>
                ))}
              </View>
              <Pressable
                style={[styles.joinBtn, { backgroundColor: p.color }]}
                onPress={() => join(p.id)}
                disabled={joining === p.id}
                testID={`join-pack-${p.id}`}
              >
                <Text style={styles.joinText}>{joining === p.id ? "Joining..." : "Join challenge 🚀"}</Text>
              </Pressable>
            </View>
          ))}
        </View>
      </ScrollView>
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
  cancel: { color: colors.muted, fontWeight: "800", fontSize: 15, width: 60 },
  title: { fontSize: 18, fontWeight: "900", color: colors.onSurface },
  subtitle: { fontSize: 13, color: colors.muted, marginBottom: spacing.lg, fontWeight: "700" },
  grid: { gap: 16 },
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 2,
    ...shadow.soft,
  },
  iconBox: {
    width: 56, height: 56, borderRadius: radius.md,
    alignItems: "center", justifyContent: "center",
    marginBottom: spacing.sm,
  },
  iconText: { fontSize: 30 },
  cardTitle: { fontSize: 20, fontWeight: "900", color: colors.onSurface },
  cardDesc: { fontSize: 13, color: colors.muted, fontWeight: "700", marginTop: 2 },
  tasks: { marginTop: spacing.md, marginBottom: spacing.md },
  taskRow: { flexDirection: "row", alignItems: "center", paddingVertical: 4 },
  taskIcon: { fontSize: 16, marginRight: 8 },
  taskTitle: { fontSize: 14, color: colors.onSurface, fontWeight: "700" },
  joinBtn: {
    padding: spacing.md,
    borderRadius: radius.pill,
    alignItems: "center",
    marginTop: spacing.sm,
  },
  joinText: { color: "#fff", fontWeight: "900", fontSize: 15 },
});
