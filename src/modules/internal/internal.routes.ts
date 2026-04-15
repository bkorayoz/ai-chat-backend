import { Router } from 'express';
import { requireAdminMiddleware } from '@/middlewares/requireAdmin.middleware';
import { InternalController } from './internal.controller';

export function createInternalRoutes(controller: InternalController): Router {
  const router = Router();

  router.post('/reload', requireAdminMiddleware, controller.reloadFeatureFlags);

  return router;
}
