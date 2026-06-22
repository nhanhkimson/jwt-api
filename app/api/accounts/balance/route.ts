import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken } from "@/lib/auth/middleware";
import { withCors } from "@/lib/auth/http";

export async function GET(request: NextRequest) {
  const authResult = await verifyAccessToken(request);

  if (!authResult.ok) {
    return withCors(authResult.response, request);
  }

  return withCors(
    NextResponse.json({
      accountId: `acc_${authResult.auth.userId.slice(-4)}`,
      balance: 1520.75,
      currency: "USD",
    }),
    request,
  );
}

export async function OPTIONS(request: NextRequest) {
  return withCors(new NextResponse(null, { status: 204 }), request);
}
