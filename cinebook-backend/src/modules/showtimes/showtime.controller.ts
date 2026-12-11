import type { Request, Response } from "express";
import { getSeatMap, getShowtime, listShowtimes } from "./showtime.service.js";

const filters = (req: Request) => ({
  ...(typeof req.query.movieId === "string" ? { movieId: req.query.movieId } : {}),
  ...(typeof req.query.theatreId === "string" ? { theatreId: req.query.theatreId } : {}),
  ...(typeof req.query.date === "string" ? { date: req.query.date } : {}),
});

export async function showtimes(req: Request, res: Response) {
  res.json({ success: true, data: await listShowtimes(filters(req)) });
}

export async function showtimeDetails(req: Request, res: Response) {
  res.json({ success: true, data: await getShowtime(String(req.params.id)) });
}

export async function showtimeSeats(req: Request, res: Response) {
  res.json({ success: true, data: await getSeatMap(String(req.params.id), req.authUser!.id) });
}
