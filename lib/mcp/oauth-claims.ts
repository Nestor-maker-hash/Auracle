export type OAuthMcpClaims = Record<string, unknown> & {
  iss: string;
  sub: string;
  client_id: string;
  role: "authenticated";
  exp: number;
  aud: string | string[];
};

export function validateOAuthMcpClaims(
  claims: Record<string, unknown>,
  expectedIssuer: string,
  expectedResource: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): OAuthMcpClaims | null {
  const issuer = claims.iss;
  const subject = claims.sub;
  const clientId = claims.client_id;
  const audience = claims.aud;
  const expiresAt = claims.exp;
  const notBefore = claims.nbf;

  const audienceMatches = audience === expectedResource
    || (Array.isArray(audience) && audience.includes(expectedResource));

  if (
    issuer !== expectedIssuer
    || !audienceMatches
    || typeof expiresAt !== "number"
    || !Number.isFinite(expiresAt)
    || expiresAt <= nowSeconds
    || (notBefore !== undefined && (typeof notBefore !== "number" || !Number.isFinite(notBefore) || notBefore > nowSeconds))
    || claims.role !== "authenticated"
    || typeof subject !== "string"
    || subject.trim().length === 0
    || typeof clientId !== "string"
    || clientId.trim().length === 0
    || clientId.length > 512
  ) {
    return null;
  }

  return claims as OAuthMcpClaims;
}
