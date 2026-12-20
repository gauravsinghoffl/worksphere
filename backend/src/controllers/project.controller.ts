
import type { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database.js";
import { recordAuditLog } from "../services/audit.service.js";

const projectSchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().trim().min(2).max(150),
  description: z.string().max(5000).optional(),
  status: z.enum([
    "planned",
    "active",
    "on_hold",
    "completed",
    "cancelled",
  ]).optional(),
  startDate: z.iso.date().optional(),
  endDate: z.iso.date().optional(),
}).refine(
  (data) =>
    !data.startDate ||
    !data.endDate ||
    data.endDate >= data.startDate,
  {
    message: "End date cannot be earlier than start date",
    path: ["endDate"],
  }
);

// Create project with audit logging
export async function createProject(req: Request, res: Response) {
  const validation = projectSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.issues,
    });
  }

  const data = validation.data;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO projects (
        organization_id,
        name,
        description,
        status,
        start_date,
        end_date
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *`,
      [
        data.organizationId,
        data.name,
        data.description ?? null,
        data.status ?? "planned",
        data.startDate ?? null,
        data.endDate ?? null,
      ]
    );

    const project = result.rows[0];

    await recordAuditLog(client, {
      organizationId: data.organizationId,
      userId: req.user?.id,
      action: "project.created",
      entityType: "project",
      entityId: project.id,
      details: {
        name: project.name,
        status: project.status,
      },
      ipAddress: req.ip,
    });

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      project,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Create project error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create project",
    });
  } finally {
    client.release();
  }
}

// Get organization projects
export async function getProjects(req: Request, res: Response) {
  const organizationId = z.string().uuid().safeParse(
    req.query.organizationId
  );

  if (!organizationId.success) {
    return res.status(400).json({
      success: false,
      message: "Valid organizationId is required",
    });
  }

  try {
    const result = await pool.query(
      `SELECT *
       FROM projects
       WHERE organization_id = $1
       ORDER BY created_at DESC`,
      [organizationId.data]
    );

    return res.status(200).json({
      success: true,
      projects: result.rows,
    });
  } catch (error) {
    console.error("Get projects error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch projects",
    });
  }
}
