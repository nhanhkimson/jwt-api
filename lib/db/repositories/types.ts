export interface UserRecord {
  id: string;
  username: string;
  passwordHash: string;
  role: string;
  createdAt: Date;
}

export interface UserRepository {
  findByUsername(username: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  recordFailedAttempt(userId: string, ipAddress: string): Promise<void>;
  countRecentFailedAttempts(userId: string, since: Date): Promise<number>;
}

export interface RefreshTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  deviceId: string;
  isRevoked: boolean;
  expiresAt: Date;
  createdAt: Date;
}

export interface RefreshTokenRepository {
  create(data: {
    userId: string;
    tokenHash: string;
    deviceId: string;
    expiresAt: Date;
  }): Promise<RefreshTokenRecord>;
  findByTokenHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  revokeById(id: string): Promise<void>;
  revokeByTokenHash(tokenHash: string): Promise<boolean>;
  revokeAllForUser(userId: string): Promise<number>;
}

export interface AuditLogRepository {
  log(
    event: string,
    userId?: string | null,
    metadata?: Record<string, unknown>,
  ): Promise<void>;
}

export type AuditEvent =
  | "login_success"
  | "login_failure"
  | "refresh"
  | "refresh_reuse_detected"
  | "logout"
  | "logout_all";
