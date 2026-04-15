import { Request, Response, NextFunction } from 'express';
import { RateLimitExceededError } from '@/core/errors';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// Periodically clean up expired entries (every 60s)
const cleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (now >= entry.resetAt) {
      store.delete(key);
    }
  }
}, 60_000);
cleanupInterval.unref();

export function createRateLimiter() {
  return (req: Request, res: Response, next: NextFunction): void => {
    const limit = req.featureFlags.RATE_LIMIT_PER_MINUTE;
    const key = `${req.user.id}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    const windowMs = 60_000;

    let entry = store.get(key);

    // Reset window if expired
    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      store.set(key, entry);
    }

    entry.count++;

    const remaining = Math.max(0, limit - entry.count);
    const resetSeconds = Math.ceil((entry.resetAt - now) / 1000);

    // Set rate limit headers on every response
    res.setHeader('X-RateLimit-Limit', limit);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', Math.ceil(entry.resetAt / 1000));

    if (entry.count > limit) {
      res.setHeader('Retry-After', resetSeconds);
      next(new RateLimitExceededError(resetSeconds));
      return;
    }

    next();
  };
}
