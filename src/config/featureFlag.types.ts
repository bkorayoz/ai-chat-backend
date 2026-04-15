export interface FeatureFlagSchema {
  STREAMING_ENABLED: boolean;
  PAGINATION_LIMIT: number;
  AI_TOOLS_ENABLED: boolean;
  CHAT_HISTORY_ENABLED: boolean;
  RATE_LIMIT_PER_MINUTE: number;
  HISTORY_FALLBACK_LIMIT: number;
}

export type FeatureFlagSnapshot = Readonly<FeatureFlagSchema>;

export type FeatureFlagKey = keyof FeatureFlagSchema;
