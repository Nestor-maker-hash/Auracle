import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

type ConsentPageProps = {
  searchParams: Promise<{ authorization_id?: string }>;
};

export default async function OAuthConsentPage({ searchParams }: ConsentPageProps) {
  const { authorization_id: authorizationId } = await searchParams;
  if (!authorizationId || authorizationId.length > 512) {
    return <main className="mx-auto max-w-xl p-8"><h1 className="text-xl font-semibold">Invalid authorization request</h1><p className="mt-2 text-sm text-neutral-600">The authorization request is missing or invalid.</p></main>;
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims) {
    const destination = "/oauth/consent?authorization_id=" + encodeURIComponent(authorizationId);
    redirect("/login?redirect=" + encodeURIComponent(destination));
  }

  const { data: details, error } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId);
  if (error || !details) {
    return <main className="mx-auto max-w-xl p-8"><h1 className="text-xl font-semibold">Unable to verify this request</h1><p className="mt-2 text-sm text-neutral-600">{error?.message ?? "The authorization request could not be loaded."}</p></main>;
  }

  if (!("authorization_id" in details)) redirect(details.redirect_url);

  const requestedScopes = details.scope?.split(" ").filter(Boolean) ?? [];

  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-5 py-12">
      <section className="w-full rounded-2xl border border-neutral-200 bg-white p-7 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Auracle account access</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-neutral-950">Connect an AI assistant</h1>
        <p className="mt-2 text-sm leading-6 text-neutral-600">Review this request before allowing the application to access your Auracle account.</p>
        <div className="mt-6 rounded-xl border border-neutral-200 p-4">
          <p className="text-xs text-neutral-500">Application</p>
          <p className="mt-1 font-semibold text-neutral-950">{details.client.name}</p>
          {details.client.uri ? <p className="mt-1 break-all text-xs text-neutral-500">{details.client.uri}</p> : null}
        </div>
        <div className="mt-4">
          <h2 className="text-sm font-semibold text-neutral-900">Requested permissions</h2>
          {requestedScopes.length ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-neutral-700">
              {requestedScopes.map((scope) => <li key={scope}>{scope}</li>)}
            </ul>
          ) : <p className="mt-2 text-sm text-neutral-600">No additional profile scopes requested.</p>}
          <p className="mt-3 text-sm leading-6 text-neutral-600">After approval, this integration can search public Auracle profiles. If you grant messages:read, it can list your accepted Auracle conversations and read their messages. If you grant messages:send, it can send message requests and replies inside accepted conversations when you explicitly ask. Recipients must accept a new request before a conversation opens. It cannot negotiate, accept offers or spend money.</p>
        </div>
        <form action="/api/oauth/decision" method="POST" className="mt-7 flex flex-col gap-3">
          <input type="hidden" name="authorization_id" value={authorizationId} />
          <button type="submit" name="decision" value="approve" className="rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800">Approve access</button>
          <button type="submit" name="decision" value="deny" className="rounded-lg border border-neutral-300 px-4 py-3 text-sm font-semibold text-neutral-700 hover:bg-neutral-50">Deny</button>
        </form>
        <p className="mt-5 text-xs leading-5 text-neutral-500">You can revoke an integration later from your Auracle account settings.</p>
      </section>
    </main>
  );
}
