import { PrismaClient, Chat, Message, Prisma } from '@prisma/client';
import { PaginationMeta } from '@/core/types';

export interface ChatWithPreview extends Chat {
  messages: Message[];
}

export interface PaginatedChatsResult {
  chats: ChatWithPreview[];
  pagination: PaginationMeta;
}

export interface PaginatedMessagesResult {
  messages: Message[];
  pagination: PaginationMeta;
}

export class ChatRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findChatsByUser(params: {
    userId: string;
    cursor?: string;
    limit: number;
  }): Promise<PaginatedChatsResult> {
    const { userId, cursor, limit } = params;

    const where: Prisma.ChatWhereInput = { userId };
    if (cursor) {
      where.id = { lt: cursor };
    }

    const chats = await this.prisma.chat.findMany({
      where,
      orderBy: { lastMessageAt: 'desc' },
      take: limit + 1,
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    const hasMore = chats.length > limit;
    const data = hasMore ? chats.slice(0, limit) : chats;

    return {
      chats: data,
      pagination: {
        limit,
        hasMore,
        nextCursor: hasMore ? data[data.length - 1].id : null,
      },
    };
  }

  async findChatByIdAndUser(chatId: string, userId: string): Promise<Chat | null> {
    return this.prisma.chat.findFirst({
      where: { id: chatId, userId },
    });
  }

  async findMessagesByChat(params: {
    chatId: string;
    cursor?: string;
    limit: number;
  }): Promise<PaginatedMessagesResult> {
    const { chatId, cursor, limit } = params;

    const where: Prisma.MessageWhereInput = { chatId };
    if (cursor) {
      where.id = { gt: cursor };
    }

    const messages = await this.prisma.message.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      take: limit + 1,
    });

    const hasMore = messages.length > limit;
    const data = hasMore ? messages.slice(0, limit) : messages;

    return {
      messages: data,
      pagination: {
        limit,
        hasMore,
        nextCursor: hasMore ? data[data.length - 1].id : null,
      },
    };
  }

  async findRecentMessagesByChat(chatId: string, limit: number): Promise<Message[]> {
    const messages = await this.prisma.message.findMany({
      where: { chatId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    // Return in chronological order
    return messages.reverse();
  }

  async createChat(params: { userId: string; title?: string }): Promise<Chat> {
    return this.prisma.chat.create({
      data: {
        userId: params.userId,
        title: params.title,
      },
    });
  }

  async createMessageAndTouchChat(params: {
    chatId: string;
    role: 'user' | 'assistant';
    content: string;
    metadata?: Prisma.InputJsonValue;
  }): Promise<Message> {
    const { chatId, role, content, metadata } = params;
    const now = new Date();

    // Atomic transaction: create message + update lastMessageAt
    const [message] = await this.prisma.$transaction([
      this.prisma.message.create({
        data: {
          chatId,
          role,
          content,
          metadata,
          createdAt: now,
        },
      }),
      this.prisma.chat.update({
        where: { id: chatId },
        data: { lastMessageAt: now },
      }),
    ]);

    return message;
  }

  async updateChatTitle(chatId: string, title: string): Promise<Chat> {
    return this.prisma.chat.update({
      where: { id: chatId },
      data: { title },
    });
  }
}
