import { createNativeStackNavigator } from "@react-navigation/native-stack";

import LoginScreen from "@/screens/Auth/LoginScreen";
import SignupScreen from "@/screens/Auth/SignupScreen";

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
    return (
        <Stack.Navigator initialRouteName="Login">
            <Stack.Screen
                name="Login"
                component={LoginScreen}
                options={{ title: "Login" }}
            />

            <Stack.Screen
                name="Signup"
                component={SignupScreen}
                options={{ title: "Create Account" }}
            />
        </Stack.Navigator>
    );
}