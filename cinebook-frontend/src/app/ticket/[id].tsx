import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import QRCode from "react-native-qrcode-svg";
import { SafeAreaView } from "react-native-safe-area-context";
import { getBooking, type Booking } from "@/screens/Api/bookingService";

export default function TicketRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getBooking(id).then((data) => { if (active) setBooking(data); }).catch(() => { if (active) setError("Could not load this ticket."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#f8bc46" /></View>;
  if (!booking) return <View style={styles.center}><Text style={styles.error}>{error}</Text><Pressable onPress={() => router.replace("/bookings")}><Text style={styles.link}>My bookings</Text></Pressable></View>;

  const seatNames = booking.seats.map((item) => item.showtimeSeat.seat.seatNumber).join(", ");
  const qrPayload = booking.qrPayload ?? `cinebook://ticket/${booking.bookingCode}`;
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.replace("/movies")}><Text style={styles.link}>‹  Movies</Text></Pressable>
        <Text style={styles.eyebrow}>CINEBOOK TICKET</Text>
        <Text style={styles.title}>{booking.showtime.movie.title}</Text>
        <Text style={styles.meta}>{booking.showtime.screen.theatre.name} · {booking.showtime.screen.theatre.city}</Text>
        <Text style={styles.meta}>{booking.showtime.screen.name} · {new Date(booking.showtime.startTime).toLocaleString()}</Text>
        <View style={styles.ticket}>
          <View style={styles.qr}><QRCode value={qrPayload} size={190} /></View>
          <Text style={styles.bookingCode}>{booking.bookingCode}</Text>
          <Text style={styles.label}>SEATS</Text><Text style={styles.value}>{seatNames}</Text>
          <View style={styles.dashed} />
          <View style={styles.totalRow}><Text style={styles.label}>TOTAL PAID</Text><Text style={styles.total}>₹{Number(booking.totalAmount).toFixed(2)}</Text></View>
          <Text style={styles.payment}>{booking.payment?.provider === "SIMULATED" ? "Payment simulated" : booking.payment?.status}</Text>
          {booking.status === "CANCELLED" && <Text style={styles.cancelled}>CANCELLED</Text>}
        </View>
        <Text style={styles.hint}>Present this QR code and booking reference at the cinema.</Text>
        <Pressable style={styles.button} onPress={() => router.replace("/bookings")}><Text style={styles.buttonText}>View my bookings</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#101114" },
  content: { padding: 20, paddingBottom: 36, gap: 13 },
  center: { flex: 1, backgroundColor: "#101114", alignItems: "center", justifyContent: "center", gap: 14 },
  link: { color: "#f8bc46", fontWeight: "800" },
  eyebrow: { color: "#f8bc46", fontWeight: "900", letterSpacing: 2, marginTop: 16 },
  title: { color: "#fff", fontSize: 30, fontWeight: "900" },
  meta: { color: "#b9bac1" },
  ticket: { backgroundColor: "#fff", borderRadius: 20, padding: 22, alignItems: "center", marginTop: 14 },
  qr: { backgroundColor: "#fff", padding: 12, borderRadius: 12 },
  bookingCode: { fontSize: 20, color: "#111", fontWeight: "900", letterSpacing: 1.2, marginVertical: 18 },
  label: { color: "#686970", fontSize: 11, letterSpacing: 1.2, fontWeight: "800" },
  value: { color: "#171719", fontSize: 17, fontWeight: "800", marginTop: 5 },
  dashed: { width: "100%", borderTopColor: "#d2d2d5", borderTopWidth: 1, borderStyle: "dashed", marginVertical: 18 },
  totalRow: { width: "100%", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  total: { color: "#141414", fontSize: 20, fontWeight: "900" },
  payment: { color: "#777880", marginTop: 11, fontSize: 12 },
  cancelled: { color: "#bb2525", fontWeight: "900", marginTop: 10 },
  hint: { color: "#a3a4ab", textAlign: "center", lineHeight: 18 },
  button: { backgroundColor: "#f8bc46", borderRadius: 12, alignItems: "center", padding: 15, marginTop: 8 },
  buttonText: { color: "#171717", fontWeight: "900" },
  error: { color: "#ff9999" },
});
