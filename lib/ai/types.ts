export type AIAuthor = "user" | "assistant" | "tool";

export interface AIMessage {
  role: AIAuthor;
  content: string;
  name?: string;
  toolCallId?: string;
  toolCalls?: AIToolCall[];
}

export interface AIConversationInput {
  conversationId: string;
  /** Only the latest user message is accepted from the client. */
  userMessage: string;
  purpose: string;
}

export interface AIRequestContext {
  /** Injected by the authenticated server session. Never accepted from model arguments. */
  actorPersonId: string;
  activeOrganisationId: string | null;
  purpose: string;
  conversationId: string;
  constitutionVersion: string;
}

export type AIToolRisk = "read" | "proposal" | "approval_gated" | "system_only";

export interface AIToolCall {
  id: string;
  name: string;
  input: unknown;
}

export interface AIProviderRequest {
  system: string;
  messages: AIMessage[];
  tools: Array<{
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
  }>;
}

export type AIProviderResult =
  | { kind: "message"; text: string }
  | { kind: "tool_calls"; calls: AIToolCall[] }
  | { kind: "error"; code: string; retryable: boolean };

export interface AIProviderAdapter {
  readonly providerName: string;
  complete(request: AIProviderRequest): Promise<AIProviderResult>;
}

export interface ToolApproval {
  reference: string;
  actionType: string;
  resourceId: string;
  contentHash: string;
}

export interface ToolExecutionContext extends AIRequestContext {
  approval?: ToolApproval;
}

export interface ToolExecutionResult {
  status: "success" | "rejected" | "needs_clarification" | "error";
  data?: unknown;
  message?: string;
  reasonCode?: string;
}

export interface AIToolDefinition<TInput = unknown> {
  name: string;
  description: string;
  risk: AIToolRisk;
  inputSchema: Record<string, unknown>;
  parseInput(value: unknown): TInput;
  execute(input: TInput, context: ToolExecutionContext): Promise<ToolExecutionResult>;
}
