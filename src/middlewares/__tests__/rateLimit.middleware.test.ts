import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { createRateLimiter } from '../rateLimit.middleware';
import { RateLimitExceededError } from '@/core/errors';

function createMockReqRes() {
  const headers: Record<string, string | number> = {};
  const req = {
    user: { id: 'test-user' },
    featureFlags: { RATE_LIMIT_PER_MINUTE: 3 },
    baseUrl: '/api',
    path: '/chats',
  } as unknown as Request;
  const res = {
    setHeader: vi.fn((key: string, val: string | number) => {
      headers[key] = val;
    }),
    getHeader: vi.fn((key: string) => headers[key]),
  } as unknown as Response;

  return { req, res, headers };
}

describe('createRateLimiter', () => {
  let rateLimiter: ReturnType<typeof createRateLimiter>;

  beforeEach(() => {
    rateLimiter = createRateLimiter();
  });

  it('should allow requests under the limit', () => {
    const { req, res } = createMockReqRes();
    const next = vi.fn();

    rateLimiter(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(res.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', 3);
    expect(res.setHeader).toHaveBeenCalledWith('X-RateLimit-Remaining', 2);
  });

  it('should block requests exceeding the limit with 429', () => {
    const { req, res } = createMockReqRes();
    const next = vi.fn();

    // Use up the limit
    for (let i = 0; i < 3; i++) {
      rateLimiter(req, res, vi.fn());
    }

    // This should be blocked
    rateLimiter(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(RateLimitExceededError));
  });

  it('should set rate limit headers on every response', () => {
    const { req, res } = createMockReqRes();
    const next = vi.fn();

    rateLimiter(req, res, next);

    expect(res.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', expect.any(Number));
    expect(res.setHeader).toHaveBeenCalledWith('X-RateLimit-Remaining', expect.any(Number));
    expect(res.setHeader).toHaveBeenCalledWith('X-RateLimit-Reset', expect.any(Number));
  });
});
