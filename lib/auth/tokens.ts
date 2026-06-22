import bcrypt from "bcrypt";
import { authConfig } from "@/lib/auth/config";
import {
  generateRefreshToken,
  getRefreshTokenExpiryDate,
  hashRefreshToken,
} from "@/lib/auth/refreshToken";
import {
  getAccessTokenExpiresIn,
  signAccessToken,
} from "@/lib/auth/jwt";
import { refreshTokenRepository } from "@/lib/db/repositories/refreshTokenRepository";
import type { UserRecord } from "@/lib/db/repositories/types";

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: "Bearer";
  user?: {
    id: string;
    username: string;
    role: string;
  };
}

export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, authConfig.bcryptRounds);
}

export async function issueTokenPair(
  user: Pick<UserRecord, "id" | "username" | "role">,
  deviceId: string,
  includeUser = false,
): Promise<AuthTokenResponse> {
  const refreshToken = generateRefreshToken();
  const tokenHash = hashRefreshToken(refreshToken);

  await refreshTokenRepository.create({
    userId: user.id,
    tokenHash,
    deviceId,
    expiresAt: getRefreshTokenExpiryDate(authConfig.refreshTokenTtlDays),
  });

  const accessToken = await signAccessToken({
    sub: user.id,
    role: user.role,
    deviceId,
  });

  const response: AuthTokenResponse = {
    accessToken,
    refreshToken,
    expiresIn: getAccessTokenExpiresIn(),
    tokenType: "Bearer",
  };

  if (includeUser) {
    response.user = {
      id: user.id,
      username: user.username,
      role: user.role,
    };
  }

  return response;
}

export async function rotateRefreshToken(
  user: Pick<UserRecord, "id" | "username" | "role">,
  deviceId: string,
  existingTokenId: string,
): Promise<AuthTokenResponse> {
  await refreshTokenRepository.revokeById(existingTokenId);
  return issueTokenPair(user, deviceId, false);
}
