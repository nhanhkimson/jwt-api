import { NextRequest, NextResponse } from "next/server";

const protectedApiPrefixes = ["/api/accounts", "/api/transactions"];
const corsExemptPaths = ["/api/openapi.yaml", "/api/docs"];

function isSameOrigin(request: NextRequest, origin: string): boolean {
  const host = request.headers.get("host");

  if (!host) {
    return false;
  }

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function buildCorsHeaders(
  request: NextRequest,
  requestOrigin: string | null,
  allowedOrigin?: string,
): HeadersInit {
  if (requestOrigin && isSameOrigin(request, requestOrigin)) {
    return {
      "Access-Control-Allow-Origin": requestOrigin,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    };
  }

  const origin = requestOrigin ?? allowedOrigin ?? "*";

  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    process.env.NODE_ENV === "production" &&
    request.headers.get("x-forwarded-proto") === "http"
  ) {
    const httpsUrl = request.nextUrl.clone();
    httpsUrl.protocol = "https:";
    return NextResponse.redirect(httpsUrl, 308);
  }

  const origin = request.headers.get("origin");
  const allowedOrigin = process.env.ALLOWED_ORIGIN;
  const corsHeaders = buildCorsHeaders(request, origin, allowedOrigin);

  if (request.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: corsHeaders,
    });
  }

  const isCorsExempt = corsExemptPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (
    !isCorsExempt &&
    origin &&
    allowedOrigin &&
    origin !== allowedOrigin &&
    !isSameOrigin(request, origin)
  ) {
    return NextResponse.json(
      {
        error: "cors_forbidden",
        message: "Cross-origin request not allowed.",
      },
      { status: 403 },
    );
  }

  const isProtected = protectedApiPrefixes.some((prefix) =>
    pathname.startsWith(prefix),
  );

  if (isProtected && !request.headers.get("authorization")) {
    return NextResponse.json(
      {
        error: "missing_token",
        message: "Authorization header with Bearer token is required.",
      },
      {
        status: 401,
        headers: corsHeaders,
      },
    );
  }

  const response = NextResponse.next();

  for (const [key, value] of Object.entries(corsHeaders)) {
    response.headers.set(key, value);
  }

  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
