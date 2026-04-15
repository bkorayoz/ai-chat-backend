import pino from 'pino';
import { APP_CONSTANTS } from '@/config/config';
import { NotFoundError } from '@/core/errors';
import { truncateString } from '@/core/utils';
import { ChatRepository } from './chat.repository';
import {
  ChatHistoryResponseDto,
  ChatListItemDto,
  ChatListResponseDto,
  CompleteChatInput,
  CompletionResponseDto,
  CompletionStrategyResult,
  GetHistoryInput,
  ListChatsInput,
} from './chat.types';
import { CompletionStrategyFactory } from './strategies/completionStrategyFactory';
import { HistoryStrategyFactory } from './strategies/historyStrategyFactory';

export class ChatService {
  constructor(
    private readonly chatRepository: ChatRepository,
    private readonly completionStrategyFactory: CompletionStrategyFactory,
    private readonly historyStrategyFactory: HistoryStrategyFactory,
    private readonly logger: pino.Logger,
  ) {}

  async listChats(input: ListChatsInput): Promise<ChatListResponseDto> {
    const effectiveLimit = Math.min(
      input.limit || APP_CONSTANTS.DEFAULT_PAGE_LIMIT,
      input.featureFlags.PAGINATION_LIMIT,
    );

    const result = await this.chatRepository.findChatsByUser({
      userId: input.userId,
      cursor: input.cursor,
      limit: effectiveLimit,
    });

    const data: ChatListItemDto[] = result.chats.map((chat) => {
      const lastMessage = chat.messages[0] || null;

      return {
        id: chat.id,
        title: chat.title,
        createdAt: chat.createdAt.toISOString(),
        updatedAt: chat.updatedAt.toISOString(),
        lastMessageAt: chat.lastMessageAt.toISOString(),
        lastMessagePreview: lastMessage
          ? {
              role: lastMessage.role as 'user' | 'assistant',
              content: truncateString(lastMessage.content, 100),
              createdAt: lastMessage.createdAt.toISOString(),
            }
          : null,
      };
    });

    return { data, pagination: result.pagination };
  }

  async getChatHistory(input: GetHistoryInput): Promise<ChatHistoryResponseDto> {
    // Verify ownership
    const chat = await this.chatRepository.findChatByIdAndUser(input.chatId, input.userId);
    if (!chat) {
      throw new NotFoundError('Chat not found');
    }

    const strategy = this.historyStrategyFactory.create(input.featureFlags);
    const historyMode = input.featureFlags.CHAT_HISTORY_ENABLED ? 'full' : 'truncated';

    const result = await strategy.getMessages({
      chatId: input.chatId,
      userId: input.userId,
      cursor: input.cursor,
      requestedLimit: input.limit || APP_CONSTANTS.DEFAULT_PAGE_LIMIT,
      featureFlags: input.featureFlags,
    });

    return {
      data: result.messages,
      pagination: result.pagination,
      meta: { historyMode },
    };
  }

  async completeChat(input: CompleteChatInput): Promise<CompletionStrategyResult> {
    const { chatId, userId, message, featureFlags, clientType, req, res } = input;

    // 1. Verify ownership
    const chat = await this.chatRepository.findChatByIdAndUser(chatId, userId);
    if (!chat) {
      throw new NotFoundError('Chat not found');
    }

    // 2. Save user message
    await this.chatRepository.createMessageAndTouchChat({
      chatId,
      role: 'user',
      content: message,
    });

    // 3. Load recent context for AI
    const recentMessages = await this.chatRepository.findRecentMessagesByChat(
      chatId,
      APP_CONSTANTS.CONTEXT_WINDOW_SIZE,
    );

    const contextMessages = recentMessages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    // 4. Select and execute completion strategy
    const strategy = this.completionStrategyFactory.create(featureFlags);

    const result = await strategy.execute({
      req,
      res,
      chatId,
      userId,
      messages: contextMessages,
      featureFlags,
      clientType,
    });

    // 5. Save assistant message
    await this.chatRepository.createMessageAndTouchChat({
      chatId,
      role: 'assistant',
      content: result.assistantMessage,
      metadata: result.toolExecutions
        ? JSON.parse(JSON.stringify({ toolExecutions: result.toolExecutions }))
        : undefined,
    });

    this.logger.debug(
      { chatId, toolsUsed: result.toolExecutions?.length ?? 0 },
      'Completion finished',
    );

    return result;
  }
}
