import apiClient from "./apiClient";
import type { ShowtimeSeat } from "./catalogService";

export interface Booking {
  id: string;
  bookingCode: string;
  totalAmount: string;
  status: "CONFIRMED" | "CANCELLED";
  createdAt: string;
  showtime: {
    startTime: string;
    movie: { title: string };
    screen: { name: string; theatre: { name: string; city: string } };
  };
  seats: { showtimeSeat: { seat: { seatNumber: string } } }[];
  payment: { status: string; provider: string } | null;
  qrPayload?: string;
}

interface Envelope<T> { success: boolean; data: T; message?: string }

export async function holdSeats(showtimeId: string, seatIds: string[]) {
  return (await apiClient.post<Envelope<{ expiresAt: string }>>("/bookings/hold", { showtimeId, seatIds })).data;
}

export async function confirmBooking(showtimeId: string, seatIds: string[]) {
  return (await apiClient.post<Envelope<Booking>>("/bookings/confirm", { showtimeId, seatIds })).data.data;
}

export async function listBookings(type: "all" | "upcoming" | "history" = "all") {
  return (await apiClient.get<Envelope<Booking[]>>("/bookings", { params: { type } })).data.data;
}

export async function getBooking(id: string) {
  return (await apiClient.get<Envelope<Booking>>(`/bookings/${encodeURIComponent(id)}`)).data.data;
}

export async function cancelBooking(id: string) {
  return (await apiClient.patch<Envelope<{ id: string; status: string }>>(`/bookings/${encodeURIComponent(id)}/cancel`)).data.data;
}

export function selectedSeatNames(seats: ShowtimeSeat[], selectedIds: string[]) {
  const selected = new Set(selectedIds);
  return seats.filter((seat) => selected.has(seat.id)).map((seat) => seat.seatNumber);
}
