import { prisma } from "./prisma";

export async function logAudit(entry: {
  userId?: string | null;
  action: string;
  entity?: string;
  entityId?: string;
  summary: string;
  meta?: unknown;
  ip?: string;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: entry.userId || null,
        action: entry.action,
        entity: entry.entity || null,
        entityId: entry.entityId || null,
        summary: entry.summary,
        meta: entry.meta ? JSON.stringify(entry.meta) : null,
        ip: entry.ip || null,
      },
    });
  } catch {
    // never let audit logging break a request
  }
}
