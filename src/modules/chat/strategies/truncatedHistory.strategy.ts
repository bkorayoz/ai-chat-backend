import { ChatRepository } from '../chat.repository';
import { HistoryExecutionContext, HistoryResult } from '../chat.types';
import { HistoryStrategy } from './history.strategy';

export class TruncatedHistoryStrategy implements HistoryStrategy {
  constructor(private readonly chatRepository: ChatRepository) {}

  async getMessages(context: HistoryExecutionContext): Promise<HistoryResult> {
    const limit = context.featureFlags.HISTORY_FALLBACK_LIMIT;

    const messages = await this.chatRepository.findRecentMessagesByChat(
      context.chatId,
      limit,
    );

    return {
      messages: messages.map((m) => ({
        id: m.id,
        chatId: m.chatId,
        role: m.role,
        content: m.content,
        createdAt: m.createdAt.toISOString(),
      })),
      pagination: {
        limit,
        hasMore: false,
        nextCursor: null,
      },
    };
  }
}
