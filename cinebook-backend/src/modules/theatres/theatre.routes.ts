import { Router } from "express";
import { theatreDetails, theatreScreens, theatres } from "./theatre.controller.js";

const router = Router();

router.get("/", theatres);
router.get("/:id/screens", theatreScreens);
router.get("/:id", theatreDetails);

export default router;
