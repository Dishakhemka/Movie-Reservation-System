import { z } from "zod";

export const seatsSchema = z.object({
  showtimeId: z.string().uuid("A valid showtime ID is required"),
  seatIds: z.array(z.string().uuid("Each seat ID must be valid")).min(1).max(8),
}).refine(({ seatIds }) => new Set(seatIds).size === seatIds.length, {
  message: "Seat IDs must not contain duplicates",
  path: ["seatIds"],
});
