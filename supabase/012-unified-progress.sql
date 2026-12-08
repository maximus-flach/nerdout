-- One progress rule for the whole app: read the synced library (same data the torch uses).
-- Day = calendar day in America/Sao_Paulo with at least one item marked DONE.
-- Ofensiva = consecutive such days ending today (or yesterday, still alive today).
-- Level = same day thresholds as app/src/lib/rank.ts. XP = 20 per item currently done.
begin;
create or replace function public.nerdout_done_days(target uuid) returns date[] language sql stable security definer set search_path='' as $$
 select coalesce(array_agg(distinct (to_timestamp((e->>'at')::double precision/1000) at time zone 'America/Sao_Paulo')::date),'{}')
 from public.nerdout_library l, jsonb_array_elements(case when jsonb_typeof(l.payload->'log')='array' then l.payload->'log' else '[]'::jsonb end) e
 where l.user_id=target and e->>'status'='done' and (e->>'at') ~ '^[0-9]+(\.[0-9]+)?$';
$$;
create or replace function public.nerdout_social_score(target uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare d date[]:=public.nerdout_done_days(target);days int:=cardinality(d);today date:=(now() at time zone 'America/Sao_Paulo')::date;base date;streak int:=0;xp int;rank text;
begin
 select 20*count(*) into xp from public.nerdout_library l, jsonb_each(case when jsonb_typeof(l.payload->'items')='object' then l.payload->'items' else '{}'::jsonb end) i where l.user_id=target and i.value->>'status'='done';
 base:=case when today=any(d) then today else today-1 end;
 while streak<3660 and (base-streak)=any(d) loop streak:=streak+1;end loop;
 rank:=case when days>=365 then 'Lenda NerdOut' when days>=270 then 'Farol' when days>=180 then 'Pioneiro' when days>=100 then 'Inventor' when days>=60 then 'Conector' when days>=30 then 'Investigador' when days>=14 then 'Desbravador' when days>=7 then 'Explorador' when days>=3 then 'Curioso' else 'Centelha' end;
 return jsonb_build_object('xp',coalesce(xp,0),'days',days,'streak',streak,'lit',today=any(d),'rank',rank,'rules','Mesma regra do app: conta dias com algo marcado como feito. Ofensiva = dias seguidos. 20 XP por conteúdo concluído.');
end $$;
-- Quest progress: distinct items marked done inside the quest window, from the same synced log.
-- 'at' comes from the device clock; allow 15 min of skew at both ends.
create or replace function public.nerdout_quest_done(target uuid,since timestamptz,until timestamptz) returns int language sql stable security definer set search_path='' as $$
 select count(distinct e->>'id')::int from public.nerdout_library l, jsonb_array_elements(case when jsonb_typeof(l.payload->'log')='array' then l.payload->'log' else '[]'::jsonb end) e
 where l.user_id=target and since is not null and e->>'status'='done' and (e->>'at') ~ '^[0-9]+(\.[0-9]+)?$'
 and to_timestamp((e->>'at')::double precision/1000) between since-interval '15 minutes' and until+interval '15 minutes'
 and (l.payload->'items'->(e->>'id')->>'status')='done';
$$;
create or replace function public.nerdout_quest_json(q public.nerdout_quests,viewer uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',q.id,'goal',q.goal,'days',q.days,'status',
  case when q.status='active' and now()>q.started_at+make_interval(days=>q.days) then 'finished' else q.status end,
  'mine',q.creator=viewer,'partner',(select username from public.nerdout_profiles where user_id=case when q.creator=viewer then q.partner else q.creator end),
  'partner_name',(select display_name from public.nerdout_profiles where user_id=case when q.creator=viewer then q.partner else q.creator end),
  'ends_at',q.started_at+make_interval(days=>q.days),
  'me',public.nerdout_quest_done(viewer,q.started_at,q.started_at+make_interval(days=>q.days)),
  'them',public.nerdout_quest_done(case when q.creator=viewer then q.partner else q.creator end,q.started_at,q.started_at+make_interval(days=>q.days)));
$$;
revoke all on function public.nerdout_done_days(uuid),public.nerdout_quest_done(uuid,timestamptz,timestamptz) from public,anon,authenticated;
commit;
select 'unified progress ready' as result;
