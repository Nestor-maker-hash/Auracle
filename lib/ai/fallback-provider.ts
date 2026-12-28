import type {
  AIProviderAdapter,
  AIProviderRequest,
  AIProviderResult,
} from "./types";

/**
 * Tries configured providers in priority order. A successful message or tool
 * call ends the chain; transient provider failures fall through to the next.
 */
export class FallbackAIProvider implements AIProviderAdapter {
  readonly providerName = "provider-fallback";

  constructor(private readonly providers: AIProviderAdapter[]) {}

  async complete(request: AIProviderRequest): Promise<AIProviderResult> {
    if (this.providers.length === 0) {
      return { kind: "error", code: "AI_PROVIDER_NOT_CONFIGURED", retryable: false };
    }

    let lastError: Extract<AIProviderResult, { kind: "error" }> | null = null;

    for (let index = 0; index < this.providers.length; index += 1) {
      const provider = this.providers[index];
      let result: AIProviderResult;
      try {
        result = await provider.complete(request);
      } catch (cause) {
        console.error("[AURACLE_PROVIDER_FAILOVER]", {
          provider: provider.providerName,
          stage: "unexpected_exception",
          errorName: cause instanceof Error ? cause.name : "UnknownError",
          errorMessage: cause instanceof Error ? cause.message : String(cause),
        });
        result = { kind: "error", code: "AI_PROVIDER_UNAVAILABLE", retryable: true };
      }

      if (result.kind !== "error") return result;
      lastError = result;

      const hasNext = index < this.providers.length - 1;
      if (!result.retryable || !hasNext) return result;

      console.warn("[AURACLE_PROVIDER_FAILOVER]", {
        from: provider.providerName,
        to: this.providers[index + 1].providerName,
        reason: result.code,
      });
    }

    return lastError ?? {
      kind: "error",
      code: "AI_PROVIDER_UNAVAILABLE",
      retryable: true,
    };
  }
}
