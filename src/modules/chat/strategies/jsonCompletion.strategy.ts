import pino from 'pino';
import { AiProvider } from '@/infrastructure/ai/aiProvider';
import { CompletionExecutionContext, CompletionStrategyResult } from '../chat.types';
import { CompletionStrategy } from './completion.strategy';

export class JsonCompletionStrategy implements CompletionStrategy {
  constructor(
    private readonly aiProvider: AiProvider,
    private readonly logger: pino.Logger,
  ) {}

  async execute(context: CompletionExecutionContext): Promise<CompletionStrategyResult> {
    this.logger.debug({ chatId: context.chatId }, 'Executing JSON completion');

    const result = await this.aiProvider.generateCompletion({
      messages: context.messages,
      toolsEnabled: context.featureFlags.AI_TOOLS_ENABLED,
    });

    return {
      assistantMessage: result.content,
      toolExecutions: result.toolExecutions,
    };
  }
}
