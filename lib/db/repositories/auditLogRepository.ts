import { prisma } from "@/lib/db/prisma";
import type { Prisma } from "@/app/generated/prisma/client";
import type { AuditLogRepository } from "@/lib/db/repositories/types";

export class PrismaAuditLogRepository implements AuditLogRepository {
  async log(
    event: string,
    userId?: string | null,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    await prisma.auditLog.create({
      data: {
        event,
        userId: userId ?? null,
        metadata: metadata as Prisma.InputJsonValue | undefined,
      },
    });
  }
}

export const auditLogRepository: AuditLogRepository =
  new PrismaAuditLogRepository();
