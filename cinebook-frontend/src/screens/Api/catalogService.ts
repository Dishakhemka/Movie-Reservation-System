import apiClient from "./apiClient";

export interface Movie {
  id: string;
  title: string;
  description: string;
  genre: string;
  language: string;
  duration: number;
  rating: number | null;
  posterUrl: string | null;
  releaseDate: string | null;
}

export interface Showtime {
  id: string;
  startTime: string;
  endTime: string;
  price: string;
  movie: Movie;
  screen: { id: string; name: string; theatre: { id: string; name: string; city: string; address: string } };
}

export interface ShowtimeSeat {
  id: string;
  seatNumber: string;
  seatType: string;
  status: "AVAILABLE" | "HELD" | "BOOKED";
  heldByMe: boolean;
}

export interface SeatMap {
  showtime: {
    id: string;
    startTime: string;
    endTime: string;
    price: string;
    movie: Movie;
    screen: { id: string; name: string };
    theatre: { id: string; name: string; city: string; address: string };
  };
  seats: ShowtimeSeat[];
}

interface Envelope<T> { success: boolean; data: T }

export async function listMovies(params: { q?: string; genre?: string; language?: string } = {}) {
  return (await apiClient.get<Envelope<Movie[]>>("/movies", { params })).data.data;
}

export async function getMovie(id: string) {
  return (await apiClient.get<Envelope<Movie>>("/movies/" + encodeURIComponent(id))).data.data;
}

export async function getShowtimes(params: { movieId?: string; theatreId?: string; date?: string } = {}) {
  return (await apiClient.get<Envelope<Showtime[]>>("/showtimes", { params })).data.data;
}

export async function getTheatres(city?: string) {
  return (await apiClient.get<Envelope<{ id: string; name: string; city: string; address: string }[]>>("/theatres", { params: city ? { city } : {} })).data.data;
}

export async function getSeatMap(showtimeId: string) {
  return (await apiClient.get<Envelope<SeatMap>>(`/showtimes/${encodeURIComponent(showtimeId)}/seats`)).data.data;
}
