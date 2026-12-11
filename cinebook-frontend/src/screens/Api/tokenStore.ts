import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export async function getToken(key: "authToken" | "refreshToken") {
  if (Platform.OS === "web") {
    return typeof globalThis.sessionStorage === "undefined" ? null : globalThis.sessionStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

export async function setToken(key: "authToken" | "refreshToken", value: string) {
  if (Platform.OS === "web") {
    if (typeof globalThis.sessionStorage !== "undefined") globalThis.sessionStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function clearTokens() {
  if (Platform.OS === "web") {
    if (typeof globalThis.sessionStorage !== "undefined") {
      globalThis.sessionStorage.removeItem("authToken");
      globalThis.sessionStorage.removeItem("refreshToken");
    }
    return;
  }
  await Promise.all([SecureStore.deleteItemAsync("authToken"), SecureStore.deleteItemAsync("refreshToken")]);
}
