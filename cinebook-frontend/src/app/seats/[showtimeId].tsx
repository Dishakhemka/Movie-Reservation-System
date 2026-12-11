import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { getSeatMap, type ShowtimeSeat } from "@/screens/Api/catalogService";
import { confirmBooking, holdSeats } from "@/screens/Api/bookingService";

export default function SeatSelectionRoute() {
  const { showtimeId } = useLocalSearchParams<{ showtimeId: string }>();
  const [seatMap, setSeatMap] = useState<Awaited<ReturnType<typeof getSeatMap>> | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadSeats = useCallback(async () => {
    try { setSeatMap(await getSeatMap(showtimeId)); }
    catch { setError("Could not load the seat map. Your session may have expired."); }
    finally { setLoading(false); }
  }, [showtimeId]);

  useEffect(() => {
    let active = true;
    getSeatMap(showtimeId).then((data) => { if (active) setSeatMap(data); })
      .catch(() => { if (active) setError("Could not load the seat map. Your session may have expired."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [showtimeId]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const rows = useMemo(() => {
    const grouped = new Map<string, ShowtimeSeat[]>();
    for (const seat of seatMap?.seats ?? []) {
      const row = seat.seatNumber.match(/^[A-Za-z]+/)?.[0] ?? "Other";
      grouped.set(row, [...(grouped.get(row) ?? []), seat]);
    }
    return [...grouped.entries()];
  }, [seatMap]);

  const toggleSeat = (seat: ShowtimeSeat) => {
    if (seat.status === "BOOKED" || (seat.status === "HELD" && !seat.heldByMe)) return;
    setSelected((previous) => previous.includes(seat.id) ? previous.filter((id) => id !== seat.id) : previous.length < 8 ? [...previous, seat.id] : previous);
  };

  const handleHold = async () => {
    if (!selected.length) return;
    setBusy(true); setError("");
    try {
      const response = await holdSeats(showtimeId, selected);
      const deadline = new Date(response.data.expiresAt).getTime();
      setExpiresAt(deadline);
      setSeatMap((current) => current ? { ...current, seats: current.seats.map((seat) => selected.includes(seat.id) ? { ...seat, status: "HELD", heldByMe: true } : seat) } : current);
    } catch (e: any) { setError(e.response?.data?.message ?? "Could not hold these seats."); }
    finally { setBusy(false); }
  };

  const handleConfirm = async () => {
    if (!selected.length || !expiresAt || expiresAt <= now) { setError("Hold your selected seats again before confirming."); return; }
    setBusy(true); setError("");
    try {
      const booking = await confirmBooking(showtimeId, selected);
      router.replace({ pathname: "/ticket/[id]", params: { id: booking.id } });
    } catch (e: any) { setError(e.response?.data?.message ?? "Could not confirm this booking."); }
    finally { setBusy(false); }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#f8bc46" /></View>;
  if (!seatMap) return <View style={styles.center}><Text style={styles.error}>{error || "Seat map unavailable."}</Text><Pressable onPress={() => void loadSeats()}><Text style={styles.link}>Try again</Text></Pressable></View>;

  const showtime = seatMap.showtime;
  const remaining = expiresAt ? Math.max(0, Math.ceil((expiresAt - now) / 1000)) : null;
  const total = Number(showtime.price) * selected.length;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}><Text style={styles.link}>‹  Showtimes</Text></Pressable>
        <Text style={styles.title}>Choose your seats</Text>
        <Text style={styles.meta}>{showtime.movie.title} · {showtime.theatre.name}</Text>
        <Text style={styles.meta}>{new Date(showtime.startTime).toLocaleString()} · {showtime.screen.name}</Text>
        <View style={styles.screen}><Text style={styles.screenText}>SCREEN</Text></View>
        <View style={styles.legend}>
          <Text style={styles.legendText}>□ Available</Text><Text style={styles.legendText}>■ Selected</Text><Text style={styles.legendText}>× Taken</Text>
        </View>
        <View style={styles.map}>
          {rows.map(([rowName, rowSeats]) => <View key={rowName} style={styles.row}><Text style={styles.rowLabel}>{rowName}</Text>{rowSeats.map((seat) => {
            const isSelected = selected.includes(seat.id);
            const taken = seat.status === "BOOKED" || (seat.status === "HELD" && !seat.heldByMe);
            return <Pressable key={seat.id} disabled={taken} onPress={() => toggleSeat(seat)} style={[styles.seat, taken && styles.taken, (isSelected || (seat.status === "HELD" && seat.heldByMe)) && styles.selected]}><Text style={[styles.seatText, (taken || isSelected) && styles.seatTextStrong]}>{seat.seatNumber.replace(rowName, "")}</Text></Pressable>;
          })}</View>)}
        </View>
        <Text style={styles.price}>₹{Number(showtime.price).toFixed(0)} per seat · {selected.length} selected · ₹{total.toFixed(2)}</Text>
        {remaining !== null && <Text style={remaining ? styles.hold : styles.error}>{remaining ? `Seats held for ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}` : "Seat hold expired"}</Text>}
        {!!error && <Text style={styles.error}>{error}</Text>}
        {!expiresAt || remaining === 0 ? <Pressable disabled={!selected.length || busy} style={[styles.action, (!selected.length || busy) && styles.disabled]} onPress={() => void handleHold()}><Text style={styles.actionText}>{busy ? "Holding…" : "Hold selected seats"}</Text></Pressable> : <Pressable disabled={!selected.length || busy} style={[styles.action, (!selected.length || busy) && styles.disabled]} onPress={() => Alert.alert("Confirm booking", `Pay ₹${total.toFixed(2)} using simulated payment?`, [{ text: "Review", style: "cancel" }, { text: "Confirm", onPress: () => void handleConfirm() }])}><Text style={styles.actionText}>{busy ? "Confirming…" : `Pay ₹${total.toFixed(2)} · Confirm`}</Text></Pressable>}
        <Text style={styles.note}>Payment is simulated in this project; no money will be charged.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#101114" },
  content: { padding: 18, paddingBottom: 32, gap: 12 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#101114", gap: 12 },
  link: { color: "#f8bc46", fontWeight: "800", fontSize: 16 },
  title: { color: "#fff", fontSize: 28, fontWeight: "900", marginTop: 14 },
  meta: { color: "#bdbdc4" },
  screen: { marginTop: 20, marginBottom: 10, marginHorizontal: 16, height: 36, borderTopWidth: 3, borderColor: "#f8bc46", borderRadius: 40, alignItems: "center", justifyContent: "center" },
  screenText: { color: "#8c8d95", fontSize: 10, letterSpacing: 3 },
  legend: { flexDirection: "row", justifyContent: "center", gap: 18, marginBottom: 8 },
  legendText: { color: "#bdbdc4", fontSize: 11 },
  map: { alignSelf: "center", gap: 10, paddingVertical: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 5 },
  rowLabel: { color: "#f8bc46", width: 14, fontWeight: "800" },
  seat: { width: 31, height: 32, borderRadius: 7, borderWidth: 1, borderColor: "#71737d", alignItems: "center", justifyContent: "center", backgroundColor: "#202127" },
  taken: { backgroundColor: "#55565e", borderColor: "#55565e" },
  selected: { backgroundColor: "#f8bc46", borderColor: "#f8bc46" },
  seatText: { color: "#e2e2e5", fontSize: 10 },
  seatTextStrong: { color: "#151515", fontWeight: "800" },
  price: { color: "#fff", textAlign: "center", fontWeight: "800", marginTop: 12 },
  hold: { color: "#f8bc46", textAlign: "center", fontWeight: "700" },
  action: { backgroundColor: "#f8bc46", borderRadius: 12, padding: 15, alignItems: "center", marginTop: 5 },
  actionText: { color: "#171717", fontWeight: "900", fontSize: 16 },
  disabled: { opacity: 0.45 },
  note: { color: "#92939a", fontSize: 12, textAlign: "center" },
  error: { color: "#ff9999", textAlign: "center" },
});
