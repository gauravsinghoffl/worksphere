
import { Router, Request, Response } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { pool } from "../config/database.js";

const router = Router();
const clients = new Map<string, Set<Response>>();

router.get(
  "/stream",
  authenticate,
  async (req: Request, res: Response) => {
    const organizationId = String(req.query.organizationId || "");
    const userId = req.user?.id;

    if (!organizationId || !userId) {
      res.status(400).json({
        success: false,
        message: "Organization ID is required",
      });
      return;
    }

    try {
      const membership = await pool.query(
        `SELECT 1
         FROM organization_memberships
         WHERE organization_id = $1 AND user_id = $2
         LIMIT 1`,
        [organizationId, userId]
      );

      if (membership.rowCount === 0) {
        res.status(403).json({
          success: false,
          message: "You are not a member of this organization",
        });
        return;
      }

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders();

      if (!clients.has(organizationId)) {
        clients.set(organizationId, new Set());
      }

      clients.get(organizationId)!.add(res);

      res.write(
        `event: connected\ndata: ${JSON.stringify({ organizationId })}\n\n`
      );

      const heartbeat = setInterval(() => {
        res.write(": heartbeat\n\n");
      }, 25000);

      req.on("close", () => {
        clearInterval(heartbeat);
        clients.get(organizationId)?.delete(res);

        if (clients.get(organizationId)?.size === 0) {
          clients.delete(organizationId);
        }
      });
    } catch (error) {
      console.error("Realtime authorization failed:", error);
      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          message: "Unable to establish realtime connection",
        });
      }
    }
  }
);

export function broadcastOrganizationUpdate(
  organizationId: string,
  event: string,
  data: unknown
) {
  const subscribers = clients.get(organizationId);
  if (!subscribers) return;

  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

  for (const client of subscribers) {
    client.write(payload);
  }
}

export default router;
