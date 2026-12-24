import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import { createServer } from "http";
import { initSocket } from "./socket/index.js";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import teamRoutes from "./routes/teamRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import meetingRoutes from "./routes/meetingRoutes.js";
import commentRoutes from "./routes/commentRoutes.js";
import contentRoutes from "./routes/contentRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import pushRoutes from "./routes/pushRoutes.js";
import { checkOverdueTasks, sendDailySummary } from "./utils/overdueChecker.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const app = express();
const httpServer = createServer(app);

initSocket(httpServer);

const allowedOrigins = [
  process.env.FRONTEND_URL,
  "http://localhost:5173"
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) callback(null, true);
    else callback(new Error("Not allowed by CORS"));
  },
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());
app.use("/uploads", express.static(path.resolve(__dirname, "../uploads")));

app.get("/", (req, res) => res.json({ success: true, message: "UrbanLock API" }));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/meetings", meetingRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/content", contentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/push", pushRoutes);

app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ success: false, message: err.message || "Server error." });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    httpServer.listen(PORT, () => console.log(`UrbanLock server running on port ${PORT}`));
    // check overdue tasks every hour
    checkOverdueTasks();
    setInterval(checkOverdueTasks, 60 * 60 * 1000);

    // daily summary at 8 AM
    const scheduleDaily = () => {
      const now = new Date();
      const next8AM = new Date(now);
      next8AM.setHours(10, 0, 0, 0);
      if (next8AM <= now) next8AM.setDate(next8AM.getDate() + 1);
      const msUntil8AM = next8AM - now;
      setTimeout(() => {
        sendDailySummary();
        setInterval(sendDailySummary, 24 * 60 * 60 * 1000);
      }, msUntil8AM);
    };
    scheduleDaily();
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
