import type { AIMessage, AIProviderAdapter, AIProviderRequest, AIProviderResult } from "./types";

const MODEL = process.env.CLOUDFLARE_MODEL || "@cf/zai-org/glm-4.7-flash";

type CloudflareResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
      tool_calls?: Array<{ id?: string; function?: { name?: string; arguments?: string } }>;
    };
  }>;
};

function toMessages(system: string, messages: AIMessage[]) {
  return [
    { role: "system", content: system },
    ...messages.map((message) => {
      if (message.role === "tool") {
        return { role: "tool", tool_call_id: message.toolCallId, content: message.content };
      }
      if (message.toolCalls?.length) {
        return {
          role: "assistant",
          content: message.content || null,
          tool_calls: message.toolCalls.map((call) => ({
            id: call.id,
            type: "function",
            function: { name: call.name, arguments: JSON.stringify(call.input) },
          })),
        };
      }
      return { role: message.role, content: message.content };
    }),
  ];
}

export class CloudflareWorkersAIProvider implements AIProviderAdapter {
  readonly providerName = "cloudflare-workers-ai";

  async complete(request: AIProviderRequest): Promise<AIProviderResult> {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const apiToken = process.env.CLOUDFLARE_API_TOKEN;
    if (!accountId || !apiToken) {
      return { kind: "error", code: "AI_PROVIDER_NOT_CONFIGURED", retryable: false };
    }

    const tools = request.tools.map((tool) => ({
      type: "function",
      function: { name: tool.name, description: tool.description, parameters: tool.inputSchema },
    }));

    let response: Response;
    try {
      response = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${apiToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: MODEL,
            messages: toMessages(request.system, request.messages),
            ...(tools.length ? { tools, tool_choice: "auto" } : {}),
            max_completion_tokens: 2048,
            stream: false,
          }),
          signal: AbortSignal.timeout(45_000),
          cache: "no-store",
        },
      );
    } catch (cause) {
      console.error("[AURACLE_CLOUDFLARE_PROVIDER_FAILURE]", {
        stage: "network_request", model: MODEL,
        errorName: cause instanceof Error ? cause.name : "UnknownError",
        errorMessage: cause instanceof Error ? cause.message : String(cause),
      });
      return { kind: "error", code: "AI_PROVIDER_UNAVAILABLE", retryable: true };
    }

    if (!response.ok) {
      console.error("[AURACLE_CLOUDFLARE_PROVIDER_FAILURE]", {
        stage: "http_response", model: MODEL, status: response.status,
        requestId: response.headers.get("cf-ray") ?? response.headers.get("x-request-id"),
        retryAfter: response.headers.get("retry-after"),
      });
      return {
        kind: "error",
        code: response.status === 429 ? "AI_PROVIDER_RATE_LIMITED" : "AI_PROVIDER_REQUEST_FAILED",
        retryable: response.status === 429 || response.status >= 500,
      };
    }

    let payload: CloudflareResponse;
    try {
      payload = await response.json() as CloudflareResponse;
    } catch (cause) {
      console.error("[AURACLE_CLOUDFLARE_PROVIDER_FAILURE]", {
        stage: "invalid_json_response", model: MODEL,
        errorName: cause instanceof Error ? cause.name : "UnknownError",
      });
      return { kind: "error", code: "AI_PROVIDER_INVALID_RESPONSE", retryable: true };
    }

    const message = payload.choices?.[0]?.message;
    if (!message) {
      console.error("[AURACLE_CLOUDFLARE_PROVIDER_FAILURE]", { stage: "empty_choices", model: MODEL });
      return { kind: "error", code: "AI_PROVIDER_EMPTY_RESPONSE", retryable: true };
    }

    const calls = (message.tool_calls ?? []).map((call) => {
      let input: unknown = {};
      try { input = JSON.parse(call.function?.arguments ?? "{}"); } catch { input = null; }
      return { id: call.id ?? "", name: call.function?.name ?? "", input };
    });
    if (calls.length) return { kind: "tool_calls", calls };

    const text = typeof message.content === "string" ? message.content.trim() : "";
    if (!text) return { kind: "error", code: "AI_PROVIDER_EMPTY_RESPONSE", retryable: true };
    return { kind: "message", text };
  }
}
