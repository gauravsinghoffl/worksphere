import type { Request, Response, NextFunction } from "express";
import { pool } from "../config/database.js";

type OrganizationIdSource = "body" | "query" | "params";

export function requireOrganizationRole(
  allowedRoles: string[],
  source: OrganizationIdSource = "body"
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const data = req[source] as Record<string, unknown>;
    const organizationId = data?.organizationId;

    if (
      typeof organizationId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(organizationId)
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid organizationId is required",
      });
    }

    try {
      const result = await pool.query(
        `SELECT role
         FROM organization_memberships
         WHERE organization_id = $1 AND user_id = $2`,
        [organizationId, req.user.id]
      );

      if (result.rowCount === 0) {
        return res.status(403).json({
          success: false,
          message: "You are not a member of this organization",
        });
      }

      const role = result.rows[0].role as string;

      if (!allowedRoles.includes(role)) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission to perform this action",
        });
      }

      next();
    } catch (error) {
      console.error("Organization authorization failed:", error);

      return res.status(500).json({
        success: false,
        message: "Could not verify organization access",
      });
    }
  };
}