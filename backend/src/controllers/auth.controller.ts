
import type { Request, Response } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomBytes, createHash } from "node:crypto";
import { pool } from "../config/database.js";

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(150),
  email: z.string().email().max(255),
  password: z.string().min(10).max(72),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function createAccessToken(userId: string) {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 characters");
  }

  return jwt.sign(
    { sub: userId },
    secret,
    { expiresIn: "15m" }
  );
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function createRefreshToken() {
  return randomBytes(48).toString("hex");
}

// Register a user
export async function register(req: Request, res: Response) {
  const validation = registerSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.issues,
    });
  }

  const { fullName, email, password } = validation.data;

  try {
    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO users (full_name, email, password_hash)
       VALUES ($1, LOWER($2), $3)
       RETURNING id, full_name, email, created_at`,
      [fullName, email, passwordHash]
    );

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: result.rows[0],
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Registration failed",
    });
  }
}

// Login
export async function login(req: Request, res: Response) {
  const validation = loginSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.issues,
    });
  }

  try {
    const result = await pool.query(
      `SELECT id, full_name, email, password_hash
       FROM users WHERE email = LOWER($1)`,
      [validation.data.email]
    );

    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(
      validation.data.password,
      user.password_hash
    ))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const refreshToken = createRefreshToken();

    await pool.query(
      `INSERT INTO refresh_sessions (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
      [user.id, hashToken(refreshToken)]
    );

    return res.status(200).json({
      success: true,
      accessToken: createAccessToken(user.id),
      refreshToken,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
}

// Rotate refresh token
export async function refresh(req: Request, res: Response) {
  const token = z.string().min(20).safeParse(req.body.refreshToken);

  if (!token.success) {
    return res.status(400).json({
      success: false,
      message: "Valid refresh token is required",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `SELECT id, user_id
       FROM refresh_sessions
       WHERE token_hash = $1
         AND revoked_at IS NULL
         AND expires_at > NOW()
       FOR UPDATE`,
      [hashToken(token.data)]
    );

    if (result.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(401).json({
        success: false,
        message: "Refresh token is invalid or expired",
      });
    }

    const session = result.rows[0];
    const newRefreshToken = createRefreshToken();

    await client.query(
      `UPDATE refresh_sessions
       SET revoked_at = NOW()
       WHERE id = $1`,
      [session.id]
    );

    await client.query(
      `INSERT INTO refresh_sessions (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
      [session.user_id, hashToken(newRefreshToken)]
    );

    const accessToken = createAccessToken(session.user_id);

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      accessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Token refresh failed",
    });
  } finally {
    client.release();
  }
}

// Logout
export async function logout(req: Request, res: Response) {
  const token = z.string().min(20).safeParse(req.body.refreshToken);

  if (!token.success) {
    return res.status(400).json({
      success: false,
      message: "Valid refresh token is required",
    });
  }

  try {
    await pool.query(
      `UPDATE refresh_sessions
       SET revoked_at = NOW()
       WHERE token_hash = $1 AND revoked_at IS NULL`,
      [hashToken(token.data)]
    );

    return res.status(200).json({
      success: true,
      message: "Session revoked successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Logout failed",
    });
  }
}
