/**
 * MCP tools that are safe for unauthenticated callers.
 * Unknown tools remain protected by default.
 */
export function requiresMcpAuthentication(toolName: string): boolean {
  return toolName !== "auracle_discover" && toolName !== "auracle_discover_products";
}
