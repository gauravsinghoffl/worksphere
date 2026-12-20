
import { Router } from "express";
import {
  createTeam,
  getTeams,
} from "../controllers/team.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { requireOrganizationRole } from "../middleware/organization.middleware.js";

const router = Router();

// Owners and managers can create teams
router.post(
  "/",
  authenticate,
  requireOrganizationRole(["owner", "manager"], "body"),
  createTeam
);

// All organization members can view teams
router.get(
  "/",
  authenticate,
  requireOrganizationRole(
    ["owner", "manager", "member", "auditor"],
    "query"
  ),
  getTeams
);

export default router;
