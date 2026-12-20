
import { Router } from "express";
import {
  createOrganization,
  getOrganizations,
} from "../controllers/organization.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", authenticate, createOrganization);
router.get("/", authenticate, getOrganizations);

export default router;
