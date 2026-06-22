import { NextRequest, NextResponse } from "next/server";
import { assertAuthConfig } from "@/lib/auth/config";
import { auditLogRepository } from "@/lib/db/repositories/auditLogRepository";
import { refreshTokenRepository } from "@/lib/db/repositories/refreshTokenRepository";
import { corsHeaders, getClientIp, jsonError, withCors } from "@/lib/auth/http";
import { verifyAccessToken } from "@/lib/auth/middleware";
import { hashRefreshToken } from "@/lib/auth/refreshToken";
import { logoutRequestSchema } from "@/lib/auth/validation";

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

  const authResult = await verifyAccessToken(request);

  if (!authResult.ok) {
    return withCors(authResult.response, request);
  }

  const ipAddress = getClientIp(request);

  try {
    const body = await request.json();
    const parsed = logoutRequestSchema.safeParse(body);

    if (!parsed.success) {
      return withCors(
        jsonError(400, {
          error: "validation_error",
          message: "Invalid request body.",
        }),
        request,
      );
    }

    const tokenHash = hashRefreshToken(parsed.data.refreshToken);
    await refreshTokenRepository.revokeByTokenHash(tokenHash);

    await auditLogRepository.log("logout", authResult.auth.userId, {
      ipAddress,
      deviceId: authResult.auth.deviceId,
    });

    return withCors(new NextResponse(null, { status: 204 }), request);
  } catch {
    return withCors(
      jsonError(500, {
        error: "internal_error",
        message: "Unable to process logout request.",
      }),
      request,
    );
  }
}
