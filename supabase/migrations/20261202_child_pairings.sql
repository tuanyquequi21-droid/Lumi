-- One-time child device pairing credentials. The QR encodes the same six-digit code.
create table if not exists public.child_pairings (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.families(id) on delete cascade,
 child_id uuid not null,
 created_by uuid not null references auth.users(id) on delete cascade,
 code_hash text not null unique,
 qr_token_hash text not null unique,
 expires_at timestamptz not null,
 claimed_at timestamptz,
 revoked_at timestamptz,
 created_at timestamptz not null default now(),
 constraint child_pairings_child_family_fkey foreign key(child_id,family_id) references public.children(id,family_id) on delete cascade
);
create index if not exists child_pairings_family_created_idx on public.child_pairings(family_id,created_at desc);
create index if not exists child_pairings_active_expiry_idx on public.child_pairings(expires_at) where claimed_at is null and revoked_at is null;
alter table public.child_pairings enable row level security;
drop policy if exists child_pairings_parent_read on public.child_pairings;
create policy child_pairings_parent_read on public.child_pairings for select to authenticated using(created_by=(select auth.uid()) and private.is_family_member(family_id));
drop policy if exists child_pairings_parent_insert on public.child_pairings;
create policy child_pairings_parent_insert on public.child_pairings for insert to authenticated with check(created_by=(select auth.uid()) and private.is_family_owner(family_id));
drop policy if exists child_pairings_parent_update on public.child_pairings;
create policy child_pairings_parent_update on public.child_pairings for update to authenticated using(created_by=(select auth.uid()) and private.is_family_owner(family_id)) with check(created_by=(select auth.uid()) and private.is_family_owner(family_id));
revoke all on public.child_pairings from anon,authenticated;
grant select,insert,update on public.child_pairings to authenticated;
