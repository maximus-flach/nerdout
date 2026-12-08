-- Social model "like Duolingo": follow people and do quests together.
-- No private chat, no posts/comments/likes, no photo uploads. No human pre-approval;
-- moderators can suspend after the fact. Interactions carry no free text.
begin;
drop table if exists public.nerdout_messages;
drop table if exists public.nerdout_threads;
drop table if exists public.nerdout_keys;
drop table if exists public.nerdout_social_review_requests;
drop function if exists public.nerdout_social_dm_allowed(uuid,uuid);
update public.nerdout_profiles set avatar_path=null,cover_path=null;
update public.nerdout_social_media set status='removed';
delete from public.nerdout_reports where kind in('post','comment','message');
alter table public.nerdout_reports drop constraint if exists nerdout_reports_kind_check;
alter table public.nerdout_reports add constraint nerdout_reports_kind_check check(kind in('profile'));

create table if not exists public.nerdout_quests(
 id bigint generated always as identity primary key,
 creator uuid not null references auth.users(id) on delete cascade,
 partner uuid not null references auth.users(id) on delete cascade,
 goal int not null check(goal between 2 and 20),
 days int not null check(days in(3,7,14)),
 status text not null default 'invited' check(status in('invited','active','declined','cancelled')),
 created_at timestamptz not null default now(),
 started_at timestamptz,
 check(creator<>partner));
create index if not exists nerdout_quests_creator on public.nerdout_quests(creator,status);
create index if not exists nerdout_quests_partner on public.nerdout_quests(partner,status);
alter table public.nerdout_quests enable row level security;
revoke all on public.nerdout_quests from anon,authenticated;

create or replace function public.nerdout_social_is_approved(target uuid) returns boolean language sql stable security definer set search_path='' as $$
 select target is not null and exists(select 1 from auth.users where id=target) and not exists(select 1 from public.nerdout_social_suspensions where user_id=target);
$$;
-- Self-declared age band from signup; used only to filter catalog content by age.
create or replace function public.nerdout_social_min_age(target uuid) returns int language sql stable security definer set search_path='' as $$
 select case coalesce((select raw_user_meta_data->>'age_band' from auth.users where id=target),'') when '18+' then 18 when '16-17' then 16 when '13-15' then 13 else 11 end;
$$;
create or replace function public.nerdout_media_can_read(object_name text) returns boolean language sql stable security definer set search_path='' as $$ select false; $$;
create or replace function public.nerdout_media_can_upload() returns boolean language sql stable security definer set search_path='' as $$ select false; $$;
create or replace function public.nerdout_social_mutual(x uuid,y uuid) returns boolean language sql stable security definer set search_path='' as $$
 select x<>y and exists(select 1 from public.nerdout_follows where follower=x and following=y and status='accepted')
 and exists(select 1 from public.nerdout_follows where follower=y and following=x and status='accepted');
$$;
-- Progress counts completions (XP rows) of each participant inside the quest window.
create or replace function public.nerdout_quest_json(q public.nerdout_quests,viewer uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',q.id,'goal',q.goal,'days',q.days,'status',
  case when q.status='active' and now()>q.started_at+make_interval(days=>q.days) then 'finished' else q.status end,
  'mine',q.creator=viewer,'partner',(select username from public.nerdout_profiles where user_id=case when q.creator=viewer then q.partner else q.creator end),
  'partner_name',(select display_name from public.nerdout_profiles where user_id=case when q.creator=viewer then q.partner else q.creator end),
  'ends_at',q.started_at+make_interval(days=>q.days),
  'me',(select count(*) from public.nerdout_xp x where x.user_id=viewer and x.active and q.started_at is not null and x.created_at between q.started_at and q.started_at+make_interval(days=>q.days)),
  'them',(select count(*) from public.nerdout_xp x where x.user_id=case when q.creator=viewer then q.partner else q.creator end and x.active and q.started_at is not null and x.created_at between q.started_at and q.started_at+make_interval(days=>q.days)));
