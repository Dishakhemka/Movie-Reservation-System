import * as SecureStore from "expo-secure-store";
import { useState } from "react";
import {
    Alert,
    Button,
    Text,
    TextInput,
    View
} from "react-native";
import { loginApi } from "../Api/authService";
import { router } from "expo-router";

export default function LoginScreen() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!email.trim() || !password) {
            Alert.alert("Validation", "Please enter email and password.");
            return;
        }

        try {
            setLoading(true);

            const response = await loginApi({
                email: email.trim().toLowerCase(),
                password
            });

            await SecureStore.setItemAsync(
                "authToken",
                response.data.accessToken
            );
            await SecureStore.setItemAsync("refreshToken", response.data.refreshToken);
            router.replace("/home");
        } catch (error: any) {
            Alert.alert(
                "Login Failed",
                error.response?.data?.message || "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={{ flex: 1, padding: 24, justifyContent: "center" }}>
            <Text style={{ fontSize: 28, fontWeight: "bold" }}>
                Welcome to CineBook
            </Text>

            <TextInput
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                style={{ borderWidth: 1, padding: 12, marginTop: 20 }}
            />

            <TextInput
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                style={{ borderWidth: 1, padding: 12, marginTop: 12 }}
            />

            <Button
                title={loading ? "Logging in..." : "Login"}
                onPress={handleLogin}
                disabled={loading}
            />

            <Text
                onPress={() => router.push("/signup")}
                style={{ marginTop: 20, textAlign: "center" }}
            >
                Don&apos;t have an account? Sign up
            </Text>
        </View>
    );
}
