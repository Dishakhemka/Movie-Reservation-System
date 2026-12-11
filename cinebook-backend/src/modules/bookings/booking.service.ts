import { randomBytes, randomUUID } from "node:crypto";
import prisma from "../../config/database.js";
import { HttpError } from "../../utils/http-error.js";

const HOLD_MINUTES = 5;
const bookingInclude = {
  showtime: { include: { movie: true, screen: { include: { theatre: true } } } },
  seats: { include: { showtimeSeat: { include: { seat: true } } }, orderBy: { showtimeSeat: { seat: { seatNumber: "asc" } } } },
  payment: true,
} as const;

function assertUniqueSeats(seatIds: string[]) {
  if (new Set(seatIds).size !== seatIds.length) throw new HttpError(400, "Seat IDs must not contain duplicates");
}

export async function holdSeats(userId: string, showtimeId: string, seatIds: string[]) {
  assertUniqueSeats(seatIds);
  return prisma.$transaction(async (tx) => {
    const showtime = await tx.showtime.findUnique({ where: { id: showtimeId } });
    if (!showtime) throw new HttpError(404, "Showtime not found");
    if (showtime.startTime <= new Date()) throw new HttpError(409, "This showtime has already started");

    const screenSeats = await tx.seat.findMany({ where: { id: { in: seatIds }, screenId: showtime.screenId }, select: { id: true } });
    if (screenSeats.length !== seatIds.length) throw new HttpError(400, "One or more seats do not belong to this show's screen");
    await tx.showtimeSeat.createMany({ data: seatIds.map((seatId) => ({ showtimeId, seatId })), skipDuplicates: true });

    const now = new Date();
    const expiresAt = new Date(now.getTime() + HOLD_MINUTES * 60_000);
    const result = await tx.showtimeSeat.updateMany({
      where: {
        showtimeId,
        seatId: { in: seatIds },
        OR: [
          { status: "AVAILABLE" },
          { status: "HELD", holdExpiresAt: { lte: now } },
          { status: "HELD", heldById: userId },
        ],
      },
      data: { status: "HELD", heldById: userId, holdExpiresAt: expiresAt },
    });
    if (result.count !== seatIds.length) throw new HttpError(409, "One or more selected seats are no longer available");
    return { showtimeId, seatIds, expiresAt, holdMinutes: HOLD_MINUTES };
  });
}

export async function confirmBooking(userId: string, showtimeId: string, seatIds: string[]) {
  assertUniqueSeats(seatIds);
  return prisma.$transaction(async (tx) => {
    const showtime = await tx.showtime.findUnique({ where: { id: showtimeId } });
    if (!showtime) throw new HttpError(404, "Showtime not found");
    if (showtime.startTime <= new Date()) throw new HttpError(409, "This showtime has already started");
    const now = new Date();
    const held = await tx.showtimeSeat.findMany({
      where: { showtimeId, seatId: { in: seatIds }, status: "HELD", heldById: userId, holdExpiresAt: { gt: now } },
      include: { seat: true },
    });
    if (held.length !== seatIds.length) throw new HttpError(409, "Your seat hold expired or is incomplete; select the seats again");

    const updated = await tx.showtimeSeat.updateMany({
      where: { id: { in: held.map((seat) => seat.id) }, status: "HELD", heldById: userId, holdExpiresAt: { gt: now } },
      data: { status: "BOOKED", heldById: null, holdExpiresAt: null },
    });
    if (updated.count !== held.length) throw new HttpError(409, "A seat could not be confirmed; please try again");

    const totalAmount = showtime.price.mul(held.length).toFixed(2);
    const booking = await tx.booking.create({
      data: {
        bookingCode: `CB-${randomBytes(4).toString("hex").toUpperCase()}`,
        userId,
        showtimeId,
        totalAmount,
        seats: { create: held.map((seat) => ({ showtimeSeatId: seat.id, price: showtime.price })) },
        payment: { create: { amount: totalAmount, status: "PAID", provider: "SIMULATED", transactionId: `SIM-${randomUUID()}` } },
      },
      include: bookingInclude,
    });
    return { ...booking, qrPayload: `cinebook://ticket/${booking.bookingCode}` };
  });
}

export async function listUserBookings(userId: string, type: "all" | "upcoming" | "history" = "all") {
  const now = new Date();
  const where = {
    userId,
    ...(type === "upcoming" ? { status: "CONFIRMED" as const, showtime: { startTime: { gte: now } } } : {}),
    ...(type === "history" ? { OR: [{ status: "CANCELLED" as const }, { showtime: { startTime: { lt: now } } }] } : {}),
  };
  return prisma.booking.findMany({ where, include: bookingInclude, orderBy: { createdAt: "desc" } });
}

export async function getUserBooking(userId: string, id: string) {
  const booking = await prisma.booking.findFirst({ where: { id, userId }, include: bookingInclude });
  if (!booking) throw new HttpError(404, "Booking not found");
  return { ...booking, qrPayload: `cinebook://ticket/${booking.bookingCode}` };
}

export async function cancelUserBooking(userId: string, id: string) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findFirst({ where: { id, userId }, include: { showtime: true, seats: true, payment: true } });
    if (!booking) throw new HttpError(404, "Booking not found");
    if (booking.status !== "CONFIRMED") throw new HttpError(409, "This booking is already cancelled");
    if (booking.showtime.startTime <= new Date()) throw new HttpError(409, "A show that has started can no longer be cancelled");

    const cancelled = await tx.booking.updateMany({ where: { id, userId, status: "CONFIRMED" }, data: { status: "CANCELLED" } });
    if (cancelled.count !== 1) throw new HttpError(409, "This booking could not be cancelled");
    await tx.showtimeSeat.updateMany({
      where: { id: { in: booking.seats.map((seat) => seat.showtimeSeatId) }, status: "BOOKED" },
      data: { status: "AVAILABLE", heldById: null, holdExpiresAt: null },
    });
    if (booking.payment) await tx.payment.update({ where: { bookingId: id }, data: { status: "REFUNDED" } });
    return { id, bookingCode: booking.bookingCode, status: "CANCELLED", paymentStatus: booking.payment ? "REFUNDED" : null };
  });
}
