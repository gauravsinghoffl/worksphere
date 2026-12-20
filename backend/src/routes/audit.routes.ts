
import { Router } from "express";
import { getAuditLogs } from "../controllers/audit.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireOrganizationRole } from "../middleware/organization.middleware.js";

const router = Router();

router.get(
  "/",
  authenticate,
  requireOrganizationRole(
    ["owner", "manager", "auditor"],
    "query"
  ),
  getAuditLogs
);

export default router;
