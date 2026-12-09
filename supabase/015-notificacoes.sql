-- Notificações sociais: visitas ao quarto + um resumo "novidades" que o app consulta (sem chat, sem texto livre).
begin;
create table if not exists public.nerdout_room_visits(
 owner uuid not null references auth.users(id) on delete cascade,
 visitor uuid not null references auth.users(id) on delete cascade,
 day date not null default (now() at time zone 'America/Sao_Paulo')::date,
 at timestamptz not null default now(),
 primary key(owner,visitor,day));
alter table public.nerdout_room_visits enable row level security;
revoke all on public.nerdout_room_visits from anon,authenticated;

-- mesma função da 014, agora VOLATILE para registrar a visita (1 por pessoa por dia)
create or replace function public.nerdout_room(handle text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare target uuid; own boolean; payload jsonb; quests int;
begin
 if handle is null then target:=auth.uid(); else select user_id into target from public.nerdout_profiles where username=lower(handle); end if;
 if target is null then return null; end if;
 own:=coalesce(auth.uid()=target,false);
 if not own and not (public.nerdout_social_visible(target) and exists(select 1 from public.nerdout_profiles where user_id=target and theme->>'room'='public')) then return jsonb_build_object('allowed',false); end if;
 if not own and auth.uid() is not null and not public.nerdout_social_blocked(auth.uid(),target) then
  insert into public.nerdout_room_visits(owner,visitor) values(target,auth.uid()) on conflict do nothing;
 end if;
 select l.payload into payload from public.nerdout_library l where l.user_id=target;
 select count(*) into quests from public.nerdout_quests q where target in(q.creator,q.partner) and q.status='active'
   and public.nerdout_quest_done(q.creator,q.started_at,q.started_at+make_interval(days=>q.days))+public.nerdout_quest_done(q.partner,q.started_at,q.started_at+make_interval(days=>q.days))>=q.goal;
 return jsonb_build_object('allowed',true,'owner',own,'quests_done',quests,
  'layout',(select layout from public.nerdout_room_layouts where user_id=target),
  'done',(select coalesce(jsonb_agg(jsonb_build_object('id',i.key,'at',i.value->'doneAt')),'[]') from jsonb_each(case when jsonb_typeof(payload->'items')='object' then payload->'items' else '{}'::jsonb end) i
          where i.value->>'status'='done' and exists(select 1 from public.nerdout_social_catalog c where c.id=i.key and (own or c.min_age<=public.nerdout_social_min_age(auth.uid())))));
end $$;

-- novidades desde um instante: pedidos para seguir, visitas ao quarto, pessoas parecidas e progresso das missões
create or replace function public.nerdout_news(since timestamptz default now()-interval '1 day') returns jsonb language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=auth.uid(); mine text[];
begin
 if uid is null then return null; end if;
 select interests into mine from public.nerdout_profiles where user_id=uid;
 return jsonb_build_object(
  'requests',(select coalesce(jsonb_agg(jsonb_build_object('username',p.username,'display_name',p.display_name,'at',f.created_at) order by f.created_at desc),'[]')
    from public.nerdout_follows f join public.nerdout_profiles p on p.user_id=f.follower where f.following=uid and f.status='pending' and f.created_at>since and not public.nerdout_social_blocked(uid,f.follower)),
  'visits',(select coalesce(jsonb_agg(jsonb_build_object('username',case when p.visibility='public' then p.username end,'display_name',case when p.visibility='public' then p.display_name else 'Alguém' end,'at',v.at) order by v.at desc),'[]')
    from public.nerdout_room_visits v left join public.nerdout_profiles p on p.user_id=v.visitor where v.owner=uid and v.at>since and not public.nerdout_social_blocked(uid,v.visitor)),
  'similar',(select coalesce(jsonb_agg(row_to_json(r)),'[]') from (
    select p.username,p.display_name,(select count(*) from unnest(p.interests) x where x=any(mine))::int as shared
    from public.nerdout_profiles p where p.user_id<>uid and p.visibility='public' and p.searchable and public.nerdout_social_is_approved(p.user_id)
      and not public.nerdout_social_blocked(uid,p.user_id) and not exists(select 1 from public.nerdout_follows f where f.follower=uid and f.following=p.user_id)
      and coalesce(cardinality(mine),0)>0 and (select count(*) from unnest(p.interests) x where x=any(mine))>=3
    order by shared desc, p.updated_at desc limit 3) r),
  'quests',(select coalesce(jsonb_agg(public.nerdout_quest_json(q,uid)),'[]') from public.nerdout_quests q where uid in(q.creator,q.partner) and q.status='active'));
end $$;
revoke all on function public.nerdout_news(timestamptz) from public,anon;
grant execute on function public.nerdout_news(timestamptz) to authenticated;
commit;
select 'news ready' as result;
