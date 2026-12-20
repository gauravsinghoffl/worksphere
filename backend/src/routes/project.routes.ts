import { Router } from "express";
import {
  createProject,
  getProjects,
} from "../controllers/project.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireOrganizationRole } from "../middleware/organization.middleware.js";

const router = Router();

// Only owners and managers can create projects.
router.post(
  "/",
  authenticate,
  requireOrganizationRole(["owner", "manager"], "body"),
  createProject
);

// All organization members can view projects.
router.get(
  "/",
  authenticate,
  requireOrganizationRole(
    ["owner", "manager", "member", "auditor"],
    "query"
  ),
  getProjects
);

export default router;