import { describe, it, expect, vi } from 'vitest';
import { HistoryStrategyFactory } from '../historyStrategyFactory';
import { FullHistoryStrategy } from '../fullHistory.strategy';
import { TruncatedHistoryStrategy } from '../truncatedHistory.strategy';
import { FEATURE_FLAG_DEFAULTS } from '@/config/featureFlag.defaults';
import { FeatureFlagSnapshot } from '@/config/featureFlag.types';

describe('HistoryStrategyFactory', () => {
  const mockRepository = {} as any;
  const mockLogger = { debug: vi.fn() } as any;
  const factory = new HistoryStrategyFactory(mockRepository, mockLogger);

  it('should return FullHistoryStrategy when CHAT_HISTORY_ENABLED=true', () => {
    const flags: FeatureFlagSnapshot = {
      ...FEATURE_FLAG_DEFAULTS,
      CHAT_HISTORY_ENABLED: true,
    };

    const strategy = factory.create(flags);
    expect(strategy).toBeInstanceOf(FullHistoryStrategy);
  });

  it('should return TruncatedHistoryStrategy when CHAT_HISTORY_ENABLED=false', () => {
    const flags: FeatureFlagSnapshot = {
      ...FEATURE_FLAG_DEFAULTS,
      CHAT_HISTORY_ENABLED: false,
    };

    const strategy = factory.create(flags);
    expect(strategy).toBeInstanceOf(TruncatedHistoryStrategy);
  });
});
