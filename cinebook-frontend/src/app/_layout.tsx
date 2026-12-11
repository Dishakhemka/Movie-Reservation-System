import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="home" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="movies" />
      <Stack.Screen name="movie/[id]" />
      <Stack.Screen name="seats/[showtimeId]" />
      <Stack.Screen name="bookings" />
      <Stack.Screen name="ticket/[id]" />
    </Stack>
  );
}
