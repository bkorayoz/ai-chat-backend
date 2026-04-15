import { Request, Response, NextFunction } from 'express';
import { ForbiddenError } from '@/core/errors';

export function requireAdminMiddleware(req: Request, _res: Response, next: NextFunction): void {
  if (req.user.role !== 'admin') {
    next(new ForbiddenError('Admin access required'));
    return;
  }
  next();
}
