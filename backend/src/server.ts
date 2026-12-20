
import aiRoutes from "./routes/ai.routes.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import { pool } from "./config/database.js";
import organizationRoutes from "./routes/organization.routes.js";
import projectRoutes from "./routes/project.routes.js";
import taskRoutes from "./routes/task.routes.js";
import commentRoutes from "./routes/comment.routes.js";
import teamRoutes from "./routes/team.routes.js";
import authRoutes from "./routes/auth.routes.js";
import milestoneRoutes from "./routes/milestone.routes.js";
import invitationRoutes from "./routes/invitation.routes.js";
import auditRoutes from "./routes/audit.routes.js";
import rateLimit from "express-rate-limit";

dotenv.config();

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// Apply rate limiting before API routes.
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  })
);

// Health check
app.get("/api/v1/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      success: true,
      message: "WorkSphere API and PostgreSQL are connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    res.status(503).json({
      success: false,
      message: "Database connection unavailable",
    });
  }
});

// API routes
app.use("/api/v1/projects", projectRoutes);
app.use("/api/v1/tasks", taskRoutes);
app.use("/api/v1/comments", commentRoutes);
app.use("/api/v1/teams", teamRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/milestones", milestoneRoutes);
app.use("/api/v1/invitations", invitationRoutes);
app.use("/api/v1/audit-logs", auditRoutes);
app.use("/api/v1/ai", aiRoutes);
app.use("/api/v1/organizations", organizationRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`WorkSphere API running on port ${PORT}`);
});
