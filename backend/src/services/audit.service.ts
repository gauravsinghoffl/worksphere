
import type { PoolClient } from "pg";

type AuditLogInput = {
  organizationId: string;
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
};

export async function recordAuditLog(
  client: PoolClient,
  data: AuditLogInput
) {
  await client.query(
    `INSERT INTO audit_logs (
      organization_id,
      user_id,
      action,
      entity_type,
      entity_id,
      details,
      ip_address
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      data.organizationId,
      data.userId ?? null,
      data.action,
      data.entityType,
      data.entityId ?? null,
      JSON.stringify(data.details ?? {}),
      data.ipAddress ?? null,
    ]
  );
}
