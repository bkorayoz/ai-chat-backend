import { describe, it, expect, vi } from 'vitest';
import { MockAiProvider } from '../mockAiProvider';

describe('MockAiProvider', () => {
  const mockLogger = {
    debug: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  } as any;

  const provider = new MockAiProvider(mockLogger);

  describe('generateCompletion', () => {
    it('should return a response for a regular message', async () => {
      const result = await provider.generateCompletion({
        messages: [{ role: 'user', content: 'Hello' }],
        toolsEnabled: false,
      });

      expect(result.content).toBeTruthy();
      expect(result.toolExecutions).toBeUndefined();
    });

    it('should use weather tool when toolsEnabled and message mentions weather', async () => {
      const result = await provider.generateCompletion({
        messages: [{ role: 'user', content: 'What is the weather in Istanbul?' }],
        toolsEnabled: true,
      });

      expect(result.content).toContain('Istanbul');
      expect(result.content).toContain('22');
      expect(result.toolExecutions).toHaveLength(1);
      expect(result.toolExecutions![0].toolName).toBe('getCurrentWeather');
    });

    it('should NOT use tools when toolsEnabled is false even if weather is mentioned', async () => {
      const result = await provider.generateCompletion({
        messages: [{ role: 'user', content: 'What is the weather?' }],
        toolsEnabled: false,
      });

      expect(result.toolExecutions).toBeUndefined();
    });
  });

  describe('streamCompletion', () => {
    it('should emit events in correct order', async () => {
      const events: string[] = [];
      const handlers = {
        onStart: () => events.push('start'),
        onThinking: () => events.push('thinking'),
        onChunk: () => events.push('chunk'),
        onToolExecution: () => events.push('tool_execution'),
        onDone: () => events.push('done'),
        onError: () => events.push('error'),
      };

      await provider.streamCompletion(
        { messages: [{ role: 'user', content: 'Hi' }], toolsEnabled: false },
        handlers,
      );

      expect(events[0]).toBe('start');
      expect(events[1]).toBe('thinking');
      expect(events[events.length - 1]).toBe('done');
      expect(events.filter((e) => e === 'chunk').length).toBeGreaterThan(0);
    });

    it('should emit tool_execution event when tools are enabled', async () => {
      const events: string[] = [];
      const handlers = {
        onStart: () => events.push('start'),
        onThinking: () => events.push('thinking'),
        onChunk: () => events.push('chunk'),
        onToolExecution: () => events.push('tool_execution'),
        onDone: () => events.push('done'),
        onError: () => events.push('error'),
      };

      await provider.streamCompletion(
        { messages: [{ role: 'user', content: 'Weather in London?' }], toolsEnabled: true },
        handlers,
      );

      expect(events).toContain('tool_execution');
    });
  });
});
