import { Request, Response, NextFunction } from 'express';
import { generateRequestId } from '@/core/utils';
import { logger } from '@/core/logger';

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Reuse incoming request ID for distributed tracing, or generate a new one
  const requestId = (req.headers['x-request-id'] as string) || generateRequestId();

  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);

  // Create a child logger bound with requestId for this request
  req.logger = logger.child({ requestId });

  next();
}
