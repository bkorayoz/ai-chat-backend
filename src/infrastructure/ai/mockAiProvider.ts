import pino from 'pino';
import { sleep } from '@/core/utils';
import {
  AiProvider,
  CompletionInput,
  CompletionOutput,
  StreamCompletionInput,
  StreamHandlers,
  ToolExecutionRecord,
} from './aiProvider';
import { getCurrentWeather } from './tools/weatherTool';

export class MockAiProvider implements AiProvider {
  constructor(private readonly logger: pino.Logger) {}

  async generateCompletion(input: CompletionInput): Promise<CompletionOutput> {
    this.logger.debug({ messageCount: input.messages.length, toolsEnabled: input.toolsEnabled }, 'Generating completion');

    const lastMessage = input.messages[input.messages.length - 1];
    const toolExecutions: ToolExecutionRecord[] = [];

    // Check if tools should be invoked
    if (input.toolsEnabled && this.mentionsWeather(lastMessage?.content || '')) {
      const city = this.extractCity(lastMessage.content);
      const weather = getCurrentWeather(city);
      toolExecutions.push({
        toolName: 'getCurrentWeather',
        input: { city },
        output: weather as unknown as Record<string, unknown>,
      });

      return {
        content: `Based on the current weather data, ${weather.city} is ${weather.temperature}°C and ${weather.condition} with ${weather.humidity}% humidity.`,
        toolExecutions,
      };
    }

    const content = this.generateResponse(lastMessage?.content || '');
    return { content, toolExecutions: toolExecutions.length > 0 ? toolExecutions : undefined };
  }

  async streamCompletion(input: StreamCompletionInput, handlers: StreamHandlers): Promise<CompletionOutput> {
    this.logger.debug({ messageCount: input.messages.length, toolsEnabled: input.toolsEnabled }, 'Starting stream completion');

    const lastMessage = input.messages[input.messages.length - 1];
    const toolExecutions: ToolExecutionRecord[] = [];

    try {
      handlers.onStart();
      await sleep(100);

      handlers.onThinking('Analyzing your message...');
      await sleep(200);

      // Tool execution during streaming
      if (input.toolsEnabled && this.mentionsWeather(lastMessage?.content || '')) {
        const city = this.extractCity(lastMessage.content);
        const weather = getCurrentWeather(city);
        const toolRecord: ToolExecutionRecord = {
          toolName: 'getCurrentWeather',
          input: { city },
          output: weather as unknown as Record<string, unknown>,
        };
        toolExecutions.push(toolRecord);
        handlers.onToolExecution(toolRecord);
        await sleep(150);

        const response = `Based on the current weather data, ${weather.city} is ${weather.temperature}°C and ${weather.condition} with ${weather.humidity}% humidity.`;
        const words = response.split(' ');

        for (const word of words) {
          handlers.onChunk(word + ' ');
          await sleep(50);
        }

        handlers.onDone(response);
        return { content: response, toolExecutions };
      }

      const response = this.generateResponse(lastMessage?.content || '');
      const words = response.split(' ');

      for (const word of words) {
        handlers.onChunk(word + ' ');
        await sleep(50);
      }

      handlers.onDone(response);
      return { content: response, toolExecutions: undefined };
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      handlers.onError(error);
      throw error;
    }
  }

  private mentionsWeather(content: string): boolean {
    const lower = content.toLowerCase();
    return lower.includes('weather') || lower.includes('temperature') || lower.includes('forecast');
  }

  private extractCity(content: string): string {
    const knownCities = ['istanbul', 'london', 'new york', 'tokyo', 'paris', 'berlin'];
    const lower = content.toLowerCase();
    for (const city of knownCities) {
      if (lower.includes(city)) return city;
    }
    // Try to extract city after "in" or "for"
    const match = content.match(/(?:in|for)\s+([A-Z][a-zA-Z\s]+?)(?:\?|$|\.)/);
    return match?.[1]?.trim() || 'Unknown';
  }

  private generateResponse(userMessage: string): string {
    const lower = userMessage.toLowerCase();

    if (lower.includes('hello') || lower.includes('hi')) {
      return 'Hello! I\'m your AI assistant. How can I help you today?';
    }
    if (lower.includes('help')) {
      return 'I\'m here to help! You can ask me questions, request information, or just have a conversation. What would you like to know?';
    }
    if (lower.includes('thank')) {
      return 'You\'re welcome! Is there anything else I can help you with?';
    }

    return `I understand you're asking about: "${userMessage.slice(0, 100)}". As a mock AI provider, I can confirm your message was received and processed successfully. In a production environment, this would be handled by a real AI model.`;
  }
}
