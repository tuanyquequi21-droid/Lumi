-- LUMI Kids device sessions and rate-limited one-time pairing.
create table if not exists public.child_device_sessions (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.families(id) on delete cascade,
 child_id uuid not null,
 pairing_id uuid references public.child_pairings(id) on delete set null,
 token_hash text not null unique,
 expires_at timestamptz not null,
 revoked_at timestamptz,
 last_seen_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 constraint child_device_sessions_child_family_fkey foreign key(child_id,family_id) references public.children(id,family_id) on delete cascade
);
create index if not exists child_device_sessions_active_idx on public.child_device_sessions(expires_at) where revoked_at is null;
alter table public.child_device_sessions enable row level security;
revoke all on public.child_device_sessions from anon,authenticated;
grant all on public.child_device_sessions to service_role;
create table if not exists public.child_pairing_attempts(ip_hash text primary key,attempts integer not null default 0,window_started_at timestamptz not null default now(),updated_at timestamptz not null default now());
alter table public.child_pairing_attempts enable row level security;
revoke all on public.child_pairing_attempts from anon,authenticated;
grant all on public.child_pairing_attempts to service_role;
create or replace function public.consume_child_pairing_attempt(p_ip_hash text) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare current_attempts integer;
begin
 insert into public.child_pairing_attempts(ip_hash,attempts,window_started_at,updated_at) values(p_ip_hash,1,now(),now())
 on conflict(ip_hash) do update set attempts=case when public.child_pairing_attempts.window_started_at<now()-interval '10 minutes' then 1 else public.child_pairing_attempts.attempts+1 end,window_started_at=case when public.child_pairing_attempts.window_started_at<now()-interval '10 minutes' then now() else public.child_pairing_attempts.window_started_at end,updated_at=now()
 returning attempts into current_attempts;
 return current_attempts<=8;
end;$$;
revoke all on function public.consume_child_pairing_attempt(text) from public,anon,authenticated;
grant execute on function public.consume_child_pairing_attempt(text) to service_role;
