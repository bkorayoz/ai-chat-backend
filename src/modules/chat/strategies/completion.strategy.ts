import { CompletionExecutionContext, CompletionStrategyResult } from '../chat.types';

export interface CompletionStrategy {
  execute(context: CompletionExecutionContext): Promise<CompletionStrategyResult>;
}
