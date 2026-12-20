
import type { Request, Response } from "express";
import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";
import { pool } from "../config/database.js";
import { recordAuditLog } from "../services/audit.service.js";

const invitationSchema = z.object({
  organizationId: z.string().uuid(),
  teamId: z.string().uuid().optional(),
  email: z.string().email().max(255),
  role: z.enum(["owner", "manager", "member", "auditor"]),
});

// Create invitation with audit logging
export async function createInvitation(req: Request, res: Response) {
  const validation = invitationSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.issues,
    });
  }

  if (!req.user?.id) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const data = validation.data;
  const rawToken = randomBytes(32).toString("hex");

  const tokenHash = createHash("sha256")
    .update(rawToken)
    .digest("hex");

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const membership = await client.query(
      `SELECT role
       FROM organization_memberships
       WHERE organization_id = $1 AND user_id = $2`,
      [data.organizationId, req.user.id]
    );

    if (membership.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        success: false,
        message: "Organization membership required",
      });
    }

    const inviterRole = membership.rows[0].role;

    if (
      inviterRole === "manager" &&
      !["member", "auditor"].includes(data.role)
    ) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        success: false,
        message: "Managers can only invite members and auditors",
      });
    }

    if (data.teamId) {
      const team = await client.query(
        `SELECT id
         FROM teams
         WHERE id = $1 AND organization_id = $2`,
        [data.teamId, data.organizationId]
      );

      if (team.rowCount === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({
          success: false,
          message: "Team not found in this organization",
        });
      }
    }

    const result = await client.query(
      `INSERT INTO invitations (
        organization_id,
        team_id,
        email,
        role,
        token_hash,
        expires_at
      )
      VALUES ($1, $2, $3, $4, $5, NOW() + INTERVAL '7 days')
      RETURNING id, organization_id, team_id, email, role, status, expires_at`,
      [
        data.organizationId,
        data.teamId ?? null,
        data.email.toLowerCase(),
        data.role,
        tokenHash,
      ]
    );

    const invitation = result.rows[0];

    await recordAuditLog(client, {
      organizationId: data.organizationId,
      userId: req.user.id,
      action: "invitation.created",
      entityType: "invitation",
      entityId: invitation.id,
      details: {
        role: invitation.role,
        teamId: invitation.team_id,
      },
      ipAddress: req.ip,
    });

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Invitation created successfully",
      invitation,
      invitationToken: rawToken,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Create invitation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create invitation",
    });
  } finally {
    client.release();
  }
}

// Get organization invitations
export async function getInvitations(req: Request, res: Response) {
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
      `SELECT
        id,
        organization_id,
        team_id,
        email,
        role,
        status,
        expires_at,
        created_at
       FROM invitations
       WHERE organization_id = $1
       ORDER BY created_at DESC`,
      [organizationId.data]
    );

    return res.status(200).json({
      success: true,
      invitations: result.rows,
    });
  } catch (error) {
    console.error("Get invitations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch invitations",
    });
  }
}

// Accept invitation with audit logging
export async function acceptInvitation(req: Request, res: Response) {
  const validation = z.object({
    token: z.string().min(32).max(256),
  }).safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "A valid invitation token is required",
    });
  }

  if (!req.user?.id) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const tokenHash = createHash("sha256")
    .update(validation.data.token)
    .digest("hex");

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const invitationResult = await client.query(
      `SELECT *
       FROM invitations
       WHERE token_hash = $1
       FOR UPDATE`,
      [tokenHash]
    );

    if (invitationResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Invitation not found",
      });
    }

    const invitation = invitationResult.rows[0];

    if (invitation.status !== "pending") {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Invitation is no longer pending",
      });
    }

    if (new Date(invitation.expires_at) <= new Date()) {
      await client.query(
        `UPDATE invitations
         SET status = 'expired'
         WHERE id = $1`,
        [invitation.id]
      );

      await recordAuditLog(client, {
        organizationId: invitation.organization_id,
        userId: req.user.id,
        action: "invitation.expired",
        entityType: "invitation",
        entityId: invitation.id,
        ipAddress: req.ip,
      });

      await client.query("COMMIT");

      return res.status(400).json({
        success: false,
        message: "Invitation has expired",
      });
    }

    const userResult = await client.query(
      `SELECT id, email
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    if (userResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const user = userResult.rows[0];

    if (
      user.email.toLowerCase() !==
      invitation.email.toLowerCase()
    ) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        success: false,
        message: "This invitation belongs to a different email address",
      });
    }

    const existingMembership = await client.query(
      `SELECT id
       FROM organization_memberships
       WHERE organization_id = $1 AND user_id = $2`,
      [invitation.organization_id, user.id]
    );

    if (existingMembership.rows.length > 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "User is already a member of this organization",
      });
    }

    await client.query(
      `INSERT INTO organization_memberships (
        organization_id,
        user_id,
        role
      )
      VALUES ($1, $2, $3)`,
      [
        invitation.organization_id,
        user.id,
        invitation.role,
      ]
    );

    await client.query(
      `UPDATE invitations
       SET status = 'accepted'
       WHERE id = $1`,
      [invitation.id]
    );

    await recordAuditLog(client, {
      organizationId: invitation.organization_id,
      userId: user.id,
      action: "invitation.accepted",
      entityType: "invitation",
      entityId: invitation.id,
      details: {
        role: invitation.role,
      },
      ipAddress: req.ip,
    });

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Invitation accepted successfully",
      organizationId: invitation.organization_id,
      role: invitation.role,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Accept invitation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to accept invitation",
    });
  } finally {
    client.release();
  }
}
