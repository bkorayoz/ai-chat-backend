import { createLogger } from '@/core/logger';
import { FeatureFlagService } from '@/config/featureFlags';
import { prisma } from '@/infrastructure/db/prismaClient';
import { VercelAiProvider } from '@/infrastructure/ai/vercelAiProvider';
import { MockAiProvider } from '@/infrastructure/ai/mockAiProvider';
import { env } from '@/config/env';
import type { AiProvider } from '@/infrastructure/ai/aiProvider';
import { ChatRepository } from '@/modules/chat/chat.repository';
import { ChatService } from '@/modules/chat/chat.service';
import { ChatController } from '@/modules/chat/chat.controller';
import { CompletionStrategyFactory } from '@/modules/chat/strategies/completionStrategyFactory';
import { HistoryStrategyFactory } from '@/modules/chat/strategies/historyStrategyFactory';
import { InternalController } from '@/modules/internal/internal.controller';

/**
 * Composition root — all dependencies are wired here via manual constructor injection.
 * No DI framework, no magic decorators — just explicit, traceable constructor calls.
 */
function createContainer() {
  // Singletons
  const featureFlagService = FeatureFlagService.getInstance();

  // Loggers
  const chatLogger = createLogger('ChatService');
  const aiLogger = createLogger('AiProvider');
  const completionLogger = createLogger('CompletionStrategy');
  const historyLogger = createLogger('HistoryStrategy');

  // Infrastructure
  const aiProvider: AiProvider =
    env.LLM_PROVIDER === 'mock'
      ? new MockAiProvider(aiLogger)
      : new VercelAiProvider(aiLogger, {
          provider: env.LLM_PROVIDER,
          model: env.LLM_MODEL ?? (env.LLM_PROVIDER === 'openai' ? 'gpt-5.4-nano' : env.OLLAMA_MODEL),
          temperature: env.LLM_TEMPERATURE,
          maxTokens: env.LLM_MAX_TOKENS,
          openaiApiKey: env.OPENAI_API_KEY,
          ollamaBaseUrl: env.OLLAMA_BASE_URL,
        });

  // Repositories
  const chatRepository = new ChatRepository(prisma);

  // Factories
  const completionStrategyFactory = new CompletionStrategyFactory(aiProvider, completionLogger);
  const historyStrategyFactory = new HistoryStrategyFactory(chatRepository, historyLogger);

  // Services
  const chatService = new ChatService(
    chatRepository,
    completionStrategyFactory,
    historyStrategyFactory,
    chatLogger,
  );

  // Controllers
  const chatController = new ChatController(chatService);
  const internalController = new InternalController(featureFlagService);

  return {
    featureFlagService,
    chatController,
    internalController,
  };
}

export const container = createContainer();
