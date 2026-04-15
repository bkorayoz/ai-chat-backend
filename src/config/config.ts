export { env } from './env';
export { FeatureFlagService } from './featureFlags';
export { FEATURE_FLAG_DEFAULTS } from './featureFlag.defaults';
export type { FeatureFlagSchema, FeatureFlagSnapshot, FeatureFlagKey } from './featureFlag.types';

export const APP_CONSTANTS = {
  MAX_MESSAGE_LENGTH: 4000,
  CONTEXT_WINDOW_SIZE: 20,
  DEFAULT_PAGE_LIMIT: 20,
} as const;
