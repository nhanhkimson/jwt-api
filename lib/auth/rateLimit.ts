type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, RateLimitEntry>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfter: number;
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, {
      count: 1,
      resetAt: now + windowSeconds * 1000,
    });

    return { allowed: true, retryAfter: 0 };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      retryAfter: Math.ceil((existing.resetAt - now) / 1000),
    };
  }

  existing.count += 1;
  buckets.set(key, existing);

  return { allowed: true, retryAfter: 0 };
}

export function enforceRateLimits(
  checks: Array<{ key: string; limit: number; windowSeconds: number }>,
): RateLimitResult {
  for (const check of checks) {
    const result = checkRateLimit(check.key, check.limit, check.windowSeconds);

    if (!result.allowed) {
      return result;
    }
  }

  return { allowed: true, retryAfter: 0 };
}
