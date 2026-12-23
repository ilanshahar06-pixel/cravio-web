-- Slack / Discord connectors: one incoming-webhook link per service per person.
create table if not exists public.connector_webhooks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('slack','discord')),
  url text not null,
  lang text not null default 'en',
  created_at timestamptz not null default now(),
  unique (user_id, kind)
);
alter table public.connector_webhooks enable row level security;
drop policy if exists "webhooks: own read" on public.connector_webhooks;
create policy "webhooks: own read" on public.connector_webhooks for select using (auth.uid() = user_id);
drop policy if exists "webhooks: own delete" on public.connector_webhooks;
create policy "webhooks: own delete" on public.connector_webhooks for delete using (auth.uid() = user_id);
-- Written by the server only, after it checks the link is a real Slack/Discord webhook that answers.
