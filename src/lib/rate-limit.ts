/**
 * Lightweight sliding-window in-memory rate limiter for AI & upload routes.
 * Note: In multi-instance serverless deployments, swap the backing store for Redis.
 */

interface RateLimitEntry {
  timestamps: number[];
}

const buckets = new Map<string, RateLimitEntry>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  options: { limit: number; windowMs: number } = { limit: 20, windowMs: 60_000 }
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - options.windowMs;
  const existing = buckets.get(key) || { timestamps: [] };

  const active = existing.timestamps.filter((ts) => ts > windowStart);

  if (active.length >= options.limit) {
    const oldest = active[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + options.windowMs - now) / 1000)
    );
    buckets.set(key, { timestamps: active });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  active.push(now);
  buckets.set(key, { timestamps: active });

  return {
    allowed: true,
    remaining: Math.max(0, options.limit - active.length),
    retryAfterSeconds: 0,
  };
}
