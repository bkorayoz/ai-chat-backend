import { Request, Response } from 'express';
import { FeatureFlagSnapshot } from '@/config/featureFlag.types';
import { ClientType, PaginationMeta } from '@/core/types';
import { ToolExecutionRecord } from '@/infrastructure/ai/aiProvider';

// DTOs

export interface LastMessagePreview {
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface ChatListItemDto {
  id: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string;
  lastMessagePreview: LastMessagePreview | null;
}

export interface ChatListResponseDto {
  data: ChatListItemDto[];
  pagination: PaginationMeta;
}

export interface MessageDto {
  id: string;
  chatId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface ChatHistoryResponseDto {
  data: MessageDto[];
  pagination: PaginationMeta;
  meta: {
    historyMode: 'full' | 'truncated';
  };
}

export interface CompletionResponseDto {
  data: {
    message: {
      role: 'assistant';
      content: string;
    };
    toolsUsed: ToolExecutionRecord[];
  };
  meta: {
    responseMode: 'json' | 'streaming';
  };
}

// Service inputs

export interface ListChatsInput {
  userId: string;
  cursor?: string;
  limit: number;
  featureFlags: FeatureFlagSnapshot;
}

export interface GetHistoryInput {
  chatId: string;
  userId: string;
  cursor?: string;
  limit: number;
  featureFlags: FeatureFlagSnapshot;
}

export interface CompleteChatInput {
  chatId: string;
  userId: string;
  message: string;
  featureFlags: FeatureFlagSnapshot;
  clientType: ClientType;
  req: Request;
  res: Response;
}

// Strategy contexts

export interface CompletionExecutionContext {
  req: Request;
  res: Response;
  chatId: string;
  userId: string;
  messages: Array<{ role: string; content: string }>;
  featureFlags: FeatureFlagSnapshot;
  clientType: ClientType;
}

export interface CompletionStrategyResult {
  assistantMessage: string;
  toolExecutions?: ToolExecutionRecord[];
}

export interface HistoryExecutionContext {
  chatId: string;
  userId: string;
  cursor?: string;
  requestedLimit: number;
  featureFlags: FeatureFlagSnapshot;
}

export interface HistoryResult {
  messages: MessageDto[];
  pagination: PaginationMeta;
}
