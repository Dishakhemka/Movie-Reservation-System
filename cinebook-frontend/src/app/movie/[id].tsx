import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { getMovie, getShowtimes, type Movie, type Showtime } from "@/screens/Api/catalogService";

const dateKey = (offset: number) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
};

export default function MovieDetailsRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [shows, setShows] = useState<Showtime[]>([]);
  const [dayOffset, setDayOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getMovie(id), getShowtimes({ movieId: id, date: dateKey(dayOffset) })])
      .then(([movieData, showData]) => { if (active) { setMovie(movieData); setShows(showData); } })
      .catch(() => { if (active) setError("Could not load this movie and its showtimes."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, dayOffset]);

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#f8bc46" /></View>;
  if (error || !movie) return <View style={styles.center}><Text style={styles.error}>{error || "Movie not found."}</Text><Pressable onPress={() => router.back()}><Text style={styles.link}>Go back</Text></Pressable></View>;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}><Text style={styles.link}>‹  Movies</Text></Pressable>
        <Text style={styles.eyebrow}>{movie.genre.toUpperCase()}  ·  {movie.language.toUpperCase()}</Text>
        <Text style={styles.title}>{movie.title}</Text>
        <Text style={styles.meta}>{movie.duration} min {movie.rating ? `·  ★ ${movie.rating.toFixed(1)}` : ""}</Text>
        <Text style={styles.description}>{movie.description}</Text>

        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Choose a showtime</Text></View>
        <View style={styles.days}>
          {[0, 1].map((offset) => <Pressable key={offset} style={[styles.day, dayOffset === offset && styles.daySelected]} onPress={() => setDayOffset(offset)}><Text style={[styles.dayText, dayOffset === offset && styles.dayTextSelected]}>{offset === 0 ? "Today" : "Tomorrow"}</Text><Text style={[styles.dayDate, dayOffset === offset && styles.dayTextSelected]}>{new Date(dateKey(offset) + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</Text></Pressable>)}
        </View>

        {shows.length === 0 ? <Text style={styles.empty}>No upcoming screenings for this date. Try another day.</Text> : shows.map((show) => (
          <Pressable key={show.id} style={styles.showCard} onPress={() => router.push({ pathname: "/seats/[showtimeId]", params: { showtimeId: show.id } })}>
            <View style={styles.showTime}><Text style={styles.time}>{new Date(show.startTime).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</Text><Text style={styles.muted}>{show.screen.name}</Text></View>
            <View style={styles.showTheatre}><Text style={styles.theatre}>{show.screen.theatre.name}</Text><Text style={styles.muted}>{show.screen.theatre.city}</Text></View>
            <View style={styles.showPrice}><Text style={styles.price}>₹{Number(show.price).toFixed(0)}</Text><Text style={styles.muted}>per seat</Text></View>
            <Text style={styles.arrow}>›</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#101114" },
  content: { padding: 20, paddingBottom: 42, gap: 14 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#101114", gap: 12, padding: 20 },
  link: { color: "#f8bc46", fontWeight: "800", fontSize: 16 },
  eyebrow: { color: "#f8bc46", fontSize: 12, fontWeight: "800", letterSpacing: 1.6, marginTop: 20 },
  title: { color: "#fff", fontSize: 34, fontWeight: "900" },
  meta: { color: "#bebec5", fontSize: 15 },
  description: { color: "#dedee2", fontSize: 16, lineHeight: 24, marginVertical: 8 },
  sectionHeader: { marginTop: 16 },
  sectionTitle: { color: "#fff", fontSize: 21, fontWeight: "800" },
  days: { flexDirection: "row", gap: 10 },
  day: { padding: 12, minWidth: 105, backgroundColor: "#1b1c22", borderRadius: 12, borderWidth: 1, borderColor: "#34353d" },
  daySelected: { borderColor: "#f8bc46", backgroundColor: "#332a18" },
  dayText: { color: "#fff", fontWeight: "800" },
  dayDate: { color: "#aaaab2", marginTop: 3, fontSize: 12 },
  dayTextSelected: { color: "#f8bc46" },
  showCard: { flexDirection: "row", alignItems: "center", backgroundColor: "#1b1c22", borderRadius: 14, padding: 14, gap: 10, borderWidth: 1, borderColor: "#2a2b33" },
  showTime: { minWidth: 72 },
  time: { color: "#f8bc46", fontWeight: "900", fontSize: 16 },
  showTheatre: { flex: 1 },
  theatre: { color: "#fff", fontWeight: "800" },
  showPrice: { alignItems: "flex-end" },
  price: { color: "#fff", fontWeight: "800" },
  muted: { color: "#aaaab2", fontSize: 12, marginTop: 3 },
  arrow: { color: "#f8bc46", fontSize: 26 },
  empty: { color: "#b7b7bd", paddingVertical: 16 },
  error: { color: "#ff9999", textAlign: "center" },
});
