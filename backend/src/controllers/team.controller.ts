
import type { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database.js";
import { recordAuditLog } from "../services/audit.service.js";

const teamSchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().trim().min(2).max(100),
  description: z.string().max(1000).optional(),
});

// Create team with audit logging
export async function createTeam(req: Request, res: Response) {
  const validation = teamSchema.safeParse(req.body);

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
      `INSERT INTO teams (
        organization_id,
        name,
        description
      )
      VALUES ($1, $2, $3)
      RETURNING *`,
      [
        data.organizationId,
        data.name,
        data.description ?? null,
      ]
    );

    const team = result.rows[0];

    await recordAuditLog(client, {
      organizationId: data.organizationId,
      userId: req.user?.id,
      action: "team.created",
      entityType: "team",
      entityId: team.id,
      details: {
        name: team.name,
      },
      ipAddress: req.ip,
    });

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Team created successfully",
      team,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return res.status(409).json({
        success: false,
        message: "A team with this name already exists in the organization",
      });
    }

    console.error("Create team error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create team",
    });
  } finally {
    client.release();
  }
}

// Get organization teams
export async function getTeams(req: Request, res: Response) {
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
       FROM teams
       WHERE organization_id = $1
       ORDER BY created_at DESC`,
      [organizationId.data]
    );

    return res.status(200).json({
      success: true,
      teams: result.rows,
    });
  } catch (error) {
    console.error("Get teams error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch teams",
    });
  }
}
