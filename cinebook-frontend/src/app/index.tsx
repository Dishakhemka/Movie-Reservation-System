import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { getToken } from "@/screens/Api/tokenStore";

export default function IndexRoute() {
  useEffect(() => {
    let active = true;
    getToken("authToken").then((token) => {
      if (active) router.replace(token ? "/movies" : "/login");
    }).catch(() => {
      if (active) router.replace("/login");
    });
    return () => { active = false; };
  }, []);

  return <View style={styles.container}><ActivityIndicator size="large" color="#f8bc46" /></View>;
}

const styles = StyleSheet.create({ container: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#101114" } });
