
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

vi.mock("../src/config/database.js", () => ({
  pool: {
    query: vi.fn(),
  },
}));

import { pool } from "../src/config/database.js";
import { authenticate } from "../src/middleware/auth.middleware.js";
import { requireOrganizationRole } from "../src/middleware/organization.middleware.js";

const SECRET = "test_secret_for_worksphere_123456789";

function createResponse() {
  const res: any = {
    status: vi.fn(),
    json: vi.fn(),
  };

  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);

  return res as Response;
}

describe("Authentication middleware", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = SECRET;
  });

  it("rejects requests without a token", () => {
    const req = { headers: {} } as Request;
    const res = createResponse();
    const next = vi.fn() as NextFunction;

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("accepts a valid JWT", () => {
    const token = jwt.sign({ sub: "user-1" }, SECRET);
    const req = {
      headers: { authorization: `Bearer ${token}` },
    } as Request;

    const res = createResponse();
    const next = vi.fn() as NextFunction;

    authenticate(req, res, next);

    expect(req.user?.id).toBe("user-1");
    expect(next).toHaveBeenCalledOnce();
  });

  it("rejects an invalid JWT", () => {
    const req = {
      headers: { authorization: "Bearer invalid-token" },
    } as Request;

    const res = createResponse();
    const next = vi.fn() as NextFunction;

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});

describe("Organization authorization middleware", () => {
  const organizationId = "12345678-1234-1234-1234-123456789012";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects users who are not organization members", async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    } as any);

    const req = {
      user: { id: "user-1" },
      body: { organizationId },
    } as Request;

    const res = createResponse();
    const next = vi.fn() as NextFunction;

    await requireOrganizationRole(["owner"])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects members with insufficient permissions", async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [{ role: "member" }],
      rowCount: 1,
    } as any);

    const req = {
      user: { id: "user-1" },
      body: { organizationId },
    } as Request;

    const res = createResponse();
    const next = vi.fn() as NextFunction;

    await requireOrganizationRole(["owner", "admin"])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("allows members with the required role", async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [{ role: "owner" }],
      rowCount: 1,
    } as any);

    const req = {
      user: { id: "user-1" },
      body: { organizationId },
    } as Request;

    const res = createResponse();
    const next = vi.fn() as NextFunction;

    await requireOrganizationRole(["owner"])(req, res, next);

    expect(next).toHaveBeenCalledOnce();
  });
});
