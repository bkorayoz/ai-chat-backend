import { ClientType, UserPayload } from '@/core/types';
import { FeatureFlagSnapshot } from '@/config/featureFlag.types';
import pino from 'pino';

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      user: UserPayload;
      featureFlags: FeatureFlagSnapshot;
      clientType: ClientType;
      logger: pino.Logger;
    }
  }
}
