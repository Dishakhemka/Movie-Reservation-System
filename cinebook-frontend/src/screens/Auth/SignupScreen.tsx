import { useState } from "react";
import {
    Alert,
    Button,
    Text,
    TextInput,
    View
} from "react-native";
import { signupApi } from "../Api/authService";
import { router } from "expo-router";

export default function SignupScreen() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSignup = async () => {
        if (!name.trim() || !email.trim() || !password) {
            Alert.alert("Validation", "Please fill in all fields.");
            return;
        }

        if (password.length < 8) {
            Alert.alert("Validation", "Password must be at least 8 characters.");
            return;
        }

        try {
            setLoading(true);

            const response = await signupApi({
                name: name.trim(),
                email: email.trim().toLowerCase(),
                password
            });

            Alert.alert("Success", response.message || "Account created successfully.");
            router.replace("/");
        } catch (error: any) {
            Alert.alert(
                "Signup Failed",
                error.response?.data?.message || "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={{ flex: 1, padding: 24, justifyContent: "center" }}>
            <Text style={{ fontSize: 28, fontWeight: "bold" }}>
                Create Account
            </Text>

            <TextInput
                placeholder="Full Name"
                value={name}
                onChangeText={setName}
                style={{ borderWidth: 1, padding: 12, marginTop: 20 }}
            />

            <TextInput
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                style={{ borderWidth: 1, padding: 12, marginTop: 12 }}
            />

            <TextInput
                placeholder="Password (minimum 8 characters)"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                style={{ borderWidth: 1, padding: 12, marginTop: 12 }}
            />

            <Button
                title={loading ? "Creating account..." : "Sign Up"}
                onPress={handleSignup}
                disabled={loading}
            />

            <Text
                onPress={() => router.replace("/")}
                style={{ marginTop: 20, textAlign: "center" }}
            >
                Already have an account? Login
            </Text>
        </View>
    );
}
