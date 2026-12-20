
import { Router } from "express";
import {
  createMilestone,
  getMilestones,
  updateMilestoneStatus,
} from "../controllers/milestone.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { requireOrganizationRole } from "../middleware/organization.middleware.js";

const router = Router();

router.post(
  "/",
  authenticate,
  requireOrganizationRole(["owner", "manager"], "body"),
  createMilestone
);

router.get(
  "/",
  authenticate,
  requireOrganizationRole(
    ["owner", "manager", "member", "auditor"],
    "query"
  ),
  getMilestones
);

router.patch(
  "/:id/status",
  authenticate,
  requireOrganizationRole(["owner", "manager", "member"], "body"),
  updateMilestoneStatus
);

export default router;
