
import type { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database.js";
import { recordAuditLog } from "../services/audit.service.js";

const commentSchema = z.object({
  organizationId: z.string().uuid(),
  content: z.string().trim().min(1).max(5000),
});

// Create comment with audit logging
export async function createComment(req: Request, res: Response) {
  const taskId = z.string().uuid().safeParse(req.params.taskId);
  const validation = commentSchema.safeParse(req.body);

  if (!taskId.success || !validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid task ID or comment data",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const task = await client.query(
      `SELECT id FROM tasks
       WHERE id = $1 AND organization_id = $2`,
      [taskId.data, validation.data.organizationId]
    );

    if (task.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const commentResult = await client.query(
      `INSERT INTO task_comments (
        organization_id,
        task_id,
        author_label,
        content
      )
      VALUES ($1, $2, $3, $4)
      RETURNING *`,
      [
        validation.data.organizationId,
        taskId.data,
        req.user?.id ?? "system",
        validation.data.content,
      ]
    );

    const comment = commentResult.rows[0];

    await recordAuditLog(client, {
      organizationId: validation.data.organizationId,
      userId: req.user?.id,
      action: "comment.created",
      entityType: "comment",
      entityId: comment.id,
      details: {
        taskId: taskId.data,
        content: validation.data.content,
      },
      ipAddress: req.ip,
    });

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Comment created successfully",
      comment,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Create comment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create comment",
    });
  } finally {
    client.release();
  }
}

// Get task comments
export async function getComments(req: Request, res: Response) {
  const taskId = z.string().uuid().safeParse(req.params.taskId);

  const organizationId = z.string().uuid().safeParse(
    req.query.organizationId
  );

  if (!taskId.success || !organizationId.success) {
    return res.status(400).json({
      success: false,
      message: "Valid task ID and organization ID are required",
    });
  }

  try {
    const result = await pool.query(
      `SELECT *
       FROM task_comments
       WHERE task_id = $1 AND organization_id = $2
       ORDER BY created_at ASC`,
      [taskId.data, organizationId.data]
    );

    return res.status(200).json({
      success: true,
      comments: result.rows,
    });
  } catch (error) {
    console.error("Get comments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch comments",
    });
  }
}
