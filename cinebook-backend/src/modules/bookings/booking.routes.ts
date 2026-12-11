import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { bookingDetails, bookings, cancel, confirm, hold } from "./booking.controller.js";

const router = Router();

router.use(requireAuth);
router.post("/hold", hold);
router.post("/confirm", confirm);
router.get("/", bookings);
router.patch("/:id/cancel", cancel);
router.get("/:id", bookingDetails);

export default router;
