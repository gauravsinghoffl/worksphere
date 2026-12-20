
import type { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database.js";

const createMilestoneSchema = z.object({
  organizationId: z.string().uuid(),
  projectId: z.string().uuid(),
  title: z.string().trim().min(2).max(200),
  description: z.string().max(5000).optional(),
  status: z.enum(["pending", "in_progress", "completed"]).optional(),
  dueDate: z.iso.date().optional(),
});

const updateMilestoneSchema = z.object({
  organizationId: z.string().uuid(),
  status: z.enum(["pending", "in_progress", "completed"]),
});

// Create milestone
export async function createMilestone(req: Request, res: Response) {
  const validation = createMilestoneSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.issues,
    });
  }

  const data = validation.data;

  try {
    const project = await pool.query(
      `SELECT id FROM projects
       WHERE id = $1 AND organization_id = $2`,
      [data.projectId, data.organizationId]
    );

    if (project.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Project not found in this organization",
      });
    }

    const result = await pool.query(
      `INSERT INTO milestones (
        project_id,
        organization_id,
        title,
        description,
        status,
        due_date
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *`,
      [
        data.projectId,
        data.organizationId,
        data.title,
        data.description ?? null,
        data.status ?? "pending",
        data.dueDate ?? null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Milestone created successfully",
      milestone: result.rows[0],
    });
  } catch (error) {
    console.error("Create milestone error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create milestone",
    });
  }
}

// Get milestones for a project
export async function getMilestones(req: Request, res: Response) {
  const projectId = z.string().uuid().safeParse(req.query.projectId);
  const organizationId = z.string().uuid().safeParse(req.query.organizationId);

  if (!projectId.success || !organizationId.success) {
    return res.status(400).json({
      success: false,
      message: "Valid projectId and organizationId are required",
    });
  }

  try {
    const result = await pool.query(
      `SELECT *
       FROM milestones
       WHERE project_id = $1 AND organization_id = $2
       ORDER BY due_date ASC NULLS LAST, created_at DESC`,
      [projectId.data, organizationId.data]
    );

    return res.status(200).json({
      success: true,
      milestones: result.rows,
    });
  } catch (error) {
    console.error("Get milestones error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch milestones",
    });
  }
}

// Update milestone status
export async function updateMilestoneStatus(req: Request, res: Response) {
  const milestoneId = z.string().uuid().safeParse(req.params.id);
  const validation = updateMilestoneSchema.safeParse(req.body);

  if (!milestoneId.success || !validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid milestone ID or request data",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE milestones
       SET status = $1, updated_at = NOW()
       WHERE id = $2 AND organization_id = $3
       RETURNING *`,
      [
        validation.data.status,
        milestoneId.data,
        validation.data.organizationId,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Milestone not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Milestone status updated",
      milestone: result.rows[0],
    });
  } catch (error) {
    console.error("Update milestone error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update milestone",
    });
  }
}
