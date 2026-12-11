import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { cancelBooking, listBookings, type Booking } from "@/screens/Api/bookingService";

export default function BookingsRoute() {
  const [type, setType] = useState<"upcoming" | "history">("upcoming");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try { setBookings(await listBookings(type)); }
    catch { setError("Could not load your bookings."); }
    finally { setLoading(false); }
  }, [type]);
  useEffect(() => {
    let active = true;
    listBookings(type).then((items) => { if (active) setBookings(items); })
      .catch(() => { if (active) setError("Could not load your bookings."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [type]);

  const onCancel = (booking: Booking) => Alert.alert("Cancel booking?", `Cancel ${booking.bookingCode}? The simulated payment will be marked refunded.`, [
    { text: "Keep booking", style: "cancel" },
    { text: "Cancel booking", style: "destructive", onPress: async () => {
      setBusyId(booking.id);
      try { await cancelBooking(booking.id); await load(); }
      catch (e: any) { setError(e.response?.data?.message ?? "Could not cancel this booking."); }
      finally { setBusyId(""); }
    } },
  ]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()}><Text style={styles.link}>‹  Back</Text></Pressable><Text style={styles.title}>My bookings</Text></View>
      <View style={styles.tabs}>{(["upcoming", "history"] as const).map((item) => <Pressable key={item} style={[styles.tab, type === item && styles.tabOn]} onPress={() => setType(item)}><Text style={[styles.tabText, type === item && styles.tabTextOn]}>{item === "upcoming" ? "Upcoming" : "History"}</Text></Pressable>)}</View>
      {loading ? <View style={styles.center}><ActivityIndicator size="large" color="#f8bc46" /></View> : error ? <View style={styles.center}><Text style={styles.error}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.link}>Retry</Text></Pressable></View> : (
        <ScrollView contentContainerStyle={styles.list}>
          {bookings.length === 0 ? <Text style={styles.empty}>No {type} bookings yet.</Text> : bookings.map((booking) => (
            <View key={booking.id} style={styles.card}>
              <Text style={styles.movie}>{booking.showtime.movie.title}</Text>
              <Text style={styles.meta}>{booking.showtime.screen.theatre.name} · {booking.showtime.screen.theatre.city}</Text>
              <Text style={styles.meta}>{new Date(booking.showtime.startTime).toLocaleString()}</Text>
              <Text style={styles.meta}>Seats: {booking.seats.map((item) => item.showtimeSeat.seat.seatNumber).join(", ")}</Text>
              <View style={styles.cardFooter}><View><Text style={styles.code}>{booking.bookingCode}</Text><Text style={styles.amount}>₹{Number(booking.totalAmount).toFixed(2)} · {booking.status}</Text></View><Pressable onPress={() => router.push({ pathname: "/ticket/[id]", params: { id: booking.id } })}><Text style={styles.link}>Ticket ›</Text></Pressable></View>
              {booking.status === "CONFIRMED" && new Date(booking.showtime.startTime) > new Date() && <Pressable disabled={busyId === booking.id} onPress={() => onCancel(booking)} style={styles.cancel}><Text style={styles.cancelText}>{busyId === booking.id ? "Cancelling…" : "Cancel reservation"}</Text></Pressable>}
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#101114", paddingHorizontal: 18 },
  header: { paddingTop: 8, gap: 14 },
  link: { color: "#f8bc46", fontWeight: "800" },
  title: { color: "#fff", fontSize: 30, fontWeight: "900" },
  tabs: { flexDirection: "row", gap: 10, marginVertical: 16 },
  tab: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, backgroundColor: "#1b1c22" },
  tabOn: { backgroundColor: "#f8bc46" },
  tabText: { color: "#eee", fontWeight: "700" },
  tabTextOn: { color: "#171717" },
  list: { gap: 12, paddingBottom: 30 },
  card: { backgroundColor: "#1b1c22", borderRadius: 16, padding: 16, gap: 7 },
  movie: { color: "#fff", fontWeight: "900", fontSize: 18 },
  meta: { color: "#b5b6bd", fontSize: 13 },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8, borderTopWidth: 1, borderTopColor: "#34353d", paddingTop: 12 },
  code: { color: "#f8bc46", fontWeight: "900" },
  amount: { color: "#d6d6db", marginTop: 3, fontSize: 12 },
  cancel: { paddingTop: 12 },
  cancelText: { color: "#ff9292", fontWeight: "700" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  empty: { color: "#b5b6bd", textAlign: "center", marginTop: 50 },
  error: { color: "#ff9999", textAlign: "center" },
});
