import { FeatureFlagSchema } from './featureFlag.types';

export const FEATURE_FLAG_DEFAULTS: FeatureFlagSchema = {
  STREAMING_ENABLED: true,
  PAGINATION_LIMIT: 20,
  AI_TOOLS_ENABLED: false,
  CHAT_HISTORY_ENABLED: true,
  RATE_LIMIT_PER_MINUTE: 60,
  HISTORY_FALLBACK_LIMIT: 10,
};
