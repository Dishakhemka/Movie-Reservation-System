import type { Request, Response } from "express";
import { cancelUserBooking, confirmBooking, getUserBooking, holdSeats, listUserBookings } from "./booking.service.js";
import { seatsSchema } from "./booking.validation.js";
import { HttpError } from "../../utils/http-error.js";

function parseSeats(req: Request) {
  const parsed = seatsSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid seat selection");
  return parsed.data;
}

export async function hold(req: Request, res: Response) {
  const { showtimeId, seatIds } = parseSeats(req);
  const data = await holdSeats(req.authUser!.id, showtimeId, seatIds);
  res.status(201).json({ success: true, message: "Seats held for five minutes", data });
}

export async function confirm(req: Request, res: Response) {
  const { showtimeId, seatIds } = parseSeats(req);
  const data = await confirmBooking(req.authUser!.id, showtimeId, seatIds);
  res.status(201).json({ success: true, message: "Booking confirmed; payment was simulated", data });
}

export async function bookings(req: Request, res: Response) {
  const type = typeof req.query.type === "string" ? req.query.type : "all";
  if (type !== "all" && type !== "upcoming" && type !== "history") throw new HttpError(400, "type must be all, upcoming, or history");
  res.json({ success: true, data: await listUserBookings(req.authUser!.id, type) });
}

export async function bookingDetails(req: Request, res: Response) {
  res.json({ success: true, data: await getUserBooking(req.authUser!.id, String(req.params.id)) });
}

export async function cancel(req: Request, res: Response) {
  res.json({ success: true, message: "Booking cancelled", data: await cancelUserBooking(req.authUser!.id, String(req.params.id)) });
}
