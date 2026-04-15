import { Request, Response, NextFunction } from 'express';
import { FeatureFlagService } from '@/config/featureFlags';

export function featureFlagSnapshotMiddleware(req: Request, _res: Response, next: NextFunction): void {
  // Attach an immutable snapshot — the request uses whatever flags were active
  // when it arrived, even if flags are reloaded mid-request
  req.featureFlags = FeatureFlagService.getInstance().getAll();
  next();
}
