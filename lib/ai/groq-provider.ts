import type {
  AIMessage,
  AIProviderAdapter,
  AIProviderRequest,
  AIProviderResult,
} from "./types";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

type GroqToolCall = {
  id?: string;
  function?: { name?: string; arguments?: string };
};

type GroqResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
      tool_calls?: GroqToolCall[];
    };
  }>;
};

function toProviderMessages(system: string, messages: AIMessage[]) {
  return [
    { role: "system", content: system },
    ...messages.map((message) => {
      if (message.role === "tool") {
        return {
          role: "tool",
          tool_call_id: message.toolCallId,
          content: message.content,
        };
      }

      if (message.toolCalls?.length) {
        return {
          role: "assistant",
          content: message.content || null,
          tool_calls: message.toolCalls.map((call) => ({
            id: call.id,
            type: "function",
            function: {
              name: call.name,
              arguments: JSON.stringify(call.input),
            },
          })),
        };
      }

      return { role: message.role, content: message.content };
    }),
  ];
}

export class GroqProvider implements AIProviderAdapter {
  readonly providerName = "groq";

  async complete(request: AIProviderRequest): Promise<AIProviderResult> {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) return { kind: "error", code: "AI_PROVIDER_NOT_CONFIGURED", retryable: false };

    const tools = request.tools.map((tool) => ({
      type: "function",
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.inputSchema,
      },
    }));

    let response: Response;
    try {
      response = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: toProviderMessages(request.system, request.messages),
          ...(tools.length ? { tools, tool_choice: "auto" } : {}),
          max_completion_tokens: 2048,
        }),
        signal: AbortSignal.timeout(45_000),
        cache: "no-store",
      });
    } catch (cause) {
      console.error("[AURACLE_GROQ_PROVIDER_FAILURE]", {
        stage: "network_request",
        model: GROQ_MODEL,
        errorName: cause instanceof Error ? cause.name : "UnknownError",
        errorMessage: cause instanceof Error ? cause.message : String(cause),
      });
      return { kind: "error", code: "AI_PROVIDER_UNAVAILABLE", retryable: true };
    }

    if (!response.ok) {
      console.error("[AURACLE_GROQ_PROVIDER_FAILURE]", {
        stage: "http_response",
        model: GROQ_MODEL,
        status: response.status,
        requestId: response.headers.get("x-request-id") ?? response.headers.get("request-id"),
        retryAfter: response.headers.get("retry-after"),
      });
      return {
        kind: "error",
        code: response.status === 429 ? "AI_PROVIDER_RATE_LIMITED" : "AI_PROVIDER_REQUEST_FAILED",
        retryable: response.status === 429 || response.status >= 500,
      };
    }

    let payload: GroqResponse;
    try {
      payload = await response.json() as GroqResponse;
    } catch (cause) {
      console.error("[AURACLE_GROQ_PROVIDER_FAILURE]", {
        stage: "invalid_json_response",
        model: GROQ_MODEL,
        errorName: cause instanceof Error ? cause.name : "UnknownError",
      });
      return { kind: "error", code: "AI_PROVIDER_INVALID_RESPONSE", retryable: true };
    }

    const message = payload.choices?.[0]?.message;
    if (!message) {
      console.error("[AURACLE_GROQ_PROVIDER_FAILURE]", {
        stage: "empty_choices",
        model: GROQ_MODEL,
      });
      return { kind: "error", code: "AI_PROVIDER_EMPTY_RESPONSE", retryable: true };
    }

    const calls = (message.tool_calls ?? []).map((call) => {
      let input: unknown = {};
      try {
        input = JSON.parse(call.function?.arguments ?? "{}");
      } catch {
        input = null;
      }
      return {
        id: call.id ?? "",
        name: call.function?.name ?? "",
        input,
      };
    });

    if (calls.length) return { kind: "tool_calls", calls };

    const text = typeof message.content === "string" ? message.content.trim() : "";
    if (!text) return { kind: "error", code: "AI_PROVIDER_EMPTY_RESPONSE", retryable: true };
    return { kind: "message", text };
  }
}
