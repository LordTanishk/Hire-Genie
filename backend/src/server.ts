import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";

// Route imports
import authRouter from "./routes/auth";
import analysisRouter from "./routes/analysis";
import toolsRouter from "./routes/tools";
import recruiterRouter from "./routes/recruiter";
import publicRouter from "./routes/public";

// ── Global Crash Guards ───────────────────────────────────────────────────────
process.on("uncaughtException", (err) => {
  console.error("[FATAL] Uncaught Exception:", err.message);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("[ERROR] Unhandled Rejection:", reason);
  // Do NOT exit — log and recover
});

// ── Required settings ────────────────────────────────────────────────────────
const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;
if (!MONGO_URI || !process.env.JWT_SECRET) {
  console.error("[FATAL] Set MONGO_URI and JWT_SECRET before starting the server.");
  process.exit(1);
}

// ── App Setup ────────────────────────────────────────────────────────────────
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, ""),
  credentials: true,
}));
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));

// ── Routes ────────────────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", version: "2.0.0", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRouter);
app.use("/api/analysis", analysisRouter);
app.use("/api/tools", toolsRouter);
app.use("/api/recruiter", recruiterRouter);
app.use("/api/public", publicRouter);

// ── 404 Catch-all ────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// ── MongoDB + Server Start ────────────────────────────────────────────────────
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });

export default app;
