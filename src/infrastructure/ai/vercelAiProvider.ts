import { generateText, streamText, tool, stepCountIs, jsonSchema } from 'ai';
import type { LanguageModel, ModelMessage } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import type pino from 'pino';

import type {
  AiProvider,
  CompletionInput,
  CompletionOutput,
  StreamCompletionInput,
  StreamHandlers,
  ToolExecutionRecord,
} from './aiProvider';
import { getCurrentWeather } from './tools/weatherTool';
import { AppError } from '@/core/errors';

export interface VercelAiProviderConfig {
  provider: 'openai' | 'ollama' | 'mock';
  model: string;
  temperature: number;
  maxTokens: number;
  openaiApiKey?: string;
  ollamaBaseUrl?: string;
}

export class VercelAiProvider implements AiProvider {
  private readonly model: LanguageModel;

  constructor(
    private readonly logger: pino.Logger,
    private readonly config: VercelAiProviderConfig,
  ) {
    this.model = this.createLanguageModel();
    this.logger.info(
      { provider: config.provider, model: config.model },
      'VercelAiProvider initialized',
    );
  }

  private createLanguageModel(): LanguageModel {
    if (this.config.provider === 'openai') {
      const openai = createOpenAI({ apiKey: this.config.openaiApiKey });
      return openai(this.config.model);
    }

    // Ollama exposes an OpenAI-compatible API at /v1
    const ollama = createOpenAI({
      baseURL: `${this.config.ollamaBaseUrl}/v1`,
      apiKey: 'ollama', // Ollama doesn't require a real key
    });
    return ollama(this.config.model);
  }

  private mapMessages(messages: Array<{ role: string; content: string }>): ModelMessage[] {
    return messages.map((msg) => ({
      role: msg.role as 'user' | 'assistant' | 'system',
      content: msg.content,
    }));
  }

  private buildTools() {
    return {
      getCurrentWeather: tool({
        description: 'Get the current weather for a given city',
        inputSchema: jsonSchema<{ city: string }>({
          type: 'object',
          properties: {
            city: { type: 'string', description: 'The city name' },
          },
          required: ['city'],
        }),
        execute: async ({ city }) => getCurrentWeather(city),
      }),
    };
  }

  async generateCompletion(input: CompletionInput): Promise<CompletionOutput> {
    const startTime = Date.now();

    try {
      const result = await generateText({
        model: this.model,
        messages: this.mapMessages(input.messages),
        tools: input.toolsEnabled ? this.buildTools() : undefined,
        maxOutputTokens: this.config.maxTokens,
        temperature: this.config.temperature,
        stopWhen: input.toolsEnabled ? stepCountIs(3) : undefined,
      });

      const toolExecutions: ToolExecutionRecord[] = [];
      for (const step of result.steps) {
        for (const toolResult of step.toolResults) {
          toolExecutions.push({
            toolName: toolResult.toolName,
            input: toolResult.input as Record<string, unknown>,
            output: toolResult.output as Record<string, unknown>,
          });
        }
      }

      const latency = Date.now() - startTime;
      this.logger.info(
        {
          provider: this.config.provider,
          model: this.config.model,
          latency,
          toolExecutions: toolExecutions.length,
        },
        'generateCompletion completed',
      );

      return {
        content: result.text,
        toolExecutions: toolExecutions.length > 0 ? toolExecutions : undefined,
      };
    } catch (error) {
      const latency = Date.now() - startTime;
      this.logger.error(
        { provider: this.config.provider, model: this.config.model, latency, error },
        'generateCompletion failed',
      );
      throw this.wrapError(error);
    }
  }

  async streamCompletion(
    input: StreamCompletionInput,
    handlers: StreamHandlers,
  ): Promise<CompletionOutput> {
    const startTime = Date.now();

    try {
      const result = streamText({
        model: this.model,
        messages: this.mapMessages(input.messages),
        tools: input.toolsEnabled ? this.buildTools() : undefined,
        maxOutputTokens: this.config.maxTokens,
        temperature: this.config.temperature,
        stopWhen: input.toolsEnabled ? stepCountIs(3) : undefined,
      });

      handlers.onStart();

      let fullContent = '';
      const toolExecutions: ToolExecutionRecord[] = [];

      for await (const event of result.fullStream) {
        switch (event.type) {
          case 'text-delta':
            handlers.onChunk(event.text);
            fullContent += event.text;
            break;

          case 'tool-call':
            handlers.onThinking(`Calling ${event.toolName}...`);
            break;

          case 'tool-result':
            {
              const record: ToolExecutionRecord = {
                toolName: event.toolName,
                input: event.input as Record<string, unknown>,
                output: event.output as Record<string, unknown>,
              };
              toolExecutions.push(record);
              handlers.onToolExecution(record);
            }
            break;

          case 'error':
            handlers.onError(
              event.error instanceof Error ? event.error : new Error(String(event.error)),
            );
            break;
        }
      }

      handlers.onDone(fullContent);

      const latency = Date.now() - startTime;
      this.logger.info(
        {
          provider: this.config.provider,
          model: this.config.model,
          latency,
          toolExecutions: toolExecutions.length,
        },
        'streamCompletion completed',
      );

      return {
        content: fullContent,
        toolExecutions: toolExecutions.length > 0 ? toolExecutions : undefined,
      };
    } catch (error) {
      const latency = Date.now() - startTime;
      this.logger.error(
        { provider: this.config.provider, model: this.config.model, latency, error },
        'streamCompletion failed',
      );
      handlers.onError(error instanceof Error ? error : new Error(String(error)));
      throw this.wrapError(error);
    }
  }

  private wrapError(error: unknown): AppError {
    const message = error instanceof Error ? error.message : 'Unknown LLM provider error';
    return new AppError(
      `LLM provider error: ${message}`,
      502,
      'LLM_PROVIDER_ERROR',
    );
  }
}