$$;
revoke all on function public.nerdout_social_min_age(uuid),public.nerdout_social_mutual(uuid,uuid),public.nerdout_quest_json(public.nerdout_quests,uuid) from public;

create or replace function public.nerdout_profile_get(handle text default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare p public.nerdout_profiles; own boolean; shared jsonb; payload jsonb;
begin
 if handle is null then select * into p from public.nerdout_profiles where user_id=auth.uid();
 else select * into p from public.nerdout_profiles where username=lower(handle);end if;
 if p.user_id is null then return null;end if;
 own:=coalesce(auth.uid()=p.user_id,false);
 if not public.nerdout_social_visible(p.user_id) then return null;end if;
 select l.payload into payload from public.nerdout_library l where l.user_id=p.user_id;
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'kind',c.kind,'status',e.value->>'status') order by c.title),'[]') into shared
 from jsonb_each(case when jsonb_typeof(payload->'items')='object' then payload->'items' else '{}'::jsonb end) e
 join public.nerdout_social_catalog c on c.id=e.key
 where (own or c.min_age<=public.nerdout_social_min_age(auth.uid())) and c.kind=any(p.share_formats) and not(c.id=any(p.hidden_items)) and e.value->>'status' in ('saved','started','done');
 return jsonb_build_object('username',p.username,'display_name',p.display_name,'bio',p.bio,'interests',p.interests,'visibility',p.visibility,'searchable',p.searchable,'show_progress',p.show_progress,'theme',p.theme,'library',shared,'owner',own)
 ||case when own then jsonb_build_object('share_formats',p.share_formats,'hidden_items',p.hidden_items,'username_change_available_at',p.username_changed_at+interval '7 days') else '{}'::jsonb end;
end $$;

