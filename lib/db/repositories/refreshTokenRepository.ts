import { prisma } from "@/lib/db/prisma";
import type {
  RefreshTokenRecord,
  RefreshTokenRepository,
} from "@/lib/db/repositories/types";

export class PrismaRefreshTokenRepository implements RefreshTokenRepository {
  async create(data: {
    userId: string;
    tokenHash: string;
    deviceId: string;
    expiresAt: Date;
  }): Promise<RefreshTokenRecord> {
    return prisma.refreshToken.create({ data });
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    return prisma.refreshToken.findUnique({ where: { tokenHash } });
  }

  async revokeById(id: string): Promise<void> {
    await prisma.refreshToken.update({
      where: { id },
      data: { isRevoked: true },
    });
  }

  async revokeByTokenHash(tokenHash: string): Promise<boolean> {
    const result = await prisma.refreshToken.updateMany({
      where: { tokenHash, isRevoked: false },
      data: { isRevoked: true },
    });

    return result.count > 0;
  }

  async revokeAllForUser(userId: string): Promise<number> {
    const result = await prisma.refreshToken.updateMany({
      where: { userId, isRevoked: false },
      data: { isRevoked: true },
    });

    return result.count;
  }
}

export const refreshTokenRepository: RefreshTokenRepository =
  new PrismaRefreshTokenRepository();
