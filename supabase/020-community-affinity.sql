-- Fase 5: comunidade por afinidade + missões temáticas cooperativas. Sem chat, sem feed infinito, sem ranking.
-- Requer 010/012/015/017/019.
-- * nerdout_community(op,args): 'affinity' (até 8 pessoas parecidas, com explicação), 'affinity_dismiss' (agora não),
--   'affinity_reset', 'connections' (quem você segue/te segue, com interesses em comum), 'quest_invite_theme'.
-- * Descoberta proativa só dentro da mesma faixa de segurança (adulto↔adulto, adolescente↔adolescente,
--   criança↔criança); faixa desconhecida não recebe nem aparece em sugestões. Só perfis públicos com "aparecer na
--   busca" ligado. Bloqueio e suspensão valem nos dois sentidos. Busca por @ e seguir continuam como antes.
-- * Missão temática: o tema é um interesse do catálogo presente no perfil dos dois. Conta concluído do tema (catálogo) + prática confirmada
--   do tema dentro do prazo. A dupla vê só a contagem, nunca títulos, notas ou minutos.
begin;

alter table public.nerdout_social_catalog add column if not exists interests text[] not null default '{}';
alter table public.nerdout_quests add column if not exists theme text;
do $$ begin
 if not exists (select 1 from pg_constraint where conname='nerdout_quests_theme_check') then
  alter table public.nerdout_quests add constraint nerdout_quests_theme_check check (theme is null or theme ~ '^[a-z0-9-]{1,50}$');
 end if;
end $$;

-- perfis guardam o NOME do interesse ("Futebol (além de assistir)"); missões e prática usam o slug. Mapa gerado do
-- catálogo por scripts/social-catalog-interests.mjs (020b).
create table if not exists public.nerdout_interests(slug text primary key check (slug ~ '^[a-z0-9-]{1,50}$'), name text not null unique);
alter table public.nerdout_interests enable row level security;
revoke all on public.nerdout_interests from anon, authenticated;

create table if not exists public.nerdout_affinity_dismissals(
 user_id uuid not null references auth.users(id) on delete cascade,
 target uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,target));
alter table public.nerdout_affinity_dismissals enable row level security;
revoke all on public.nerdout_affinity_dismissals from anon, authenticated;

-- progresso temático: concluídos do tema + sessões de prática confirmadas do tema no prazo
create or replace function public.nerdout_quest_theme_done(target uuid, since timestamptz, until timestamptz, topic text) returns integer
language sql stable security definer set search_path='' as $$
 select (
  select count(distinct e->>'id')::int
  from public.nerdout_library l, jsonb_array_elements(case when jsonb_typeof(l.payload->'log')='array' then l.payload->'log' else '[]'::jsonb end) e
  where l.user_id=target and e->>'status'='done'
    and public.nerdout_event_at(e) between since - interval '15 minutes' and until + interval '15 minutes'
    and (l.payload->'items'->(e->>'id')->>'status')='done'
    and exists(select 1 from public.nerdout_social_catalog c where c.id=e->>'id' and topic=any(c.interests))
 ) + (
  select count(*)::int from public.nerdout_practice_events p
  where p.user_id=target and p.kind='session' and p.payload->>'status'='completed'
    and coalesce(p.payload->>'deleted','false')<>'true' and p.payload->>'interest'=topic
    and jsonb_typeof(p.payload->'seconds')='number' and (p.payload->>'seconds')::numeric>0
    and jsonb_typeof(p.payload->'endedAt')='number'
    and to_timestamp((p.payload->>'endedAt')::double precision/1000) between since - interval '15 minutes' and until + interval '15 minutes'
 );
$$;

create or replace function public.nerdout_quest_progress(target uuid, q public.nerdout_quests) returns integer
language sql stable security definer set search_path='' as $$
 select case when q.theme is null then public.nerdout_quest_done(target,q.started_at,q.started_at+make_interval(days=>q.days))
  else public.nerdout_quest_theme_done(target,q.started_at,q.started_at+make_interval(days=>q.days),q.theme) end;
$$;

