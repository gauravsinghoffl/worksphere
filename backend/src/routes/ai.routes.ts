
import { Router } from "express";
import { askAI } from "../controllers/ai.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireOrganizationRole } from "../middleware/organization.middleware.js";

const router = Router();

router.post(
  "/ask",
  authenticate,
  requireOrganizationRole(
    ["owner", "admin", "manager", "member", "auditor"],
    "body"
  ),
  askAI
);

export default router;
