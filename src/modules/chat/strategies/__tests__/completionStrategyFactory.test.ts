import { describe, it, expect, vi } from 'vitest';
import { CompletionStrategyFactory } from '../completionStrategyFactory';
import { StreamingCompletionStrategy } from '../streamingCompletion.strategy';
import { JsonCompletionStrategy } from '../jsonCompletion.strategy';
import { FEATURE_FLAG_DEFAULTS } from '@/config/featureFlag.defaults';
import { FeatureFlagSnapshot } from '@/config/featureFlag.types';

describe('CompletionStrategyFactory', () => {
  const mockAiProvider = {} as any;
  const mockLogger = { debug: vi.fn() } as any;
  const factory = new CompletionStrategyFactory(mockAiProvider, mockLogger);

  it('should return StreamingCompletionStrategy when STREAMING_ENABLED=true', () => {
    const flags: FeatureFlagSnapshot = {
      ...FEATURE_FLAG_DEFAULTS,
      STREAMING_ENABLED: true,
    };

    const strategy = factory.create(flags);
    expect(strategy).toBeInstanceOf(StreamingCompletionStrategy);
  });

  it('should return JsonCompletionStrategy when STREAMING_ENABLED=false', () => {
    const flags: FeatureFlagSnapshot = {
      ...FEATURE_FLAG_DEFAULTS,
      STREAMING_ENABLED: false,
    };

    const strategy = factory.create(flags);
    expect(strategy).toBeInstanceOf(JsonCompletionStrategy);
  });
});
