
import { Router } from "express";
import {
  createComment,
  getComments,
} from "../controllers/comment.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { requireOrganizationRole } from "../middleware/organization.middleware.js";

const router = Router();

// Owners, managers and members can add comments
router.post(
  "/:taskId",
  authenticate,
  requireOrganizationRole(["owner", "manager", "member"], "body"),
  createComment
);

// All organization members can view comments
router.get(
  "/:taskId",
  authenticate,
  requireOrganizationRole(
    ["owner", "manager", "member", "auditor"],
    "query"
  ),
  getComments
);

export default router;
