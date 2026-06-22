import { NextRequest, NextResponse } from "next/server";
import { assertAuthConfig, authConfig } from "@/lib/auth/config";
import { auditLogRepository } from "@/lib/db/repositories/auditLogRepository";
import { refreshTokenRepository } from "@/lib/db/repositories/refreshTokenRepository";
import { userRepository } from "@/lib/db/repositories/userRepository";
import { corsHeaders, getClientIp, jsonError, withCors } from "@/lib/auth/http";
import { enforceRateLimits } from "@/lib/auth/rateLimit";
import { hashRefreshToken } from "@/lib/auth/refreshToken";
import { rotateRefreshToken } from "@/lib/auth/tokens";
import { refreshRequestSchema } from "@/lib/auth/validation";

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(request.headers.get("origin")),
  });
}

export async function POST(request: NextRequest) {
  try {
    assertAuthConfig();
  } catch {
    return jsonError(500, {
      error: "server_misconfigured",
      message: "Authentication service is not configured.",
    });
  }

  const ipAddress = getClientIp(request);

  try {
    const body = await request.json();
    const parsed = refreshRequestSchema.safeParse(body);

    if (!parsed.success) {
      return withCors(
        jsonError(400, {
          error: "validation_error",
          message: "Invalid request body.",
        }),
        request,
      );
    }

    const { refreshToken, deviceId } = parsed.data;
    const tokenHash = hashRefreshToken(refreshToken);

    const rateLimit = enforceRateLimits([
      {
        key: `refresh:ip:${ipAddress}`,
        limit: authConfig.rateLimit.refreshIp,
        windowSeconds: authConfig.rateLimit.windowSeconds,
      },
      {
        key: `refresh:device:${deviceId}`,
        limit: authConfig.rateLimit.refreshDevice,
        windowSeconds: authConfig.rateLimit.windowSeconds,
      },
    ]);

    if (!rateLimit.allowed) {
      return withCors(
        jsonError(429, {
          error: "rate_limited",
          message: "Too many refresh attempts. Please try again later.",
          retryAfter: rateLimit.retryAfter,
        }),
        request,
      );
    }

    const storedToken = await refreshTokenRepository.findByTokenHash(tokenHash);

    if (!storedToken) {
      await auditLogRepository.log("refresh", null, {
        ipAddress,
        deviceId,
        reason: "token_not_found",
      });

      return withCors(
        jsonError(401, {
          error: "invalid_refresh_token",
          message: "Session expired. Please log in again.",
        }),
        request,
      );
    }

    if (storedToken.isRevoked) {
      await refreshTokenRepository.revokeAllForUser(storedToken.userId);

      await auditLogRepository.log(
        "refresh_reuse_detected",
        storedToken.userId,
        {
          ipAddress,
          deviceId,
          tokenId: storedToken.id,
        },
      );

      return withCors(
        jsonError(401, {
          error: "invalid_refresh_token",
          message: "Session expired. Please log in again.",
        }),
        request,
      );
    }

    if (storedToken.expiresAt <= new Date()) {
      await refreshTokenRepository.revokeById(storedToken.id);

      return withCors(
        jsonError(401, {
          error: "invalid_refresh_token",
          message: "Session expired. Please log in again.",
        }),
        request,
      );
    }

    if (storedToken.deviceId !== deviceId) {
      await auditLogRepository.log("refresh", storedToken.userId, {
        ipAddress,
        deviceId,
        reason: "device_mismatch",
      });

      return withCors(
        jsonError(401, {
          error: "invalid_refresh_token",
          message: "Session expired. Please log in again.",
        }),
        request,
      );
    }

    const user = await userRepository.findById(storedToken.userId);

    if (!user) {
      return withCors(
        jsonError(401, {
          error: "invalid_refresh_token",
          message: "Session expired. Please log in again.",
        }),
        request,
      );
    }

    const tokens = await rotateRefreshToken(
      user,
      deviceId,
      storedToken.id,
    );

    await auditLogRepository.log("refresh", user.id, {
      ipAddress,
      deviceId,
    });

    return withCors(NextResponse.json(tokens), request);
  } catch {
    return withCors(
      jsonError(500, {
        error: "internal_error",
        message: "Unable to process refresh request.",
      }),
      request,
    );
  }
}
