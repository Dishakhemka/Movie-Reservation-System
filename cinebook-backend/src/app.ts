import express from "express";
import cors from "cors";
import authRoutes from "./modules/auth/auth.routes.js";

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") ?? true }));
app.use(express.json());

app.get("/health", (_req, res) => {
    res.json({
        success: true,
        message: "CineBook API is running"
    });
});

app.use("/api/v1/auth", authRoutes);

export default app;
