-- Pin the OAuth token hook search_path to prevent object-shadowing attacks.
alter function public.mcp_oauth_access_token_hook(jsonb) set search_path = '';