import prisma from "../../config/database.js";
import { HttpError } from "../../utils/http-error.js";

export async function listTheatres(city?: string) {
  return prisma.theatre.findMany({
    ...(city ? { where: { city: { contains: city, mode: "insensitive" as const } } } : {}),
    include: { _count: { select: { screens: true } } },
    orderBy: [{ city: "asc" }, { name: "asc" }],
  });
}

export async function getTheatre(id: string) {
  const theatre = await prisma.theatre.findUnique({
    where: { id },
    include: {
      screens: {
        orderBy: { name: "asc" },
        include: { _count: { select: { seats: true, showtimes: true } } },
      },
    },
  });
  if (!theatre) throw new HttpError(404, "Theatre not found");
  return theatre;
}

export async function listTheatreScreens(theatreId: string) {
  const theatre = await prisma.theatre.findUnique({ where: { id: theatreId }, select: { id: true } });
  if (!theatre) throw new HttpError(404, "Theatre not found");
  return prisma.screen.findMany({
    where: { theatreId },
    orderBy: { name: "asc" },
    include: { _count: { select: { seats: true } } },
  });
}
