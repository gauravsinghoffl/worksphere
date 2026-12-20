
import type { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database.js";

const organizationSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(50).regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must contain lowercase letters, numbers and hyphens"
  ),
  description: z.string().max(300).optional(),
});

// Create organization and automatically make creator its owner
export async function createOrganization(req: Request, res: Response) {
  const validation = organizationSchema.safeParse(req.body);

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

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO organizations (name, slug, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        validation.data.name,
        validation.data.slug,
        validation.data.description ?? null,
      ]
    );

    const organization = result.rows[0];

    await client.query(
      `INSERT INTO organization_memberships
       (organization_id, user_id, role)
       VALUES ($1, $2, 'owner')`,
      [organization.id, req.user.id]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Organization created successfully",
      organization,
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
        message: "Organization slug already exists",
      });
    }

    console.error("Create organization error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create organization",
    });
  } finally {
    client.release();
  }
}

// Return only organizations the logged-in user belongs to
export async function getOrganizations(req: Request, res: Response) {
  if (!req.user?.id) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  try {
    const result = await pool.query(
      `SELECT
         o.id,
         o.name,
         o.slug,
         o.description,
         o.created_at,
         o.updated_at,
         om.role
       FROM organizations o
       INNER JOIN organization_memberships om
         ON om.organization_id = o.id
       WHERE om.user_id = $1
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      organizations: result.rows,
    });
  } catch (error) {
    console.error("Get organizations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch organizations",
    });
  }
}
