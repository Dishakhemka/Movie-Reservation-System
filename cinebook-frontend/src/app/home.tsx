import { useEffect, useState } from "react";
import { ActivityIndicator, Button, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { logoutApi, meApi, type User } from "@/screens/Api/authService";
import { clearTokens } from "@/screens/Api/tokenStore";

export default function HomeScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    meApi().then(setUser).catch(async () => {
      await clearTokens();
      router.replace("/");
    }).finally(() => setLoading(false));
  }, []);

  const logout = async () => {
    try { await logoutApi(); } catch { /* Clear local credentials even if the network is offline. */ }
    await clearTokens();
    router.replace("/");
  };

  if (loading) return <View style={styles.container}><ActivityIndicator size="large" /></View>;
  if (!user) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>CineBook</Text>
      <Text style={styles.heading}>Your account</Text>
      <Text style={styles.label}>Name</Text><Text style={styles.value}>{user.name}</Text>
      <Text style={styles.label}>Email</Text><Text style={styles.value}>{user.email}</Text>
      <Pressable onPress={() => router.push("/bookings")} style={styles.secondary}><Text style={styles.secondaryText}>My bookings</Text></Pressable>
      <Pressable onPress={() => router.replace("/movies")} style={styles.secondary}><Text style={styles.secondaryText}>Browse movies</Text></Pressable>
      <Button title="Log out" onPress={logout} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: "center", gap: 12, backgroundColor: "#fff" },
  brand: { fontSize: 18, color: "#b91c1c", fontWeight: "700" },
  heading: { fontSize: 30, fontWeight: "700", marginBottom: 16 },
  label: { fontSize: 13, color: "#666", marginTop: 8 },
  value: { fontSize: 18 },
  secondary: { backgroundColor: "#f2f2f4", padding: 14, borderRadius: 10, alignItems: "center", marginTop: 4 },
  secondaryText: { color: "#202127", fontWeight: "700" },
});
