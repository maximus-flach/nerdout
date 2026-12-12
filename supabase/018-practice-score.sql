-- Tocha no perfil público: dias com prática confirmada (017) contam como dias ativos, como no app (rank.ts).
-- Sessão conta se kind='session', status completed, não excluída e seconds>0; dia = localDate ou dia do
-- endedAt no fuso da própria sessão. Array distinct: mesmo dia não duplica. XP não muda (nerdout_social_score
-- continua lendo só os itens da biblioteca e usa esta função para dias/ofensiva/patente).
-- Requer 016 e 017. Revise e teste antes de produção (e2e/practice-score-db.mjs).
begin;
create or replace function public.nerdout_done_days(target uuid) returns date[]
language sql stable security definer set search_path='' as $$
 select coalesce(array_agg(distinct d.day order by d.day) filter (where d.day is not null), '{}'::date[])
 from (
  select (t.stamp at time zone z.name)::date as day
  from public.nerdout_library l
  cross join (select public.nerdout_library_timezone(target) as name) z
  cross join lateral jsonb_array_elements(case when jsonb_typeof(l.payload->'log')='array' then l.payload->'log' else '[]'::jsonb end) e
  cross join lateral (select public.nerdout_event_at(e) as stamp) t
  where l.user_id=target and e->>'status'='done'
  union
  select case when p.payload->>'localDate' ~ '^\d{4}-\d{2}-\d{2}$' then (p.payload->>'localDate')::date
    else (to_timestamp(coalesce(p.payload->>'endedAt', p.payload->>'startedAt')::double precision / 1000)
          at time zone (p.payload->>'timezone'))::date end
  from public.nerdout_practice_events p
  where p.user_id=target and p.kind='session'
    and p.payload->>'status'='completed'
    and coalesce(p.payload->>'deleted','false')<>'true'
    and jsonb_typeof(p.payload->'seconds')='number' and (p.payload->>'seconds')::numeric>0
 ) d;
$$;
revoke all on function public.nerdout_done_days(uuid) from public, anon, authenticated;
commit;
-- Rollback (volta à regra da 016: só itens marcados como feitos):
-- ROLLBACK-BEGIN
-- begin;
-- create or replace function public.nerdout_done_days(target uuid) returns date[]
-- language sql stable security definer set search_path='' as $$
--  select coalesce(array_agg(distinct (t.stamp at time zone z.name)::date)
--                  filter (where t.stamp is not null), '{}'::date[])
--  from public.nerdout_library l
--  cross join (select public.nerdout_library_timezone(target) as name) z
--  cross join lateral jsonb_array_elements(case when jsonb_typeof(l.payload->'log')='array' then l.payload->'log' else '[]'::jsonb end) e
--  cross join lateral (select public.nerdout_event_at(e) as stamp) t
--  where l.user_id=target and e->>'status'='done';
-- $$;
-- revoke all on function public.nerdout_done_days(uuid) from public, anon, authenticated;
-- commit;
-- ROLLBACK-END
