import pino from 'pino';
import { FeatureFlagSnapshot } from '@/config/featureFlag.types';
import { ChatRepository } from '../chat.repository';
import { HistoryStrategy } from './history.strategy';
import { FullHistoryStrategy } from './fullHistory.strategy';
import { TruncatedHistoryStrategy } from './truncatedHistory.strategy';

export class HistoryStrategyFactory {
  constructor(
    private readonly chatRepository: ChatRepository,
    private readonly logger: pino.Logger,
  ) {}

  create(featureFlags: FeatureFlagSnapshot): HistoryStrategy {
    if (featureFlags.CHAT_HISTORY_ENABLED) {
      this.logger.debug('Using FullHistoryStrategy');
      return new FullHistoryStrategy(this.chatRepository);
    }

    this.logger.debug('Using TruncatedHistoryStrategy');
    return new TruncatedHistoryStrategy(this.chatRepository);
  }
}
