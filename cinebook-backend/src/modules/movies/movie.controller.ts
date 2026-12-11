import type { Request, Response } from "express";
import { getMovie, listMovies, listNowShowing, listUpcoming } from "./movie.service.js";

const filters = (req: Request) => ({
  ...(typeof req.query.q === "string" && req.query.q.trim() ? { q: req.query.q.trim() } : {}),
  ...(typeof req.query.genre === "string" && req.query.genre.trim() ? { genre: req.query.genre.trim() } : {}),
  ...(typeof req.query.language === "string" && req.query.language.trim() ? { language: req.query.language.trim() } : {}),
});

export async function allMovies(req: Request, res: Response) {
  res.json({ success: true, data: await listMovies(filters(req)) });
}

export async function searchMovies(req: Request, res: Response) {
  res.json({ success: true, data: await listMovies(filters(req)) });
}

export async function nowShowing(req: Request, res: Response) {
  res.json({ success: true, data: await listNowShowing(filters(req)) });
}

export async function upcoming(req: Request, res: Response) {
  res.json({ success: true, data: await listUpcoming(filters(req)) });
}

export async function movieDetails(req: Request, res: Response) {
  res.json({ success: true, data: await getMovie(String(req.params.id)) });
}
