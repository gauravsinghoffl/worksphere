
import { Router } from "express";
import {
  createInvitation,
  getInvitations,
  acceptInvitation,
} from "../controllers/invitation.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { requireOrganizationRole } from "../middleware/organization.middleware.js";

const router = Router();

router.post(
  "/",
  authenticate,
  requireOrganizationRole(["owner", "manager"], "body"),
  createInvitation
);

router.get(
  "/",
  authenticate,
  requireOrganizationRole(["owner", "manager"], "query"),
  getInvitations
);

// An authenticated invited user can accept an invitation
router.post("/accept", authenticate, acceptInvitation);

export default router;
