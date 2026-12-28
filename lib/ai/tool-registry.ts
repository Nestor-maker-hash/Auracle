import type {
  AIToolDefinition,
  ToolExecutionContext,
  ToolExecutionResult,
} from "./types";

export class AIToolRegistry {
  private readonly tools = new Map<string, AIToolDefinition<unknown>>();

  register<TInput>(definition: AIToolDefinition<TInput>): void {
    if (this.tools.has(definition.name)) {
      throw new Error(`Duplicate AURACLE AI tool: ${definition.name}`);
    }
    this.tools.set(definition.name, definition as unknown as AIToolDefinition<unknown>);
  }

  /** Only tools approved for model invocation are advertised to the provider. */
  getModelTools() {
    return Array.from(this.tools.values())
      .filter((tool) => tool.risk !== "system_only")
      .map(({ name, description, inputSchema }) => ({
        name,
        description,
        inputSchema,
      }));
  }

  async execute(
    name: string,
    untrustedInput: unknown,
    context: ToolExecutionContext,
    verifyApproval: (
      tool: AIToolDefinition<unknown>,
      input: unknown,
      context: ToolExecutionContext,
    ) => Promise<boolean>,
  ): Promise<ToolExecutionResult> {
    const tool = this.tools.get(name);
    if (!tool) {
      return { status: "rejected", reasonCode: "TOOL_NOT_REGISTERED" };
    }
    if (tool.risk === "system_only") {
      return { status: "rejected", reasonCode: "SYSTEM_ONLY_TOOL" };
    }

    let parsed: unknown;
    try {
      parsed = tool.parseInput(untrustedInput);
    } catch {
      return { status: "rejected", reasonCode: "INVALID_TOOL_INPUT" };
    }

    if (tool.risk === "approval_gated") {
      if (!context.approval || !(await verifyApproval(tool, parsed, context))) {
        return { status: "rejected", reasonCode: "APPROVAL_REQUIRED_OR_INVALID" };
      }
    }

    try {
      return await tool.execute(parsed, context);
    } catch (cause) {
      // Keep secrets and private records out of model output; retain diagnostics server-side.
      console.error("[AURACLE_TOOL_EXECUTION_FAILURE]", {
        tool: name,
        conversationId: context.conversationId,
        errorName: cause instanceof Error ? cause.name : "UnknownError",
        errorMessage: cause instanceof Error ? cause.message : String(cause),
      });
      return { status: "error", reasonCode: "TOOL_EXECUTION_FAILED" };
    }
  }
}
