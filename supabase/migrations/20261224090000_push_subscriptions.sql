-- Web Push: one row per browser that asked for alerts (build ready, launches, launch reminders).
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  lang text not null default 'he' check (lang in ('he','en','ar','ru','es')),
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions(user_id);
alter table public.push_subscriptions enable row level security;
drop policy if exists "push subs: own read" on public.push_subscriptions;
create policy "push subs: own read" on public.push_subscriptions for select using (auth.uid() = user_id);
drop policy if exists "push subs: own delete" on public.push_subscriptions;
create policy "push subs: own delete" on public.push_subscriptions for delete using (auth.uid() = user_id);
-- Rows are written by the server only (it checks the endpoint belongs to a real push service).
