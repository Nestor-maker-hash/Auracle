export type McpProfile = {
  id: string;
  name?: string;
};

export function buildMcpProfile(personId: string, displayName?: string | null): McpProfile | null {
  if (typeof personId !== "string" || personId.trim().length === 0) return null;
  const name = typeof displayName === "string" ? displayName.trim() : "";
  return {
    id: personId,
    ...(name ? { name } : {}),
  };
}
