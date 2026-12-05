-- Keep the unfinished AI configuration out of the browser and away from client roles.
-- The AI integration is not deployed yet, so no client should read or write API keys.

alter table if exists public.ai_config enable row level security;

drop policy if exists "Admin full access ai_config" on public.ai_config;
drop policy if exists "Public read ai config" on public.ai_config;
drop policy if exists "Authenticated read ai config" on public.ai_config;

revoke all on table public.ai_config from anon;
revoke all on table public.ai_config from authenticated;

-- API keys must be stored in Supabase Edge Function secrets when the AI integration
-- is implemented; never expose them through a browser-readable table.
