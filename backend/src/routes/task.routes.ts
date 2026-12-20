import { Router } from "express";
import {
  createTask,
  getTasks,
  updateTaskStatus,
  getTaskActivity,
} from "../controllers/task.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { requireOrganizationRole } from "../middleware/organization.middleware.js";

const router = Router();

// Create task: owners and managers
router.post(
  "/",
  authenticate,
  requireOrganizationRole(["owner", "manager"], "body"),
  createTask
);

// View tasks: all organization members
router.get(
  "/",
  authenticate,
  requireOrganizationRole(
    ["owner", "manager", "member", "auditor"],
    "query"
  ),
  getTasks
);

// Status updates: owners, managers and members
router.patch(
  "/:id/status",
  authenticate,
  requireOrganizationRole(["owner", "manager", "member"], "body"),
  updateTaskStatus
);

// Activity history: all organization members
router.get(
  "/:id/activity",
  authenticate,
  requireOrganizationRole(
    ["owner", "manager", "member", "auditor"],
    "query"
  ),
  getTaskActivity
);

export default router;