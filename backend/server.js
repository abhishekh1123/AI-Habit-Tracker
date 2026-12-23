import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import authRoutes from './routes/auth.js'
import habitRoutes from "./routes/habits.js";
import logRoutes from "./routes/logs.js";
import aiRoutes from "./routes/ai.js";

import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

const normalizeOrigin = (url) => (url || "").trim().replace(/\/+$/, "");

const allowedOrigins = [
    ...(process.env.CLIENT_URL || "")
        .split(",")
        .map(normalizeOrigin)
        .filter(Boolean),
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : null,
].filter(Boolean);

const corsOptionsDelegate = (req, cb) => {
    const origin = normalizeOrigin(req.get("Origin"));
    const candidateHosts = [req.get("x-forwarded-host"), req.get("host")]
        .filter(Boolean)
        .flatMap((h) => h.split(","))
        .map((h) => h.trim().toLowerCase())
        .filter(Boolean);

    let isAllowed = false;

    if (!origin) {
        // Allow requests with no origin (curl, server-to-server)
        isAllowed = true;
    } else if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        // Allow any localhost / 127.0.0.1 origin in development
        isAllowed = true;
    } else if (allowedOrigins.includes(origin)) {
        // Allow explicitly listed CLIENT_URL and Vercel deployment URLs
        isAllowed = true;
    } else if (candidateHosts.length > 0) {
        // Allow same-origin requests across any Vercel alias, preview, or custom domain
        try {
            const originHost = new URL(origin).host.toLowerCase();
            if (candidateHosts.includes(originHost)) {
                isAllowed = true;
            }
        } catch {
            // Invalid Origin header
        }
    }

    if (isAllowed) {
        return cb(null, {
            origin: true,
            credentials: true,
            methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            allowedHeaders: ["Content-Type", "Authorization"],
        });
    }

    const err = new Error(`Origin ${origin} not allowed by CORS`);
    err.statusCode = 403;
    return cb(err);
};

app.use(cors(corsOptionsDelegate));
app.options("*", cors(corsOptionsDelegate));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) =>
    res.json({ status: "ok", time: new Date().toISOString() }),
);

// Ensure MongoDB is connected before handling API routes (needed for serverless cold starts)
app.use("/api", async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (err) {
        next(err);
    }
});

app.use("/api/auth", authRoutes);
app.use("/api/habits", habitRoutes);
app.use("/api/logs", logRoutes);
app.use("/api/ai", aiRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 8000;

if (!process.env.VERCEL) {
    connectDB()
        .then(() => {
            app.listen(PORT, () =>
                console.log(`Server running on http://localhost:${PORT}`),
            );
        })
        .catch((err) => {
            console.error("MongoDB connection error:", err.message);
            process.exit(1);
        });
}

export default app;