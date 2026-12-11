-- Run within the same temporary transaction as migration 016.
do $$
declare
 owner_id constant uuid := '00000000-0000-4000-8000-000000000001';
 revision timestamptz;
 changed int;
begin
 insert into auth.users(id) values (owner_id);
 insert into public.nerdout_library(user_id, payload, updated_at) values (owner_id,
   '{"v":1,"onboardedAt":1,"ageBand":null,
     "personalization":{"version":1,"timezone":"America/New_York","goals":["knowledge"]},
     "personalJourney":{"startedAt":1,"days":2,"interests":[]},
     "items":{"fixture":{"status":"done"}},
     "log":[{"id":"fixture","status":"done","at":1767236400000},{"status":"done","at":1e1000}]}'::jsonb,
   '2025-01-01T00:00Z');
 if public.nerdout_done_days(owner_id) <> array['2025-12-31'::date] then
   raise exception 'canonical local day or timestamp validation failed';
 end if;
 if public.nerdout_social_score(owner_id)->>'xp' <> '20' then raise exception 'XP changed'; end if;
 if public.nerdout_quest_done(owner_id,'2026-01-01T02:00Z','2026-01-01T04:00Z') <> 1 then
   raise exception 'quest instant range changed';
 end if;
 update public.nerdout_library set payload='{"v":1,"onboardedAt":1,"items":{}}' where user_id=owner_id
 returning updated_at into revision;
 if revision <= '2025-01-01T00:00Z' then raise exception 'revision failed to advance'; end if;
 if not exists (select 1 from public.nerdout_library where user_id=owner_id
     and payload #>> '{personalization,goals,0}'='knowledge' and payload ? 'personalJourney') then
   raise exception 'legacy writer erased new data';
 end if;
 update public.nerdout_library set payload='{"v":1}' where user_id=owner_id and updated_at='2025-01-01T00:00Z';
 get diagnostics changed = row_count;
 if changed <> 0 then raise exception 'stale revision wrote'; end if;
 if has_function_privilege('authenticated','public.nerdout_library_timezone(uuid)','execute') then
   raise exception 'private timezone is directly executable';
 end if;
end $$;
