import { NextResponse } from "next/server";

export interface ErrorBody {
  error: string;
  message: string;
  retryAfter?: number;
}

export function jsonError(
  status: number,
  body: ErrorBody,
): NextResponse<ErrorBody> {
  return NextResponse.json(body, { status });
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() ?? "unknown";
  }

  return request.headers.get("x-real-ip") ?? "unknown";
}

export function corsHeaders(origin?: string | null): HeadersInit {
  const allowedOrigin = origin ?? process.env.ALLOWED_ORIGIN ?? "*";

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
  };
}

export function withCors<T>(
  response: NextResponse<T>,
  request: Request,
): NextResponse<T> {
  const requestOrigin = request.headers.get("origin");
  const allowedOrigin = process.env.ALLOWED_ORIGIN;
  const host = request.headers.get("host");

  const isSameOrigin =
    requestOrigin &&
    host &&
    (() => {
      try {
        return new URL(requestOrigin).host === host;
      } catch {
        return false;
      }
    })();

  if (
    allowedOrigin &&
    requestOrigin &&
    requestOrigin !== allowedOrigin &&
    !isSameOrigin
  ) {
    return response;
  }

  for (const [key, value] of Object.entries(
    corsHeaders(requestOrigin ?? allowedOrigin),
  )) {
    response.headers.set(key, value);
  }

  return response;
}
