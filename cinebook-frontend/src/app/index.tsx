import LoginScreen from "@/screens/Auth/LoginScreen";
import * as SecureStore from "expo-secure-store";
import { useEffect } from "react";
import { router } from "expo-router";

export default function HomeScreen() {
  useEffect(() => {
    SecureStore.getItemAsync("authToken").then((token) => {
      if (token) router.replace("/home");
    });
  }, []);
  return <LoginScreen />;
}
