import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '@/config/env';
import { UnauthorizedError } from '@/core/errors';
import { UserPayload } from '@/core/types';

interface JwtPayload {
  sub: string;
  email: string;
  role: 'user' | 'admin';
}

export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new UnauthorizedError('Missing or invalid authorization header'));
    return;
  }

  const token = authHeader.slice(7);

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;

    const user: UserPayload = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role || 'user',
    };

    req.user = user;
    req.logger = req.logger.child({ userId: user.id });

    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      next(new UnauthorizedError('Token has expired'));
      return;
    }
    next(new UnauthorizedError('Invalid token'));
  }
}
