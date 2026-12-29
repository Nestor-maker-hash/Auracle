const RESOURCE_METADATA_URL = "https://auracle-seven.vercel.app/.well-known/oauth-protected-resource";

export const MCP_OAUTH_CHALLENGE = `Bearer realm="Auracle MCP", resource_metadata="${RESOURCE_METADATA_URL}", error="invalid_token", error_description="The supplied Auracle credential is invalid, expired or revoked"`;
export const MCP_OAUTH_TOOL_CHALLENGE = `Bearer realm="Auracle MCP", resource_metadata="${RESOURCE_METADATA_URL}", error="insufficient_scope", error_description="Connect an Auracle account to continue"`;

export function buildMcpAuthenticationRequiredResult() {
  return {
    content: [{ type: "text" as const, text: "Connect an Auracle account to use this tool." }],
    isError: true,
    _meta: { "mcp/www_authenticate": [MCP_OAUTH_TOOL_CHALLENGE] },
  };
}
