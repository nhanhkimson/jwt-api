import { NextResponse } from "next/server";
import { errors } from "jose";
import { verifyAccessTokenJwt } from "@/lib/auth/jwt";
import { jsonError } from "@/lib/auth/http";

export interface AuthContext {
  userId: string;
  role: string;
  deviceId: string;
}

type VerifyAccessTokenResult =
  | { ok: true; auth: AuthContext }
  | { ok: false; response: NextResponse };

function extractBearerToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");

  if (!authorization) {
    return null;
  }

  const [scheme, token] = authorization.split(" ");

  if (scheme?.toLowerCase() !== "bearer" || !token) {
    return null;
  }

  return token.trim();
}

export async function verifyAccessToken(
  request: Request,
): Promise<VerifyAccessTokenResult> {
  const token = extractBearerToken(request);

  if (!token) {
    return {
      ok: false,
      response: jsonError(401, {
        error: "missing_token",
        message: "Authorization header with Bearer token is required.",
      }),
    };
  }

  try {
    const payload = await verifyAccessTokenJwt(token);

    return {
      ok: true,
      auth: {
        userId: payload.sub,
        role: payload.role,
        deviceId: payload.deviceId,
      },
    };
  } catch (error) {
    if (error instanceof errors.JWTExpired) {
      return {
        ok: false,
        response: jsonError(401, {
          error: "token_expired",
          message: "Access token expired.",
        }),
      };
    }

    return {
      ok: false,
      response: jsonError(401, {
        error: "malformed_token",
        message: "Access token is invalid or malformed.",
      }),
    };
  }
}
