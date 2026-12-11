import type { Request, Response } from "express";
import { getTheatre, listTheatreScreens, listTheatres } from "./theatre.service.js";

export async function theatres(req: Request, res: Response) {
  const city = typeof req.query.city === "string" ? req.query.city.trim() : undefined;
  res.json({ success: true, data: await listTheatres(city) });
}

export async function theatreDetails(req: Request, res: Response) {
  res.json({ success: true, data: await getTheatre(String(req.params.id)) });
}

export async function theatreScreens(req: Request, res: Response) {
  res.json({ success: true, data: await listTheatreScreens(String(req.params.id)) });
}
