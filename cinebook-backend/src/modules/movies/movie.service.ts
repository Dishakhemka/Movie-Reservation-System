import prisma from "../../config/database.js";
import { HttpError } from "../../utils/http-error.js";

type MovieFilters = { q?: string; genre?: string; language?: string };

export async function listMovies(filters: MovieFilters = {}) {
  return prisma.movie.findMany({
    where: {
      isActive: true,
      ...(filters.q ? { title: { contains: filters.q, mode: "insensitive" } } : {}),
      ...(filters.genre ? { genre: { contains: filters.genre, mode: "insensitive" } } : {}),
      ...(filters.language ? { language: { contains: filters.language, mode: "insensitive" } } : {}),
    },
    orderBy: [{ releaseDate: "desc" }, { title: "asc" }],
  });
}

export async function listNowShowing(filters: MovieFilters = {}) {
  return prisma.movie.findMany({
    where: {
      isActive: true,
      OR: [{ releaseDate: null }, { releaseDate: { lte: new Date() } }],
      ...(filters.q ? { title: { contains: filters.q, mode: "insensitive" } } : {}),
      ...(filters.genre ? { genre: { contains: filters.genre, mode: "insensitive" } } : {}),
      ...(filters.language ? { language: { contains: filters.language, mode: "insensitive" } } : {}),
    },
    orderBy: [{ releaseDate: "desc" }, { title: "asc" }],
  });
}

export async function listUpcoming(filters: MovieFilters = {}) {
  return prisma.movie.findMany({
    where: {
      isActive: true,
      releaseDate: { gt: new Date() },
      ...(filters.q ? { title: { contains: filters.q, mode: "insensitive" } } : {}),
      ...(filters.genre ? { genre: { contains: filters.genre, mode: "insensitive" } } : {}),
      ...(filters.language ? { language: { contains: filters.language, mode: "insensitive" } } : {}),
    },
    orderBy: { releaseDate: "asc" },
  });
}

export async function getMovie(id: string) {
  const movie = await prisma.movie.findFirst({
    where: { id, isActive: true },
    include: {
      showtimes: {
        where: { startTime: { gte: new Date() } },
        orderBy: { startTime: "asc" },
        include: { screen: { include: { theatre: true } } },
      },
    },
  });
  if (!movie) throw new HttpError(404, "Movie not found");
  return movie;
}
