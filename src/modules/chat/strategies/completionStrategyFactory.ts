import pino from 'pino';
import { FeatureFlagSnapshot } from '@/config/featureFlag.types';
import { AiProvider } from '@/infrastructure/ai/aiProvider';
import { CompletionStrategy } from './completion.strategy';
import { StreamingCompletionStrategy } from './streamingCompletion.strategy';
import { JsonCompletionStrategy } from './jsonCompletion.strategy';

export class CompletionStrategyFactory {
  constructor(
    private readonly aiProvider: AiProvider,
    private readonly logger: pino.Logger,
  ) {}

  create(featureFlags: FeatureFlagSnapshot): CompletionStrategy {
    if (featureFlags.STREAMING_ENABLED) {
      this.logger.debug('Using StreamingCompletionStrategy');
      return new StreamingCompletionStrategy(this.aiProvider, this.logger);
    }

    this.logger.debug('Using JsonCompletionStrategy');
    return new JsonCompletionStrategy(this.aiProvider, this.logger);
  }
}
