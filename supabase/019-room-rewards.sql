-- Fase 4: quarto ligado à prática + privacidade do que o visitante vê.
-- 1) Peças de marco de prática (ref "pr:<interesse>:<marco>") só aparecem a visitantes se o marco for verdadeiro
--    segundo as sessões confirmadas (mesma regra de src/lib/rewards.ts). O visitante recebe apenas os refs
--    colocados e visíveis, nunca minutos, notas ou a lista de interesses praticados.
-- 2) Visibilidade por peça (layout.items[].h): 1 = peça escondida de visitantes; 2 = peça visível, motivo escondido.
--    O servidor remove a peça/ref antes de responder, então o dado oculto não sai do banco.
-- 3) Lista "done" do visitante fica restrita ao que já é público na biblioteca (formatos compartilhados, sem
--    itens ocultos) ou ao que a pessoa colocou visível no quarto. Itens ocultos nunca saem.
-- O dono continua recebendo tudo. Requer 013/014/015/017. Teste: e2e/room-rewards-db.mjs (PGlite).
begin;

create or replace function public.nerdout_practice_tier_ok(target uuid, ref text) returns boolean
language sql stable security definer set search_path='' as $$
 with m as (select (regexp_match(ref,'^pr:([a-z0-9-]{1,50}):(1|5s|5h|10d)$')) r),
 s as (
  select count(*) n, coalesce(sum((p.payload->>'seconds')::numeric),0) secs,
   count(distinct case when p.payload->>'localDate' ~ '^\d{4}-\d{2}-\d{2}$' then (p.payload->>'localDate')::date
     else (to_timestamp(coalesce(p.payload->>'endedAt',p.payload->>'startedAt')::double precision/1000) at time zone (p.payload->>'timezone'))::date end) days
  from public.nerdout_practice_events p, m
  where m.r is not null and p.user_id=target and p.kind='session' and p.payload->>'status'='completed'
   and coalesce(p.payload->>'deleted','false')<>'true' and p.payload->>'interest'=m.r[1]
   and jsonb_typeof(p.payload->'seconds')='number' and (p.payload->>'seconds')::numeric>0)
 select coalesce((select case m.r[2] when '1' then s.n>=1 when '5s' then s.n>=5 when '5h' then s.secs>=18000 when '10d' then s.days>=10 else false end from m, s where m.r is not null), false);
$$;
revoke all on function public.nerdout_practice_tier_ok(uuid,text) from public, anon, authenticated;

-- missões em dupla cumpridas (medalha). 020 redefine para incluir missões temáticas.
create or replace function public.nerdout_quests_won(target uuid) returns integer
language sql stable security definer set search_path='' as $$
 select count(*)::int from public.nerdout_quests q where target in(q.creator,q.partner) and q.status='active'
  and public.nerdout_quest_done(q.creator,q.started_at,q.started_at+make_interval(days=>q.days))+public.nerdout_quest_done(q.partner,q.started_at,q.started_at+make_interval(days=>q.days))>=q.goal;
$$;
revoke all on function public.nerdout_quests_won(uuid) from public, anon, authenticated;

create or replace function public.nerdout_room(handle text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target uuid; own boolean; payload jsonb; quests int; lay jsonb; prof record; refs text[];
begin
 if handle is null then target:=auth.uid(); else select user_id into target from public.nerdout_profiles where username=lower(handle); end if;
 if target is null then return null; end if;
 own:=coalesce(auth.uid()=target,false);
 if not own and not (public.nerdout_social_visible(target) and exists(select 1 from public.nerdout_profiles where user_id=target and theme->>'room'='public')) then return jsonb_build_object('allowed',false); end if;
 if not own and auth.uid() is not null and not public.nerdout_social_blocked(auth.uid(),target) then
  insert into public.nerdout_room_visits(owner,visitor) values(target,auth.uid()) on conflict do nothing;
 end if;
 select l.payload into payload from public.nerdout_library l where l.user_id=target;
 select share_formats, hidden_items into prof from public.nerdout_profiles where user_id=target;
 quests:=public.nerdout_quests_won(target);
 select layout into lay from public.nerdout_room_layouts where user_id=target;
 if not own and lay is not null and jsonb_typeof(lay->'items')='array' then
  lay:=jsonb_set(lay,'{items}',coalesce((select jsonb_agg(case when i->>'h'='2' then i-'ref' else i end)
    from jsonb_array_elements(lay->'items') i where coalesce(i->>'h','0')<>'1'),'[]'::jsonb));
 end if;
 refs:=array(select i->>'ref' from jsonb_array_elements(case when jsonb_typeof(lay->'items')='array' then lay->'items' else '[]'::jsonb end) i where i ? 'ref');
 return jsonb_build_object('allowed',true,'owner',own,'quests_done',quests,'layout',lay,
  'practice',(select coalesce(jsonb_agg(r),'[]') from unnest(refs) r where r like 'pr:%' and public.nerdout_practice_tier_ok(target,r)),
  'done',(select coalesce(jsonb_agg(jsonb_build_object('id',i.key,'at',i.value->'doneAt')),'[]') from jsonb_each(case when jsonb_typeof(payload->'items')='object' then payload->'items' else '{}'::jsonb end) i
          where i.value->>'status'='done' and exists(select 1 from public.nerdout_social_catalog c where c.id=i.key
            and (own or (c.min_age<=public.nerdout_social_min_age(auth.uid())
              and not (i.key=any(coalesce(prof.hidden_items,'{}')))
              and (c.kind=any(coalesce(prof.share_formats,'{}')) or i.key=any(refs)))))));
end $$;
revoke all on function public.nerdout_room(text) from public;
grant execute on function public.nerdout_room(text) to anon, authenticated;
commit;
select 'room rewards ready' as result;
