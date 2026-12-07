import { prisma } from "@/lib/prisma";

export interface LogActivityInput {
  actorId?: string | null;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  meta?: Record<string, unknown> | null;
}

/**
 * Records an entry in AdminActivity.
 * Never throws: a logging failure must never break the primary admin action.
 */
export async function logActivity(input: LogActivityInput): Promise<void> {
  try {
    await prisma.adminActivity.create({
      data: {
        actorId: input.actorId ?? null,
        actorEmail: input.actorEmail,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        summary: input.summary,
        meta: input.meta ? JSON.stringify(input.meta) : null,
      },
    });
  } catch (err) {
    console.error("[activity-log] Failed to record AdminActivity:", err);
  }
}
