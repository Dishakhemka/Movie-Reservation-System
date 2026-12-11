import express from "express";
import cors from "cors";
import authRoutes from "./modules/auth/auth.routes.js";
import movieRoutes from "./modules/movies/movie.routes.js";
import theatreRoutes from "./modules/theatres/theatre.routes.js";
import showtimeRoutes from "./modules/showtimes/showtime.routes.js";
import bookingRoutes from "./modules/bookings/booking.routes.js";
import errorMiddleware from "./middleware/error.middleware.js";
import prisma from "./config/database.js";

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") ?? true }));
app.use(express.json());

app.get("/health", async (_req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.json({ success: true, message: "CineBook API and PostgreSQL are healthy" });
    } catch {
        res.status(503).json({ success: false, message: "Database connection is unavailable" });
    }
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/movies", movieRoutes);
app.use("/api/v1/theatres", theatreRoutes);
app.use("/api/v1/showtimes", showtimeRoutes);
app.use("/api/v1/bookings", bookingRoutes);

app.use(errorMiddleware);

export default app;
