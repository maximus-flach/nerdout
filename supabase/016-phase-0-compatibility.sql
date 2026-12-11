-- DRAFT. Review and apply as a single transaction after validating on a non-production database.
begin;

-- Older clients send a whole document without these optional keys.
create function public.nerdout_preserve_library_extensions() returns trigger
language plpgsql set search_path='' as $$
declare k text;
begin
 foreach k in array array['personalization', 'personalJourney'] loop
   if old.payload ? k and (not new.payload ? k or new.payload->k = 'null'::jsonb) then
     new.payload := jsonb_set(new.payload, array[k], old.payload->k);
   end if;
 end loop;
 if new.updated_at <= old.updated_at then
   new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 millisecond');
 end if;
 return new;
end $$;
create trigger nerdout_preserve_library_extensions
before update on public.nerdout_library for each row execute function public.nerdout_preserve_library_extensions();
revoke all on function public.nerdout_preserve_library_extensions() from public, anon, authenticated;

create function public.nerdout_library_timezone(target uuid) returns text
language sql stable security definer set search_path='' as $$
 select coalesce((
   select z.name from public.nerdout_library l join pg_catalog.pg_timezone_names z
     on z.name = l.payload #>> '{personalization,timezone}'
   where l.user_id = target and l.payload #>> '{personalization,version}' = '1'
 ), 'America/Sao_Paulo');
$$;

create function public.nerdout_event_at(event jsonb) returns timestamptz
language sql immutable set search_path='' as $$
 select case when jsonb_typeof(event->'at') = 'number' then
   case when (event->>'at')::numeric between 1 and 8640000000000000
     then to_timestamp((event->>'at')::double precision / 1000) end
 end;
$$;

create or replace function public.nerdout_done_days(target uuid) returns date[]
language sql stable security definer set search_path='' as $$
 select coalesce(array_agg(distinct (t.stamp at time zone z.name)::date)
                 filter (where t.stamp is not null), '{}'::date[])
 from public.nerdout_library l
 cross join (select public.nerdout_library_timezone(target) as name) z
 cross join lateral jsonb_array_elements(case when jsonb_typeof(l.payload->'log')='array' then l.payload->'log' else '[]'::jsonb end) e
 cross join lateral (select public.nerdout_event_at(e) as stamp) t
 where l.user_id=target and e->>'status'='done';
$$;

create or replace function public.nerdout_social_score(target uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
 d date[] := public.nerdout_done_days(target);
 days int := cardinality(d);
 today date := (now() at time zone public.nerdout_library_timezone(target))::date;
 base date;
 streak int := 0;
 xp int;
 rank text;
begin
 select 20 * count(*) into xp
 from public.nerdout_library l, jsonb_each(case when jsonb_typeof(l.payload->'items')='object' then l.payload->'items' else '{}'::jsonb end) i
 where l.user_id=target and i.value->>'status'='done';
 base := case when today=any(d) then today else today-1 end;
 while streak<3660 and (base-streak)=any(d) loop streak:=streak+1; end loop;
 rank := case when days>=365 then 'Lenda NerdOut' when days>=270 then 'Farol'
   when days>=180 then 'Pioneiro' when days>=100 then 'Inventor' when days>=60 then 'Conector'
   when days>=30 then 'Investigador' when days>=14 then 'Desbravador' when days>=7 then 'Explorador'
   when days>=3 then 'Curioso' else 'Centelha' end;
 return jsonb_build_object('xp',xp,'days',days,'streak',streak,'lit',today=any(d),'rank',rank,
   'rules','Conta dias com algo marcado como feito. Ofensiva = dias seguidos. 20 XP por conteúdo concluído.');
end $$;

-- Shared quests count distinct completed items within an instant range, including undo.
-- Keep the existing range and clock-skew allowance. Only the timestamp decoder is shared.
create or replace function public.nerdout_quest_done(target uuid,since timestamptz,until timestamptz) returns int
language sql stable security definer set search_path='' as $$
 select count(distinct e->>'id')::int
 from public.nerdout_library l, jsonb_array_elements(case when jsonb_typeof(l.payload->'log')='array' then l.payload->'log' else '[]'::jsonb end) e
 where l.user_id=target and e->>'status'='done'
   and public.nerdout_event_at(e) between since - interval '15 minutes' and until + interval '15 minutes'
   and (l.payload->'items'->(e->>'id')->>'status')='done';
$$;

revoke all on function public.nerdout_library_timezone(uuid), public.nerdout_event_at(jsonb),
 public.nerdout_done_days(uuid), public.nerdout_social_score(uuid),
 public.nerdout_quest_done(uuid,timestamptz,timestamptz) from public, anon, authenticated;
commit;
