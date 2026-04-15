import { Request, Response, NextFunction } from 'express';
import { ClientType } from '@/core/types';

const VALID_CLIENT_TYPES: ClientType[] = ['web', 'mobile', 'desktop'];

export function clientTypeMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const header = (req.headers['x-client-type'] as string)?.toLowerCase();

  req.clientType = VALID_CLIENT_TYPES.includes(header as ClientType)
    ? (header as ClientType)
    : 'unknown';

  next();
}
