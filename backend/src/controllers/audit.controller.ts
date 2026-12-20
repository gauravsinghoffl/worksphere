
import type { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database.js";

export async function getAuditLogs(req: Request, res: Response) {
  const validation = z.object({
    organizationId: z.string().uuid(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  }).safeParse(req.query);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid audit log query",
      errors: validation.error.issues,
    });
  }

  try {
    const result = await pool.query(
      `SELECT
        a.id,
        a.organization_id,
        a.user_id,
        u.email AS user_email,
        a.action,
        a.entity_type,
        a.entity_id,
        a.details,
        a.ip_address,
        a.created_at
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.user_id
       WHERE a.organization_id = $1
       ORDER BY a.created_at DESC
       LIMIT $2`,
      [
        validation.data.organizationId,
        validation.data.limit,
      ]
    );

    return res.status(200).json({
      success: true,
      count: result.rowCount,
      auditLogs: result.rows,
    });
  } catch (error) {
    console.error("Get audit logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch audit logs",
    });
  }
}
