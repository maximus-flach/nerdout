begin;
create table if not exists public.nerdout_library (
 user_id uuid primary key references auth.users(id) on delete cascade,
 payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 1000000),
 updated_at timestamptz not null default now()
);
alter table public.nerdout_library enable row level security;
revoke all on public.nerdout_library from anon;
grant select,insert,update,delete on public.nerdout_library to authenticated;
create policy "nerdout_owner_select" on public.nerdout_library for select to authenticated using ((select auth.uid()) = user_id);
create policy "nerdout_owner_insert" on public.nerdout_library for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "nerdout_owner_update" on public.nerdout_library for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "nerdout_owner_delete" on public.nerdout_library for delete to authenticated using ((select auth.uid()) = user_id);
commit;
select 'nerdout_library ready' as status;
