import { NextRequest, NextResponse } from "next/server";

const protectedApiPrefixes = ["/api/accounts", "/api/transactions"];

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

  if (request.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: buildCorsHeaders(origin, allowedOrigin),
    });
  }

  if (
    origin &&
    allowedOrigin &&
    origin !== allowedOrigin &&
    pathname.startsWith("/api/")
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
        headers: buildCorsHeaders(origin, allowedOrigin),
      },
    );
  }

  const response = NextResponse.next();

  for (const [key, value] of Object.entries(
    buildCorsHeaders(origin, allowedOrigin),
  )) {
    response.headers.set(key, value);
  }

  return response;
}

function buildCorsHeaders(
  requestOrigin: string | null,
  allowedOrigin?: string,
): HeadersInit {
  const origin = requestOrigin ?? allowedOrigin ?? "*";

  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

export const config = {
  matcher: ["/api/:path*"],
};