create or replace function public.nerdout_quest_json(q public.nerdout_quests, viewer uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',q.id,'goal',q.goal,'days',q.days,'theme',q.theme,'status',
  case when q.status='active' and now()>q.started_at+make_interval(days=>q.days) then 'finished' else q.status end,
  'mine',q.creator=viewer,'partner',(select username from public.nerdout_profiles where user_id=case when q.creator=viewer then q.partner else q.creator end),
  'partner_name',(select display_name from public.nerdout_profiles where user_id=case when q.creator=viewer then q.partner else q.creator end),
  'ends_at',q.started_at+make_interval(days=>q.days),
  'me',public.nerdout_quest_progress(viewer,q),
  'them',public.nerdout_quest_progress(case when q.creator=viewer then q.partner else q.creator end,q));
$$;

-- medalha da dupla no quarto (nerdout_room, 019): agora conta missões temáticas também
create or replace function public.nerdout_quests_won(target uuid) returns integer
language sql stable security definer set search_path='' as $$
 select count(*)::int from public.nerdout_quests q where target in(q.creator,q.partner) and q.status='active'
  and public.nerdout_quest_progress(q.creator,q)+public.nerdout_quest_progress(q.partner,q)>=q.goal;
$$;

create or replace function public.nerdout_community(op text, args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); target uuid; mine text[]; mycat text; result jsonb; g int; d int; qid bigint; topic text;
begin
 if uid is null then raise exception 'Entre na conta.'; end if;
 if jsonb_typeof(args)<>'object' or octet_length(args::text)>2000 then raise exception 'Pedido inválido.'; end if;
 if not public.nerdout_social_is_approved(uid) then raise exception 'Conta suspensa dos recursos sociais.'; end if;
 if args ? 'username' then select user_id into target from public.nerdout_profiles where username=lower(args->>'username'); end if;
 select interests into mine from public.nerdout_profiles where user_id=uid;
 mycat:=public.nerdout_social_category(uid);

 if op='affinity' then
  if mine is null then return jsonb_build_object('people','[]'::jsonb,'reason','profile'); end if;
  if mycat='unknown' then return jsonb_build_object('people','[]'::jsonb,'reason','age'); end if;
  select coalesce(jsonb_agg(row_to_json(r)),'[]') into result from (
   select p.username, p.display_name, p.theme,
    case when exists(select 1 from public.nerdout_social_media m where m.object_key=p.avatar_path and m.status='approved') then p.avatar_path end as avatar_path,
    array(select x from unnest(p.interests) x where x=any(mine) order by x) as shared,
    p.theme->>'room'='public' as room,
    (select coalesce(jsonb_agg(c.title),'[]') from (
      select c.title from public.nerdout_library mine_l, public.nerdout_library their_l, public.nerdout_social_catalog c
      where mine_l.user_id=uid and their_l.user_id=p.user_id
       and (mine_l.payload->'items'->c.id->>'status')='done' and (their_l.payload->'items'->c.id->>'status')='done'
       and c.kind=any(p.share_formats) and not (c.id=any(p.hidden_items)) and c.min_age<=public.nerdout_social_min_age(uid)
      order by c.title limit 3) c) as both_did
   from public.nerdout_profiles p
   where p.user_id<>uid and p.visibility='public' and p.searchable and public.nerdout_social_is_approved(p.user_id)
    and not public.nerdout_social_blocked(uid,p.user_id)
    and public.nerdout_social_category(p.user_id)=mycat
    and not exists(select 1 from public.nerdout_follows f where f.follower=uid and f.following=p.user_id)
    and not exists(select 1 from public.nerdout_affinity_dismissals x where x.user_id=uid and x.target=p.user_id)
    and exists(select 1 from unnest(p.interests) x where x=any(mine))
   order by (select count(*) from unnest(p.interests) x where x=any(mine)) desc, p.updated_at desc
   limit 8) r;
  return jsonb_build_object('people',result,'hidden',(select count(*) from public.nerdout_affinity_dismissals where user_id=uid));

 elsif op='affinity_dismiss' then
  if target is null or target=uid then raise exception 'Perfil inválido.'; end if;
  if (select count(*) from public.nerdout_affinity_dismissals where user_id=uid)>=500 then raise exception 'Limite de ocultados atingido.'; end if;
  insert into public.nerdout_affinity_dismissals(user_id,target) values(uid,target) on conflict do nothing;
  return '{"hidden":true}';

 elsif op='affinity_reset' then
  delete from public.nerdout_affinity_dismissals where user_id=uid;
  return '{"hidden":0}';

 elsif op='connections' then
  select coalesce(jsonb_agg(row_to_json(r) order by r.mutual desc, cardinality(r.shared) desc, r.username),'[]') into result from (
   select p.username, p.display_name,
    public.nerdout_social_mutual(uid,p.user_id) as mutual,
    exists(select 1 from public.nerdout_follows f where f.follower=uid and f.following=p.user_id and f.status='accepted') as following,
    array(select x from unnest(p.interests) x where x=any(coalesce(mine,'{}')) order by x) as shared
   from public.nerdout_profiles p
   where p.user_id<>uid and not public.nerdout_social_blocked(uid,p.user_id) and public.nerdout_social_is_approved(p.user_id)
    and (exists(select 1 from public.nerdout_follows f where f.follower=uid and f.following=p.user_id and f.status='accepted')
      or exists(select 1 from public.nerdout_follows f where f.follower=p.user_id and f.following=uid and f.status='accepted'))
   limit 24) r;
  return result;

 elsif op='quest_invite_theme' then
  perform pg_advisory_xact_lock(hashtext(uid::text));
  g:=(args->>'goal')::int; d:=(args->>'days')::int; topic:=args->>'theme';
  if target is null or not public.nerdout_social_mutual(uid,target) or public.nerdout_social_blocked(uid,target) or not public.nerdout_social_is_approved(target) then raise exception 'Missões em dupla são entre pessoas que se seguem mutuamente.'; end if;
  if g not between 2 and 20 or d not in(3,7,14) then raise exception 'Meta ou prazo inválidos.'; end if;
  if topic is null or not exists(select 1 from public.nerdout_interests i where i.slug=topic and i.name=any(coalesce(mine,'{}'))
     and exists(select 1 from public.nerdout_profiles p where p.user_id=target and i.name=any(p.interests))) then raise exception 'Escolha um interesse que vocês dois têm no perfil.'; end if;
  if exists(select 1 from public.nerdout_quests where status in('invited','active') and ((creator=uid and partner=target)or(creator=target and partner=uid)) and (status='invited' or now()<=started_at+make_interval(days=>days))) then raise exception 'Vocês já têm uma missão em andamento ou convite pendente.'; end if;
  if (select count(*) from public.nerdout_quests where creator=uid and created_at>now()-interval '1 day')>=5 then raise exception 'Limite diário de convites atingido.'; end if;
  insert into public.nerdout_quests(creator,partner,goal,days,theme) values(uid,target,g,d,topic) returning id into qid;
  return jsonb_build_object('id',qid);
 end if;
 raise exception 'Operação inválida.';
