import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export interface AuditLogInput {
  firmId: string;
  userId?: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Prisma.InputJsonValue;
}

/**
 * Records a compliance audit event without blocking the primary workflow
 * if the database is unavailable (e.g., demo mode).
 */
export class AuditService {
  static async log(entry: AuditLogInput): Promise<void> {
    if (!entry.firmId || entry.firmId.startsWith("demo-")) {
      return;
    }

    try {
      await prisma.auditLog.create({
        data: {
          firmId: entry.firmId,
          userId: entry.userId,
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId,
          metadata: entry.metadata,
        },
      });
    } catch (error) {
      console.warn("AuditService.log skipped:", error);
    }
  }
}
