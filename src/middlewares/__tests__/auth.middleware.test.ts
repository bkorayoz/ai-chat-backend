import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authMiddleware } from '../auth.middleware';
import { UnauthorizedError } from '@/core/errors';

const JWT_SECRET = 'test-secret';

function createMockReq(authHeader?: string): Partial<Request> {
  return {
    headers: authHeader ? { authorization: authHeader } : {},
    logger: { child: vi.fn().mockReturnThis(), info: vi.fn(), warn: vi.fn(), debug: vi.fn() } as any,
  };
}

describe('authMiddleware', () => {
  beforeEach(() => {
    vi.stubEnv('JWT_SECRET', JWT_SECRET);
  });

  it('should attach user on valid token', () => {
    const token = jwt.sign(
      { sub: 'user-1', email: 'test@test.com', role: 'user' },
      JWT_SECRET,
    );
    const req = createMockReq(`Bearer ${token}`) as Request;
    const next = vi.fn();

    authMiddleware(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({
      id: 'user-1',
      email: 'test@test.com',
      role: 'user',
    });
  });

  it('should call next with UnauthorizedError on missing header', () => {
    const req = createMockReq() as Request;
    const next = vi.fn();

    authMiddleware(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it('should call next with UnauthorizedError on invalid token', () => {
    const req = createMockReq('Bearer invalid-token') as Request;
    const next = vi.fn();

    authMiddleware(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it('should call next with UnauthorizedError on expired token', () => {
    const token = jwt.sign(
      { sub: 'user-1', email: 'test@test.com', role: 'user' },
      JWT_SECRET,
      { expiresIn: '-1s' },
    );
    const req = createMockReq(`Bearer ${token}`) as Request;
    const next = vi.fn();

    authMiddleware(req, {} as Response, next);

    const error = next.mock.calls[0][0] as UnauthorizedError;
    expect(error).toBeInstanceOf(UnauthorizedError);
    expect(error.message).toBe('Token has expired');
  });

  it('should reject non-Bearer scheme', () => {
    const req = createMockReq('Basic dXNlcjpwYXNz') as Request;
    const next = vi.fn();

    authMiddleware(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });
});
