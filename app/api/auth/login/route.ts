import { NextRequest, NextResponse } from "next/server";
import { assertAuthConfig, authConfig } from "@/lib/auth/config";
import { auditLogRepository } from "@/lib/db/repositories/auditLogRepository";
import { userRepository } from "@/lib/db/repositories/userRepository";
import { corsHeaders, getClientIp, jsonError, withCors } from "@/lib/auth/http";
import { enforceRateLimits } from "@/lib/auth/rateLimit";
import { issueTokenPair, verifyPassword } from "@/lib/auth/tokens";
import { loginRequestSchema } from "@/lib/auth/validation";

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
  let usernameForRateLimit = "unknown";

  try {
    const body = await request.json();
    const parsed = loginRequestSchema.safeParse(body);

    if (!parsed.success) {
      return withCors(
        jsonError(400, {
          error: "validation_error",
          message: "Invalid request body.",
        }),
        request,
      );
    }

    const { username, password, deviceId } = parsed.data;
    usernameForRateLimit = username.toLowerCase();

    const rateLimit = enforceRateLimits([
      {
        key: `login:ip:${ipAddress}`,
        limit: authConfig.rateLimit.loginIp,
        windowSeconds: authConfig.rateLimit.windowSeconds,
      },
      {
        key: `login:user:${usernameForRateLimit}`,
        limit: authConfig.rateLimit.loginUser,
        windowSeconds: authConfig.rateLimit.windowSeconds,
      },
    ]);

    if (!rateLimit.allowed) {
      return withCors(
        jsonError(429, {
          error: "rate_limited",
          message: "Too many login attempts. Please try again later.",
          retryAfter: rateLimit.retryAfter,
        }),
        request,
      );
    }

    const user = await userRepository.findByUsername(username);

    if (user) {
      const lockoutSince = new Date(
        Date.now() - authConfig.lockoutWindowMinutes * 60 * 1000,
      );
      const recentFailures = await userRepository.countRecentFailedAttempts(
        user.id,
        lockoutSince,
      );

      if (recentFailures >= authConfig.lockoutMaxAttempts) {
        await auditLogRepository.log("login_failure", user.id, {
          ipAddress,
          reason: "account_locked",
        });

        return withCors(
          jsonError(423, {
            error: "account_locked",
            message: "Account temporarily locked. Try again in 15 minutes.",
            retryAfter: authConfig.lockoutWindowMinutes * 60,
          }),
          request,
        );
      }
    }

    const passwordValid =
      user !== null && (await verifyPassword(password, user.passwordHash));

    if (!user || !passwordValid) {
      if (user) {
        await userRepository.recordFailedAttempt(user.id, ipAddress);
      }

      await auditLogRepository.log("login_failure", user?.id ?? null, {
        ipAddress,
        username,
        reason: "invalid_credentials",
      });

      return withCors(
        jsonError(401, {
          error: "invalid_credentials",
          message: "Username or password is incorrect.",
        }),
        request,
      );
    }

    const tokens = await issueTokenPair(user, deviceId, true);

    await auditLogRepository.log("login_success", user.id, {
      ipAddress,
      deviceId,
    });

    return withCors(NextResponse.json(tokens), request);
  } catch {
    return withCors(
      jsonError(500, {
        error: "internal_error",
        message: "Unable to process login request.",
      }),
      request,
    );
  }
}
