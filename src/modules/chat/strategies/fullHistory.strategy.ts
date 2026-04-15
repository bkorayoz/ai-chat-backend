import { ChatRepository } from '../chat.repository';
import { HistoryExecutionContext, HistoryResult } from '../chat.types';
import { HistoryStrategy } from './history.strategy';

export class FullHistoryStrategy implements HistoryStrategy {
  constructor(private readonly chatRepository: ChatRepository) {}

  async getMessages(context: HistoryExecutionContext): Promise<HistoryResult> {
    const limit = Math.min(context.requestedLimit, context.featureFlags.PAGINATION_LIMIT);

    const result = await this.chatRepository.findMessagesByChat({
      chatId: context.chatId,
      cursor: context.cursor,
      limit,
    });

    return {
      messages: result.messages.map((m) => ({
        id: m.id,
        chatId: m.chatId,
        role: m.role,
        content: m.content,
        createdAt: m.createdAt.toISOString(),
      })),
      pagination: result.pagination,
    };
  }
}
