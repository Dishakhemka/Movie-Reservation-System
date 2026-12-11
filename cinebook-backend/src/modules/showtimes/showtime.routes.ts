import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { showtimeDetails, showtimeSeats, showtimes } from "./showtime.controller.js";

const router = Router();

router.get("/", showtimes);
router.get("/:id/seats", requireAuth, showtimeSeats);
router.get("/:id", showtimeDetails);

export default router;
