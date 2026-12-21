
import { enqueueNotification } from "../jobs/queue.js";
import type { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database.js";
import { recordAuditLog } from "../services/audit.service.js";
import { broadcastOrganizationUpdate } from "../routes/realtime.routes.js";

const taskSchema = z.object({
  organizationId: z.string().uuid(),
  projectId: z.string().uuid(),
  parentTaskId: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(200),
  description: z.string().max(5000).optional(),
  status: z.enum([
    "todo",
    "in_progress",
    "review",
    "completed",
    "blocked",
  ]).optional(),
  priority: z.enum([
    "low",
    "medium",
    "high",
    "urgent",
  ]).optional(),
  dueDate: z.iso.date().optional(),
});

export async function createTask(req: Request, res: Response) {
  const validation = taskSchema.safeParse(req.body);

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

    const project = await client.query(
      `SELECT id FROM projects
       WHERE id = $1 AND organization_id = $2`,
      [data.projectId, data.organizationId]
    );

    if (project.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Project not found in this organization",
      });
    }

    if (data.parentTaskId) {
      const parent = await client.query(
        `SELECT id FROM tasks
         WHERE id = $1
           AND project_id = $2
           AND organization_id = $3`,
        [data.parentTaskId, data.projectId, data.organizationId]
      );

      if (parent.rowCount === 0) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          success: false,
          message:
            "Parent task must belong to the same project and organization",
        });
      }
    }

    const result = await client.query(
      `INSERT INTO tasks (
        organization_id,
        project_id,
        parent_task_id,
        title,
        description,
        status,
        priority,
        due_date
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        data.organizationId,
        data.projectId,
        data.parentTaskId ?? null,
        data.title,
        data.description ?? null,
        data.status ?? "todo",
        data.priority ?? "medium",
        data.dueDate ?? null,
      ]
    );

    const task = result.rows[0];

    await recordAuditLog(client, {
      organizationId: data.organizationId,
      userId: req.user?.id,
      action: "task.created",
      entityType: "task",
      entityId: task.id,
      details: {
        title: task.title,
        status: task.status,
        priority: task.priority,
      },
      ipAddress: req.ip,
    });

    await client.query("COMMIT");

    // Notify connected organization subscribers after commit.
    broadcastOrganizationUpdate(
      data.organizationId,
      "task.created",
      {
        task,
        message: "A new task was created",
      }
    );

    // Use the task ID as the notification idempotency key.
    // Retrying the enqueue for this task will reuse the same job ID.
    try {
      await enqueueNotification(
        {
          organizationId: data.organizationId,
          recipient: "organization-members",
          subject: "New WorkSphere task created",
          message: `Task "${task.title}" has been created.`,
        },
        `task-created-${task.id}`
      );
    } catch (queueError) {
      console.error("Could not enqueue task notification:", queueError);
    }

    return res.status(201).json({
      success: true,
      message: "Task created successfully",
      task,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Create task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create task",
    });
  } finally {
    client.release();
  }
}

export async function getTasks(req: Request, res: Response) {
  const projectId = z.string().uuid().safeParse(req.query.projectId);
  const organizationId = z.string().uuid().safeParse(
    req.query.organizationId
  );

  if (!projectId.success || !organizationId.success) {
    return res.status(400).json({
      success: false,
      message: "Valid projectId and organizationId are required",
    });
  }

  try {
    const result = await pool.query(
      `SELECT *
       FROM tasks
       WHERE project_id = $1
         AND organization_id = $2
       ORDER BY created_at DESC`,
      [projectId.data, organizationId.data]
    );

    return res.status(200).json({
      success: true,
      tasks: result.rows,
    });
  } catch (error) {
    console.error("Get tasks error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch tasks",
    });
  }
}

export async function updateTaskStatus(req: Request, res: Response) {
  const taskId = z.string().uuid().safeParse(req.params.id);

  const validation = z.object({
    organizationId: z.string().uuid(),
    status: z.enum([
      "todo",
      "in_progress",
      "review",
      "completed",
      "blocked",
    ]),
    expectedVersion: z.number().int().positive(),
  }).safeParse(req.body);

  if (!taskId.success || !validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid task ID or request data",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existing = await client.query(
      `SELECT *
       FROM tasks
       WHERE id = $1 AND organization_id = $2
       FOR UPDATE`,
      [taskId.data, validation.data.organizationId]
    );

    if (existing.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const oldTask = existing.rows[0];

    if (oldTask.version !== validation.data.expectedVersion) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message:
          "Task was modified by another user. Refresh and try again.",
        currentVersion: oldTask.version,
      });
    }

    const oldStatus = oldTask.status;
    const newStatus = validation.data.status;

    const updated = await client.query(
      `UPDATE tasks
       SET status = $1,
           version = version + 1,
           updated_at = NOW()
       WHERE id = $2
         AND organization_id = $3
         AND version = $4
       RETURNING *`,
      [
        newStatus,
        taskId.data,
        validation.data.organizationId,
        validation.data.expectedVersion,
      ]
    );

    if (updated.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message:
          "Task was modified by another user. Refresh and try again.",
      });
    }

    if (oldStatus !== newStatus) {
      await client.query(
        `INSERT INTO task_activity (
          organization_id,
          task_id,
          action,
          old_value,
          new_value,
          actor_label
        )
        VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          validation.data.organizationId,
          taskId.data,
          "status_changed",
          JSON.stringify({ status: oldStatus }),
          JSON.stringify({ status: newStatus }),
          req.user?.id ?? "system",
        ]
      );

      await recordAuditLog(client, {
        organizationId: validation.data.organizationId,
        userId: req.user?.id,
        action: "task.status_changed",
        entityType: "task",
        entityId: taskId.data,
        details: {
          oldStatus,
          newStatus,
          version: updated.rows[0].version,
        },
        ipAddress: req.ip,
      });
    }

    await client.query("COMMIT");

    // Broadcast only after the database transaction succeeds.
    broadcastOrganizationUpdate(
      validation.data.organizationId,
      "task.updated",
      {
        task: updated.rows[0],
        message: "Task status was updated",
      }
    );

    return res.status(200).json({
      success: true,
      message: "Task status updated",
      task: updated.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Update task status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update task status",
    });
  } finally {
    client.release();
  }
}

export async function getTaskActivity(req: Request, res: Response) {
  const taskId = z.string().uuid().safeParse(req.params.id);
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
       FROM task_activity
       WHERE task_id = $1
         AND organization_id = $2
       ORDER BY created_at DESC`,
      [taskId.data, organizationId.data]
    );

    return res.status(200).json({
      success: true,
      activity: result.rows,
    });
  } catch (error) {
    console.error("Get task activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch task activity",
    });
  }
}
