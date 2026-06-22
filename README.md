# Bank Mobile Auth API

JWT-based authentication API for the iOS banking app, built with Next.js App Router, TypeScript, Prisma, and PostgreSQL.

## Quick start

```bash
cp .env.example .env
# Set DATABASE_URL and JWT_SECRET (min 32 chars)

npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

- API docs (Swagger UI): [http://localhost:3000/api/docs](http://localhost:3000/api/docs)
- OpenAPI spec: [http://localhost:3000/api/openapi.yaml](http://localhost:3000/api/openapi.yaml)

Default seeded user: `sokha.dev` / `yourSecurePassword123`

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/login` | Authenticate and issue access + refresh tokens |
| POST | `/api/auth/refresh` | Rotate refresh token and issue new token pair |
| POST | `/api/auth/logout` | Revoke current device refresh token |
| POST | `/api/auth/logout-all` | Revoke all refresh tokens (all devices) |
| GET | `/api/accounts/balance` | Example protected route |

## Refresh token rotation and reuse detection

This API uses **refresh token rotation** to limit the window of compromise if a refresh token is stolen.

1. On login, the server returns an opaque refresh token (not a JWT). Only a SHA-256 hash is stored in the database.
2. On `/api/auth/refresh`, the server validates the presented refresh token, **immediately revokes it**, and issues a **brand-new** refresh token plus a new access token.
3. The iOS client must replace its stored refresh token on every successful refresh. Never reuse an old refresh token.

**Reuse detection (security incident):** If a refresh token that has already been revoked is presented again, the server treats this as token theft (likely both attacker and legitimate client still hold copies). The server then:

- Revokes **all** refresh tokens for that user across **all** devices
- Logs a `refresh_reuse_detected` audit event
- Returns `401` with `invalid_refresh_token`

The iOS app should respond by clearing local credentials and routing the user back to login. This is the same behavior as an expired refresh token from the client’s perspective, but the server audit trail distinguishes reuse from normal expiry.

**Contract for iOS:**

- Store `accessToken`, `refreshToken`, and `deviceId` securely (Keychain).
- Refresh proactively before access token expiry (`expiresIn: 900` seconds).
- On any `401` from refresh, force re-login.
- Call `/api/auth/logout` on sign-out with the current refresh token.
- Call `/api/auth/logout-all` after password change or when the user chooses “Sign out everywhere”.

## Security features

- bcrypt password hashing (cost factor 12+)
- Refresh tokens stored as SHA-256 hashes
- Failed login lockout (5 attempts / 15 minutes)
- Rate limiting on login and refresh (per IP and per username/device)
- Generic credential errors (no username enumeration)
- Audit logging for compliance (`AuditLog` table)
- CORS restricted to `ALLOWED_ORIGIN`
- HTTPS enforced in production via middleware

## Future enhancements

- Multi-factor authentication (MFA)
- OAuth / social login

## Project structure

```
app/api/auth/          Auth route handlers
app/api/accounts/      Protected example routes
lib/auth/              JWT, refresh tokens, middleware, rate limiting
lib/db/repositories/   Swappable repository interfaces (Prisma impl)
openapi.yaml           Single source of truth for API contract
prisma/schema.prisma   Database schema
```

## Environment variables

See `.env.example` for all required variables.
