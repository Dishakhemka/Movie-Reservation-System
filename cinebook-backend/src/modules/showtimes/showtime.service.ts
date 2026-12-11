import type { Prisma } from "@prisma/client";
import prisma from "../../config/database.js";
import { HttpError } from "../../utils/http-error.js";

type ShowtimeFilters = { movieId?: string; theatreId?: string; date?: string };

function dateRange(date?: string) {
  if (!date) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, "date must use YYYY-MM-DD format");
  const start = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime()) || start.toISOString().slice(0, 10) !== date) throw new HttpError(400, "Invalid date");
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { gte: start, lt: end };
}

export async function listShowtimes(filters: ShowtimeFilters = {}) {
  return prisma.showtime.findMany({
    where: {
      startTime: { gte: new Date(), ...(dateRange(filters.date) ?? {}) },
      ...(filters.movieId ? { movieId: filters.movieId } : {}),
      ...(filters.theatreId ? { screen: { theatreId: filters.theatreId } } : {}),
      movie: { isActive: true },
    },
    orderBy: { startTime: "asc" },
    include: {
      movie: true,
      screen: { include: { theatre: true, _count: { select: { seats: true } } } },
    },
  });
}

export async function getShowtime(id: string) {
  const showtime = await prisma.showtime.findUnique({
    where: { id },
    include: { movie: true, screen: { include: { theatre: true } } },
  });
  if (!showtime) throw new HttpError(404, "Showtime not found");
  return showtime;
}

async function initializeSeatInventory(tx: Prisma.TransactionClient, showtimeId: string) {
  const showtime = await tx.showtime.findUnique({
    where: { id: showtimeId },
    include: { movie: true, screen: { include: { theatre: true, seats: { orderBy: { seatNumber: "asc" } } } } },
  });
  if (!showtime) throw new HttpError(404, "Showtime not found");
  await tx.showtimeSeat.createMany({
    data: showtime.screen.seats.map((seat) => ({ showtimeId, seatId: seat.id })),
    skipDuplicates: true,
  });
  await tx.showtimeSeat.updateMany({
    where: { showtimeId, status: "HELD", holdExpiresAt: { lte: new Date() } },
    data: { status: "AVAILABLE", heldById: null, holdExpiresAt: null },
  });
  return showtime;
}

export async function getSeatMap(showtimeId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const showtime = await initializeSeatInventory(tx, showtimeId);
    const inventory = await tx.showtimeSeat.findMany({
      where: { showtimeId },
      include: { seat: true },
      orderBy: { seat: { seatNumber: "asc" } },
    });
    return {
      showtime: {
        id: showtime.id,
        startTime: showtime.startTime,
        endTime: showtime.endTime,
        price: showtime.price,
        movie: showtime.movie,
        screen: { id: showtime.screen.id, name: showtime.screen.name },
        theatre: showtime.screen.theatre,
      },
      seats: inventory.map(({ status, holdExpiresAt, heldById, seat }) => ({
        id: seat.id,
        seatNumber: seat.seatNumber,
        seatType: seat.seatType,
        status,
        heldByMe: status === "HELD" && heldById === userId,
        holdExpiresAt: status === "HELD" ? holdExpiresAt : null,
      })),
    };
  });
}
