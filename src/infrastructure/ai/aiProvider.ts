export interface ToolExecutionRecord {
  toolName: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
}

export interface CompletionInput {
  messages: Array<{ role: string; content: string }>;
  toolsEnabled: boolean;
}

export interface CompletionOutput {
  content: string;
  toolExecutions?: ToolExecutionRecord[];
}

export interface StreamHandlers {
  onStart: () => void;
  onThinking: (thought: string) => void;
  onChunk: (content: string) => void;
  onToolExecution: (record: ToolExecutionRecord) => void;
  onDone: (content: string) => void;
  onError: (error: Error) => void;
}

export interface StreamCompletionInput extends CompletionInput {}

export interface AiProvider {
  generateCompletion(input: CompletionInput): Promise<CompletionOutput>;
  streamCompletion(input: StreamCompletionInput, handlers: StreamHandlers): Promise<CompletionOutput>;
}
