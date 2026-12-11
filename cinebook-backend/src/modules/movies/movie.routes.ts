import { Router } from "express";
import { allMovies, movieDetails, nowShowing, searchMovies, upcoming } from "./movie.controller.js";

const router = Router();

router.get("/", allMovies);
router.get("/search", searchMovies);
router.get("/now-showing", nowShowing);
router.get("/upcoming", upcoming);
router.get("/:id", movieDetails);

export default router;
