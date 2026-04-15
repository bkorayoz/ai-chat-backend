import { Request, Response, NextFunction } from 'express';
import { FeatureFlagService } from '@/config/featureFlags';

export class InternalController {
  constructor(private readonly featureFlagService: FeatureFlagService) {}

  reloadFeatureFlags = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      this.featureFlagService.reload();

      req.logger.info('Feature flags reloaded by admin');

      res.json({
        data: {
          reloaded: true,
          flags: this.featureFlagService.getAll(),
        },
      });
    } catch (err) {
      next(err);
    }
  };
}