create or replace function public.nerdout_social(op text,args jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();target uuid;result jsonb;isadmin boolean;today date:=(now()at time zone 'America/Sao_Paulo')::date;q public.nerdout_quests;qid bigint;g int;d int;
begin
 if jsonb_typeof(args)<>'object' or octet_length(args::text)>4000 then raise exception 'Pedido inválido.';end if;
 select exists(select 1 from public.nerdout_social_admins where user_id=uid) into isadmin;
 if op not in('ranking','score','peek') and uid is null then raise exception 'Entre na conta.';end if;
 if args?'username' then select user_id into target from public.nerdout_profiles where username=lower(args->>'username');end if;
 if op='peek' then
  if target is null or not public.nerdout_social_is_approved(target) or public.nerdout_social_blocked(uid,target) then return null;end if;
  return jsonb_build_object('username',lower(args->>'username'),'private',not public.nerdout_social_visible(target));
 elsif op='status' then
  return jsonb_build_object('approved',public.nerdout_social_is_approved(uid),'admin',isadmin);
 elsif op='score' then
  target:=coalesce(target,uid);
  if not public.nerdout_social_visible(target) or (target<>uid and not exists(select 1 from public.nerdout_profiles where user_id=target and show_progress)) then return null;end if;
  return public.nerdout_social_score(target);
 elsif op='ranking' then
  select coalesce(jsonb_agg(row_to_json(r)),'[]') into result from(
   select p.username,p.display_name,public.nerdout_social_score(p.user_id)as score from public.nerdout_profiles p
   where p.visibility='public' and p.show_progress and public.nerdout_social_is_approved(p.user_id) and public.nerdout_social_visible(p.user_id)
   order by (public.nerdout_social_score(p.user_id)->>'xp')::int desc,p.username limit 30)r;
  return jsonb_build_object('people',result,'demonstration',case when jsonb_array_length(result)<5 then '[{"name":"Bot de demonstração · Explorador","xp":140,"simulated":true},{"name":"Bot de demonstração · Curioso","xp":60,"simulated":true},{"name":"Bot de demonstração · Centelha","xp":20,"simulated":true}]'::jsonb else '[]'::jsonb end,'note','Bots são simulações, não pessoas; não participam da classificação real.');
 elsif op='relationship' then
  return jsonb_build_object('outgoing',(select status from public.nerdout_follows where follower=uid and following=target),'incoming',(select status from public.nerdout_follows where follower=target and following=uid),'blocked',public.nerdout_social_blocked(uid,target),'mutual',public.nerdout_social_mutual(uid,target));
 elsif op='followers' then
  target:=coalesce(target,uid);if not public.nerdout_social_visible(target)then return null;end if;
  return jsonb_build_object('followers',(select count(*) from public.nerdout_follows where following=target and status='accepted'),'following',(select count(*) from public.nerdout_follows where follower=target and status='accepted'),'requests',case when target=uid then(select coalesce(jsonb_agg(jsonb_build_object('username',p.username,'display_name',p.display_name)),'[]')from public.nerdout_follows f join public.nerdout_profiles p on p.user_id=f.follower where f.following=uid and f.status='pending')else '[]'::jsonb end);
 elsif op='friends' then
  select coalesce(jsonb_agg(jsonb_build_object('username',p.username,'display_name',p.display_name) order by p.username),'[]') into result from public.nerdout_profiles p where public.nerdout_social_mutual(uid,p.user_id) and not public.nerdout_social_blocked(uid,p.user_id);
  return result;
 elsif op='block' then
  if target is null or target=uid then raise exception 'Perfil inválido.';end if;
  insert into public.nerdout_blocks values(uid,target,now())on conflict do nothing;
  delete from public.nerdout_follows where(follower=uid and following=target)or(follower=target and following=uid);
  update public.nerdout_quests set status='cancelled' where status in('invited','active') and ((creator=uid and partner=target)or(creator=target and partner=uid));
  return '{"blocked":true}';
 elsif op='unblock' then delete from public.nerdout_blocks where blocker=uid and blocked=target;return '{"blocked":false}';
 elsif op='unfollow' then delete from public.nerdout_follows where follower=uid and following=target;return '{"following":false}';
 elsif op='report' then
  if args->>'kind'<>'profile' or target is null or not public.nerdout_social_visible(target) then raise exception 'Perfil não disponível.';end if;
  if(select count(*)from public.nerdout_reports where reporter=uid and created_at>now()-interval '1 day')>=10 then raise exception 'Limite diário de denúncias atingido.';end if;
  insert into public.nerdout_reports(reporter,kind,target,reason,detail)values(uid,'profile',lower(args->>'username'),args->>'reason',left(coalesce(args->>'detail',''),500))on conflict on constraint nerdout_reports_reporter_kind_target_key do nothing;return '{"received":true}';
 elsif op='quests' then
  select coalesce(jsonb_agg(public.nerdout_quest_json(x,uid) order by x.created_at desc),'[]') into result from public.nerdout_quests x where uid in(x.creator,x.partner) and x.status in('invited','active') and (x.status='invited' or now()<=x.started_at+make_interval(days=>x.days)+interval '7 days');
  return result;
 elsif op like 'admin_%' then
  if not isadmin then raise exception 'Acesso de moderação necessário.';end if;
  if op='admin_queue' then return jsonb_build_object('reports',(select coalesce(jsonb_agg(to_jsonb(r)),'[]')from public.nerdout_reports r where status='open'));end if;
  if op='admin_suspend_member' then
   if target is null then raise exception 'Perfil não encontrado.';end if;
   insert into public.nerdout_social_suspensions(user_id,reason)values(target,left(coalesce(args->>'reason',''),300))on conflict(user_id)do update set reason=excluded.reason;
   update public.nerdout_profiles set visibility='private',searchable=false where user_id=target;
   update public.nerdout_quests set status='cancelled' where status in('invited','active') and target in(creator,partner);
   return '{"suspended":true}';end if;
  if op='admin_unsuspend_member' then delete from public.nerdout_social_suspensions where user_id=target;return '{"suspended":false}';end if;
  if op='admin_decide' and args->>'kind'='report' then update public.nerdout_reports set status=case when(args->>'approve')::boolean then'resolved'else'dismissed'end where id=(args->>'id')::bigint;return '{"updated":true}';end if;
  raise exception 'Operação de moderação inválida.';
 end if;
 if not public.nerdout_social_is_approved(uid)then raise exception 'Conta suspensa dos recursos sociais.';end if;
 perform pg_advisory_xact_lock(hashtext(uid::text));
 if op in('follow','accept_follow')then
  if target is null or target=uid or public.nerdout_social_blocked(uid,target)or not public.nerdout_social_is_approved(target)then raise exception 'Interação não disponível.';end if;
  if op='accept_follow' then update public.nerdout_follows set status='accepted'where follower=target and following=uid;return '{"accepted":true}';end if;
  if(select count(*)from public.nerdout_follows where follower=uid and created_at>now()-interval'1 day')>=30 then raise exception 'Limite diário de novos seguidores atingido.';end if;
  insert into public.nerdout_follows values(uid,target,case when exists(select 1 from public.nerdout_profiles where user_id=target and visibility='public')then'accepted'else'pending'end,now())on conflict do nothing;return '{"requested":true}';
 elsif op='quest_invite' then
  g:=(args->>'goal')::int;d:=(args->>'days')::int;
  if target is null or not public.nerdout_social_mutual(uid,target) or public.nerdout_social_blocked(uid,target) or not public.nerdout_social_is_approved(target) then raise exception 'Missões em dupla são entre pessoas que se seguem mutuamente.';end if;
  if g not between 2 and 20 or d not in(3,7,14) then raise exception 'Meta ou prazo inválidos.';end if;
  if exists(select 1 from public.nerdout_quests where status in('invited','active') and ((creator=uid and partner=target)or(creator=target and partner=uid)) and (status='invited' or now()<=started_at+make_interval(days=>days))) then raise exception 'Vocês já têm uma missão em andamento ou convite pendente.';end if;
  if(select count(*)from public.nerdout_quests where creator=uid and created_at>now()-interval'1 day')>=5 then raise exception 'Limite diário de convites atingido.';end if;
  insert into public.nerdout_quests(creator,partner,goal,days)values(uid,target,g,d)returning id into qid;return jsonb_build_object('id',qid);
 elsif op in('quest_accept','quest_decline','quest_cancel') then
  select * into q from public.nerdout_quests where id=(args->>'id')::bigint and uid in(creator,partner) for update;
  if q.id is null then raise exception 'Missão não encontrada.';end if;
  if op='quest_accept' then
   if q.partner<>uid or q.status<>'invited' or not public.nerdout_social_mutual(q.creator,q.partner) then raise exception 'Convite não disponível.';end if;
   update public.nerdout_quests set status='active',started_at=now() where id=q.id;
  elsif op='quest_decline' then
   if q.partner<>uid or q.status<>'invited' then raise exception 'Convite não disponível.';end if;
   update public.nerdout_quests set status='declined' where id=q.id;
  else
   if q.status not in('invited','active') then raise exception 'Missão já encerrada.';end if;
   update public.nerdout_quests set status='cancelled' where id=q.id;
  end if;
  return '{"updated":true}';
 elsif op in('complete','undo_complete')then
  if not exists(select 1 from public.nerdout_social_catalog where id=args->>'item_id' and min_age<=public.nerdout_social_min_age(uid))then raise exception 'Item de catálogo inválido ou inadequado à faixa etária.';end if;
  if op='undo_complete'then update public.nerdout_xp set active=false where user_id=uid and item_id=args->>'item_id';return public.nerdout_social_score(uid);end if;
  if exists(select 1 from public.nerdout_xp where user_id=uid and item_id=args->>'item_id')then update public.nerdout_xp set active=true where user_id=uid and item_id=args->>'item_id';return public.nerdout_social_score(uid);end if;
  if(select count(*)from public.nerdout_xp where user_id=uid and awarded_on=today)>=3 then raise exception 'XP de novas conclusões do dia já atingiu o limite. Você pode continuar explorando sem pontos extras.';end if;
  insert into public.nerdout_xp(user_id,item_id)values(uid,args->>'item_id');return public.nerdout_social_score(uid);
 end if;
 raise exception 'Operação social inválida.';
end $$;
commit;
select 'social quests ready' as result;
