import { HistoryExecutionContext, HistoryResult } from '../chat.types';

export interface HistoryStrategy {
  getMessages(context: HistoryExecutionContext): Promise<HistoryResult>;
}
