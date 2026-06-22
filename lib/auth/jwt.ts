import { SignJWT, jwtVerify } from "jose";
import { authConfig } from "@/lib/auth/config";

export interface AccessTokenClaims {
  sub: string;
  role: string;
  deviceId: string;
}

export interface VerifiedAccessToken extends AccessTokenClaims {
  iat: number;
  exp: number;
}

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(authConfig.jwtSecret);
}

export async function signAccessToken(
  claims: AccessTokenClaims,
): Promise<string> {
  return new SignJWT({
    role: claims.role,
    deviceId: claims.deviceId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${authConfig.accessTokenTtlSeconds}s`)
    .sign(getSecretKey());
}

export async function verifyAccessTokenJwt(
  token: string,
): Promise<VerifiedAccessToken> {
  const { payload } = await jwtVerify(token, getSecretKey(), {
    algorithms: ["HS256"],
  });

  if (
    typeof payload.sub !== "string" ||
    typeof payload.role !== "string" ||
    typeof payload.deviceId !== "string" ||
    typeof payload.iat !== "number" ||
    typeof payload.exp !== "number"
  ) {
    throw new Error("Invalid token payload");
  }

  return {
    sub: payload.sub,
    role: payload.role,
    deviceId: payload.deviceId,
    iat: payload.iat,
    exp: payload.exp,
  };
}

export function getAccessTokenExpiresIn(): number {
  return authConfig.accessTokenTtlSeconds;
}
