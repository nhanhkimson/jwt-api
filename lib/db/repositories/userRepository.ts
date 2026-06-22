import { prisma } from "@/lib/db/prisma";
import type { UserRecord, UserRepository } from "@/lib/db/repositories/types";

export class PrismaUserRepository implements UserRepository {
  async findByUsername(username: string): Promise<UserRecord | null> {
    return prisma.user.findUnique({ where: { username } });
  }

  async findById(id: string): Promise<UserRecord | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  async recordFailedAttempt(userId: string, ipAddress: string): Promise<void> {
    await prisma.failedLoginAttempt.create({
      data: { userId, ipAddress },
    });
  }

  async countRecentFailedAttempts(
    userId: string,
    since: Date,
  ): Promise<number> {
    return prisma.failedLoginAttempt.count({
      where: {
        userId,
        createdAt: { gte: since },
      },
    });
  }
}

export const userRepository: UserRepository = new PrismaUserRepository();