end $$;
revoke all on function public.nerdout_community(text,jsonb) from public, anon;
grant execute on function public.nerdout_community(text,jsonb) to authenticated;
revoke all on function public.nerdout_quest_theme_done(uuid,timestamptz,timestamptz,text), public.nerdout_quest_progress(uuid,public.nerdout_quests), public.nerdout_quests_won(uuid) from public, anon, authenticated;

-- aviso "pessoas parecidas" (015) passa a respeitar a mesma faixa de segurança e o "agora não"
do $$ declare src text; begin
 src:=pg_get_functiondef('public.nerdout_news(timestamptz)'::regprocedure);
 if position('nerdout_affinity_dismissals' in src)=0 then
  src:=replace(src, 'and coalesce(cardinality(mine),0)>0', 'and public.nerdout_social_category(p.user_id)=public.nerdout_social_category(uid) and public.nerdout_social_category(uid)<>''unknown'' and not exists(select 1 from public.nerdout_affinity_dismissals x where x.user_id=uid and x.target=p.user_id) and coalesce(cardinality(mine),0)>0');
  if position('nerdout_affinity_dismissals' in src)=0 then raise exception 'nerdout_news mudou: ajuste 020'; end if;
  execute src;
 end if;
end $$;
commit;
select 'community ready' as result;
