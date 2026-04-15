import { Request, Response, NextFunction } from 'express';
import { env } from '@/config/env';
import { UnauthorizedError } from '@/core/errors';

export function appCheckMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const token = req.headers['x-firebase-app-check'] as string | undefined;

  if (!token) {
    next(new UnauthorizedError('Missing app check token'));
    return;
  }

  if (token !== env.MOCK_APP_CHECK_TOKEN) {
    req.logger.debug('Invalid app check token received');
    next(new UnauthorizedError('Invalid app check token'));
    return;
  }

  req.logger.debug('App check validated');
  next();
}
