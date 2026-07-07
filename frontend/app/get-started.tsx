import { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { getUserId } from "@/src/session";
import { colors } from "@/src/theme";

export default function GetStarted() {
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const id = await getUserId();
      if (id) router.replace("/(tabs)");
      else router.replace("/onboarding");
    })();
  }, [router]);

  return (
    <View style={styles.wrap}>
      <ActivityIndicator size="large" color={colors.brandPrimary} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
});
