import { NextRequest, NextResponse } from "next/server";
import { assertAuthConfig } from "@/lib/auth/config";
import { auditLogRepository } from "@/lib/db/repositories/auditLogRepository";
import { refreshTokenRepository } from "@/lib/db/repositories/refreshTokenRepository";
import { corsHeaders, getClientIp, jsonError, withCors } from "@/lib/auth/http";
import { verifyAccessToken } from "@/lib/auth/middleware";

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
    const revokedCount = await refreshTokenRepository.revokeAllForUser(
      authResult.auth.userId,
    );

    await auditLogRepository.log("logout_all", authResult.auth.userId, {
      ipAddress,
      deviceId: authResult.auth.deviceId,
      revokedCount,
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
