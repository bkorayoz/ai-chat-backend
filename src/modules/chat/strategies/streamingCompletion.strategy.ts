import pino from 'pino';
import { AiProvider, StreamHandlers } from '@/infrastructure/ai/aiProvider';
import { CompletionExecutionContext, CompletionStrategyResult } from '../chat.types';
import { CompletionStrategy } from './completion.strategy';

export class StreamingCompletionStrategy implements CompletionStrategy {
  constructor(
    private readonly aiProvider: AiProvider,
    private readonly logger: pino.Logger,
  ) {}

  async execute(context: CompletionExecutionContext): Promise<CompletionStrategyResult> {
    const { req, res, messages, featureFlags } = context;

    // Set SSE headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    let clientDisconnected = false;
    req.on('close', () => {
      clientDisconnected = true;
      this.logger.debug({ chatId: context.chatId }, 'Client disconnected during streaming');
    });

    const sendEvent = (event: string, data: unknown): void => {
      if (clientDisconnected) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    const handlers: StreamHandlers = {
      onStart: () => sendEvent('start', { chatId: context.chatId }),
      onThinking: (thought) => sendEvent('thinking', { content: thought }),
      onChunk: (content) => sendEvent('chunk', { content }),
      onToolExecution: (record) => sendEvent('tool_execution', record),
      onDone: (content) => sendEvent('done', { content }),
      onError: (error) => sendEvent('error', { message: error.message }),
    };

    try {
      const result = await this.aiProvider.streamCompletion(
        {
          messages,
          toolsEnabled: featureFlags.AI_TOOLS_ENABLED,
        },
        handlers,
      );

      // End the SSE stream
      if (!clientDisconnected) {
        res.end();
      }

      return {
        assistantMessage: result.content,
        toolExecutions: result.toolExecutions,
      };
    } catch (err) {
      this.logger.error({ err, chatId: context.chatId }, 'Streaming completion failed');
      if (!clientDisconnected) {
        sendEvent('error', { message: 'An error occurred during streaming' });
        res.end();
      }
      throw err;
    }
  }
}
