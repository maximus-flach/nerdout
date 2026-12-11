-- Phase 2/3 PRIVATE practice history, separate from legacy library/public social RPCs.
-- Review and test before production. Additive; no existing tables, XP or room changes.
begin;
create table if not exists public.nerdout_practice_events (
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('session','mission')),
 id text not null check(length(id) between 1 and 100),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=12000),
 updated_at timestamptz not null default now(),
 primary key(user_id,kind,id)
);
alter table public.nerdout_practice_events enable row level security;
drop policy if exists practice_owner_read on public.nerdout_practice_events;
create policy practice_owner_read on public.nerdout_practice_events for select to authenticated using(auth.uid()=user_id);
revoke all on public.nerdout_practice_events from public,anon,authenticated;
grant select on public.nerdout_practice_events to authenticated;
create or replace function public.nerdout_practice_put(p_kind text,p_payload jsonb,p_owner uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); saved jsonb; stamp numeric;
begin
 if uid is null or p_owner is distinct from uid then raise exception 'authentication or owner mismatch'; end if;
 if p_kind not in ('session','mission') or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>12000 then raise exception 'invalid event'; end if;
 if (p_payload->>'version') is distinct from '1' or coalesce(length(p_payload->>'id'),0) not between 1 and 100 or coalesce(length(trim(p_payload->>'title')),0) not between 1 and 160 or jsonb_typeof(p_payload->'updatedAt') is distinct from 'number' then raise exception 'invalid identity'; end if;
 stamp:=(p_payload->>'updatedAt')::numeric;
 if stamp<0 or stamp>extract(epoch from now())*1000+300000 then raise exception 'invalid revision'; end if;
 if p_payload ? 'deleted' and jsonb_typeof(p_payload->'deleted')<>'boolean' then raise exception 'invalid tombstone'; end if;
 if p_payload->>'deleted'='true' then
  if p_kind='session' then p_payload:=jsonb_build_object('version',1,'id',p_payload->>'id','title','Registro excluído','interest','deleted','timezone','UTC','source','manual','status','cancelled','startedAt',0,'endedAt',0,'seconds',0,'targetMinutes',1,'localDate','2000-01-01','updatedAt',stamp,'deleted',true);
  else p_payload:=jsonb_build_object('version',1,'id',p_payload->>'id','title','Missão arquivada','from','2000-01-01','to','2000-01-02','unit','sessions','target',1,'updatedAt',stamp,'deleted',true); end if;
 end if;
 if p_kind='session' then
  if coalesce(p_payload->>'source','') not in ('manual','timer') or coalesce(p_payload->>'status','') not in ('active','paused','review','completed','cancelled') or jsonb_typeof(p_payload->'seconds') is distinct from 'number' or (p_payload->>'seconds')::numeric not between 0 and 43200 or coalesce(length(p_payload->>'interest'),0) not between 1 and 100 or coalesce(length(p_payload->>'note'),0)>1000 then raise exception 'invalid session'; end if;
  if jsonb_typeof(p_payload->'startedAt') is distinct from 'number' or jsonb_typeof(p_payload->'targetMinutes') is distinct from 'number' or (p_payload->>'targetMinutes')::numeric not between 1 and 720 or not exists(select 1 from pg_catalog.pg_timezone_names where name=p_payload->>'timezone') then raise exception 'invalid clock'; end if;
  if p_payload->>'status'='active' and jsonb_typeof(p_payload->'runningSince') is distinct from 'number' then raise exception 'missing running clock'; end if;
  if p_payload->>'status'='completed' and (jsonb_typeof(p_payload->'endedAt') is distinct from 'number' or (p_payload->>'seconds')::numeric<=0) then raise exception 'unconfirmed duration'; end if;
  if p_payload ? 'localDate' then
   if p_payload->>'localDate' !~ '^\d{4}-\d{2}-\d{2}$' or ((p_payload->>'localDate')::date)::text<>p_payload->>'localDate' or (p_payload->>'localDate')::date>(now() at time zone (p_payload->>'timezone'))::date then raise exception 'invalid local date'; end if;
  elsif p_payload->>'source'='manual' then raise exception 'manual date required'; end if;
 else
  if coalesce(p_payload->>'unit','') not in ('minutes','sessions','days') or jsonb_typeof(p_payload->'target') is distinct from 'number' or (p_payload->>'target')::numeric not between 1 and 10000 or (p_payload->>'target')::numeric<>trunc((p_payload->>'target')::numeric) or coalesce(p_payload->>'from','') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(p_payload->>'to','') !~ '^\d{4}-\d{2}-\d{2}$' or (p_payload->>'from')::date>=(p_payload->>'to')::date then raise exception 'invalid mission'; end if;
 end if;
 insert into public.nerdout_practice_events(user_id,kind,id,payload) values(uid,p_kind,p_payload->>'id',p_payload)
 on conflict(user_id,kind,id) do update set payload=excluded.payload,updated_at=now()
 where (excluded.payload->>'updatedAt')::numeric>(nerdout_practice_events.payload->>'updatedAt')::numeric
 or ((excluded.payload->>'updatedAt')::numeric=(nerdout_practice_events.payload->>'updatedAt')::numeric and coalesce((excluded.payload->>'deleted')::boolean,false));
 select payload into saved from public.nerdout_practice_events where user_id=uid and kind=p_kind and id=p_payload->>'id';
 return saved;
end $$;
revoke all on function public.nerdout_practice_put(text,jsonb,uuid) from public,anon;
grant execute on function public.nerdout_practice_put(text,jsonb,uuid) to authenticated;
commit;
-- Rollback (only after exporting practice records):
-- drop function public.nerdout_practice_put(text,jsonb,uuid);
-- drop table public.nerdout_practice_events;
