import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { listMovies, type Movie } from "@/screens/Api/catalogService";

export default function MoviesRoute() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("");
  const [language, setLanguage] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadMovies = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true); else setLoading(true);
    setError("");
    try { setMovies(await listMovies({ q: query.trim() || undefined, genre: genre.trim() || undefined, language: language.trim() || undefined })); }
    catch { setError("Could not load movies. Check the API URL and backend, then try again."); }
    finally { setLoading(false); setRefreshing(false); }
  }, [query, genre, language]);

  useEffect(() => {
    const timer = setTimeout(() => { void loadMovies(); }, 250);
    return () => clearTimeout(timer);
  }, [loadMovies]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View><Text style={styles.eyebrow}>CINEBOOK</Text><Text style={styles.title}>Now showing</Text></View>
        <View style={styles.headerActions}>
          <Pressable onPress={() => router.push("/bookings")}><Text style={styles.headerLink}>Tickets</Text></Pressable>
          <Pressable onPress={() => router.push("/profile")}><Text style={styles.avatar}>ME</Text></Pressable>
        </View>
      </View>
      <TextInput value={query} onChangeText={setQuery} placeholder="Search movies" placeholderTextColor="#888a93" style={styles.search} returnKeyType="search" />
      <View style={styles.filters}>
        <TextInput value={genre} onChangeText={setGenre} placeholder="Genre" placeholderTextColor="#888a93" style={styles.filterInput} />
        <TextInput value={language} onChangeText={setLanguage} placeholder="Language" placeholderTextColor="#888a93" style={styles.filterInput} />
      </View>
      {loading ? <View style={styles.center}><ActivityIndicator size="large" color="#f8bc46" /></View> : error ? (
        <View style={styles.center}><Text style={styles.error}>{error}</Text><Pressable onPress={() => void loadMovies()}><Text style={styles.buttonText}>Retry</Text></Pressable></View>
      ) : (
        <FlatList
          data={movies}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadMovies(true)} tintColor="#f8bc46" />}
          contentContainerStyle={movies.length ? styles.list : styles.center}
          ListEmptyComponent={<Text style={styles.muted}>No movies match these filters.</Text>}
          renderItem={({ item }) => (
            <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed]} onPress={() => router.push({ pathname: "/movie/[id]", params: { id: item.id } })}>
              <View style={styles.poster}><Text style={styles.posterInitial}>{item.title.slice(0, 1)}</Text><Text style={styles.posterTag}>CINEMA</Text></View>
              <View style={styles.movieInfo}>
                <Text style={styles.movieTitle}>{item.title}</Text>
                <Text style={styles.muted}>{item.genre} · {item.language} · {item.duration} min</Text>
                <Text numberOfLines={2} style={styles.description}>{item.description}</Text>
                <Text style={styles.rating}>{item.rating ? `★ ${item.rating.toFixed(1)}` : "New release"}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#101114", paddingHorizontal: 18 },
  header: { paddingTop: 8, paddingBottom: 18, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  eyebrow: { color: "#f8bc46", fontSize: 12, fontWeight: "800", letterSpacing: 2 },
  title: { color: "#fff", fontSize: 30, fontWeight: "800", marginTop: 4 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 14 },
  headerLink: { color: "#f3f3f4", fontWeight: "700" },
  avatar: { color: "#101114", backgroundColor: "#f8bc46", width: 38, height: 38, textAlign: "center", textAlignVertical: "center", overflow: "hidden", borderRadius: 19, fontWeight: "800", paddingTop: 10 },
  search: { backgroundColor: "#202127", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, color: "#fff", marginBottom: 10 },
  filters: { flexDirection: "row", gap: 10, marginBottom: 6 },
  filterInput: { flex: 1, backgroundColor: "#202127", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: "#fff" },
  list: { paddingVertical: 14, gap: 12 },
  card: { backgroundColor: "#1b1c22", borderRadius: 16, padding: 12, flexDirection: "row", alignItems: "center", gap: 13, borderWidth: 1, borderColor: "#2a2b33" },
  poster: { width: 76, height: 104, borderRadius: 10, backgroundColor: "#35313a", alignItems: "center", justifyContent: "center" },
  posterInitial: { color: "#f8bc46", fontSize: 44, fontWeight: "900" },
  posterTag: { color: "#c7c7cd", fontSize: 8, letterSpacing: 1, position: "absolute", bottom: 8 },
  movieInfo: { flex: 1, gap: 5 },
  movieTitle: { color: "#fff", fontSize: 17, fontWeight: "800" },
  muted: { color: "#a6a7ae", fontSize: 13 },
  description: { color: "#d2d2d7", fontSize: 13, lineHeight: 18 },
  rating: { color: "#f8bc46", fontWeight: "800", marginTop: 2 },
  chevron: { color: "#f8bc46", fontSize: 26, paddingHorizontal: 3 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14 },
  error: { color: "#ff9999", textAlign: "center" },
  buttonText: { color: "#f8bc46", fontWeight: "800" },
  pressed: { opacity: 0.76 },
});
