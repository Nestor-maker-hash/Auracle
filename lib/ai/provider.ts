import type { AIProviderAdapter } from "./types";

/**
 * Provider implementations are registered by the server at runtime.
 * This keeps model vendors out of domain modules and avoids a fake/demo response.
 */
let activeAdapter: AIProviderAdapter | null = null;

export class AIProviderNotConfiguredError extends Error {
  readonly code = "AI_PROVIDER_NOT_CONFIGURED";

  constructor() {
    super("No AURACLE AI provider adapter has been configured.");
    this.name = "AIProviderNotConfiguredError";
  }
}

export function registerAIProvider(adapter: AIProviderAdapter): void {
  activeAdapter = adapter;
}

export function getAIProvider(): AIProviderAdapter {
  if (!activeAdapter) throw new AIProviderNotConfiguredError();
  return activeAdapter;
}

/** Test and controlled shutdown hook; never expose this through a public route. */
export function clearAIProvider(): void {
  activeAdapter = null;
}
