import "server-only";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import type { SafeUser } from "@/lib/auth";

export async function audit(
  actor: SafeUser | null,
  action: string,
  entity: string,
  entityId?: string | number | null,
  metadata?: Record<string, unknown>
): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      userId: actor?.id ?? null,
      actorName: actor?.name ?? "System",
      action,
      entity,
      entityId: entityId != null ? String(entityId) : null,
      metadata: metadata ?? null,
    });
  } catch {
    /* audit must never break the primary transaction */
  }
}
