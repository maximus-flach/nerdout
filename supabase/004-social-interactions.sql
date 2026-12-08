begin;
create table public.nerdout_follows(follower uuid references auth.users(id) on delete cascade,following uuid references auth.users(id) on delete cascade,status text not null check(status in('pending','accepted')),created_at timestamptz not null default now(),primary key(follower,following),check(follower<>following));
create table public.nerdout_blocks(blocker uuid references auth.users(id) on delete cascade,blocked uuid references auth.users(id) on delete cascade,created_at timestamptz not null default now(),primary key(blocker,blocked),check(blocker<>blocked));
create table public.nerdout_posts(id bigint generated always as identity primary key,author uuid not null references auth.users(id) on delete cascade,body text not null check(length(body)<=2000),image_path text,status text not null default 'pending' check(status in('pending','published','removed')),created_at timestamptz not null default now());
create table public.nerdout_comments(id bigint generated always as identity primary key,post_id bigint not null references public.nerdout_posts(id) on delete cascade,author uuid not null references auth.users(id) on delete cascade,body text not null check(length(body) between 1 and 500),status text not null default 'pending' check(status in('pending','published','removed')),created_at timestamptz not null default now());
create table public.nerdout_likes(post_id bigint references public.nerdout_posts(id) on delete cascade,user_id uuid references auth.users(id) on delete cascade,created_at timestamptz not null default now(),primary key(post_id,user_id));
create table public.nerdout_threads(id uuid primary key default gen_random_uuid(),a uuid not null references auth.users(id) on delete cascade,b uuid not null references auth.users(id) on delete cascade,created_at timestamptz not null default now(),unique(a,b),check(a<b));
create table public.nerdout_messages(id uuid primary key default gen_random_uuid(),thread_id uuid not null references public.nerdout_threads(id) on delete cascade,sender uuid not null references auth.users(id) on delete cascade,body text not null check(length(body) between 1 and 1500),created_at timestamptz not null default now());
create table public.nerdout_reports(id bigint generated always as identity primary key,reporter uuid not null references auth.users(id) on delete cascade,kind text not null check(kind in('profile','post','comment','message')),target text not null,reason text not null check(reason in('spam','harassment','sexual','danger','privacy','other')),detail text not null default '' check(length(detail)<=500),status text not null default 'open' check(status in('open','resolved','dismissed')),created_at timestamptz not null default now(),unique(reporter,kind,target));
create table public.nerdout_xp(user_id uuid references auth.users(id) on delete cascade,item_id text references public.nerdout_social_catalog(id),awarded_on date not null default (now() at time zone 'America/Sao_Paulo')::date,active boolean not null default true,points int not null default 20 check(points=20),created_at timestamptz not null default now(),primary key(user_id,item_id));
create index on public.nerdout_posts(author,created_at desc);
create index on public.nerdout_comments(post_id,created_at);
create index on public.nerdout_messages(thread_id,created_at);
create index on public.nerdout_follows(following,status);
do $$declare t text;begin foreach t in array array['nerdout_follows','nerdout_blocks','nerdout_posts','nerdout_comments','nerdout_likes','nerdout_threads','nerdout_messages','nerdout_reports','nerdout_xp'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from anon,authenticated',t);end loop;end $$;

create function public.nerdout_social_blocked(x uuid,y uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.nerdout_blocks where (blocker=x and blocked=y) or (blocker=y and blocked=x));$$;
create function public.nerdout_social_visible(target uuid) returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(auth.uid()=target,false) or (public.nerdout_social_is_approved(target) and not public.nerdout_social_blocked(auth.uid(),target) and exists(select 1 from public.nerdout_profiles p where p.user_id=target and (p.visibility='public' or exists(select 1 from public.nerdout_follows f where f.follower=auth.uid() and f.following=target and f.status='accepted'))));$$;
create function public.nerdout_social_dm_allowed(x uuid,y uuid) returns boolean language sql stable security definer set search_path='' as $$
 select x<>y and public.nerdout_social_is_approved(x) and public.nerdout_social_is_approved(y) and not public.nerdout_social_blocked(x,y)
 and exists(select 1 from public.nerdout_social_members a join public.nerdout_social_members b on b.user_id=y where a.user_id=x and a.age_assured and b.age_assured and a.safety_category=b.safety_category and (a.safety_category='adult' or (a.safety_category='teen' and a.guardian_verified and b.guardian_verified)))
 and exists(select 1 from public.nerdout_follows where follower=x and following=y and status='accepted')
 and exists(select 1 from public.nerdout_follows where follower=y and following=x and status='accepted');$$;
create function public.nerdout_social_score(target uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare xp int;days int;streak int:=0;today date:=(now() at time zone 'America/Sao_Paulo')::date;base date;rank text;
begin
 select coalesce(sum(points)filter(where active),0),count(distinct awarded_on)filter(where active) into xp,days from public.nerdout_xp where user_id=target;
 base:=case when exists(select 1 from public.nerdout_xp where user_id=target and active and awarded_on=today)then today else today-1 end;
 while streak<3660 and exists(select 1 from public.nerdout_xp where user_id=target and active and awarded_on=base-streak)loop streak:=streak+1;end loop;
 rank:=case when xp>=7300 then 'Lenda NerdOut' when xp>=5400 then 'Farol' when xp>=3600 then 'Pioneiro' when xp>=2000 then 'Inventor' when xp>=1200 then 'Conector' when xp>=600 then 'Investigador' when xp>=280 then 'Desbravador' when xp>=140 then 'Explorador' when xp>=60 then 'Curioso' else 'Centelha' end;
 return jsonb_build_object('xp',xp,'days',days,'streak',streak,'lit',exists(select 1 from public.nerdout_xp where user_id=target and active and awarded_on=today),'rank',rank,'rules','20 XP por primeira conclusão de item, até 3 itens novos por dia. Começar, seguir, postar e curtir não dão XP. Desfazer retira XP. Registros autodeclarados; dias de Brasília.');
end $$;
revoke all on function public.nerdout_social_blocked(uuid,uuid),public.nerdout_social_visible(uuid),public.nerdout_social_dm_allowed(uuid,uuid),public.nerdout_social_score(uuid) from public;

create function public.nerdout_social(op text,args jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();target uuid;owner_id uuid;pid bigint;cid bigint;tid uuid;result jsonb;body text;member public.nerdout_social_members;isadmin boolean;today date:=(now()at time zone 'America/Sao_Paulo')::date;img text;kind text;rid text;
begin
 if jsonb_typeof(args)<>'object' or octet_length(args::text)>12000 then raise exception 'Pedido inválido.';end if;
 select exists(select 1 from public.nerdout_social_admins where user_id=uid) into isadmin;
 if op not in('ranking','posts','comments','score','peek') and uid is null then raise exception 'Entre na conta.';end if;
 if args?'username' then select user_id into target from public.nerdout_profiles where username=lower(args->>'username');end if;
 if op='peek' then
  if target is null or not public.nerdout_social_is_approved(target) or public.nerdout_social_blocked(uid,target) then return null;end if;
  return jsonb_build_object('username',lower(args->>'username'),'private',not public.nerdout_social_visible(target));
 elsif op='status' then
  select * into member from public.nerdout_social_members where user_id=uid;
  return jsonb_build_object('approved',public.nerdout_social_is_approved(uid),'admin',isadmin,'dm_ready',coalesce(member.age_assured,false),'category',member.safety_category);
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
 elsif op='posts' then
  target:=coalesce(target,uid);if not public.nerdout_social_visible(target)then return '[]';end if;
  select coalesce(jsonb_agg(row_to_json(r)),'[]') into result from(
   select p.id,p.body,p.image_path,p.status,p.created_at,a.username,a.display_name,(select count(*) from public.nerdout_likes l where l.post_id=p.id)as likes,exists(select 1 from public.nerdout_likes l where l.post_id=p.id and l.user_id=uid)as liked
   from public.nerdout_posts p join public.nerdout_profiles a on a.user_id=p.author where p.author=target and (p.status='published' or (p.author=uid and p.status<>'removed')) order by p.created_at desc limit 30)r;
  return result;
 elsif op='comments' then
  pid:=(args->>'post_id')::bigint;
  select author into owner_id from public.nerdout_posts where id=pid and(status='published' or author=uid);
  if owner_id is null or not public.nerdout_social_visible(owner_id)then return '[]';end if;
  select coalesce(jsonb_agg(row_to_json(r)),'[]') into result from(
   select c.id,c.body,c.created_at,c.status,p.username,p.display_name,c.author=uid as own from public.nerdout_comments c join public.nerdout_profiles p on p.user_id=c.author
   where c.post_id=pid and(c.status='published' or(c.author=uid and c.status<>'removed')) and not public.nerdout_social_blocked(uid,c.author) order by c.created_at limit 100)r;
  return result;
 elsif op='relationship' then
  return jsonb_build_object('outgoing',(select status from public.nerdout_follows where follower=uid and following=target),'incoming',(select status from public.nerdout_follows where follower=target and following=uid),'blocked',public.nerdout_social_blocked(uid,target),'dm_allowed',public.nerdout_social_dm_allowed(uid,target));
 elsif op='followers' then
  target:=coalesce(target,uid);if not public.nerdout_social_visible(target)then return null;end if;
  return jsonb_build_object('followers',(select count(*) from public.nerdout_follows where following=target and status='accepted'),'following',(select count(*) from public.nerdout_follows where follower=target and status='accepted'),'requests',case when target=uid then(select coalesce(jsonb_agg(jsonb_build_object('username',p.username,'display_name',p.display_name)),'[]')from public.nerdout_follows f join public.nerdout_profiles p on p.user_id=f.follower where f.following=uid and f.status='pending')else '[]'::jsonb end);
 elsif op='block' then
  if target is null or target=uid then raise exception 'Perfil inválido.';end if;
  insert into public.nerdout_blocks values(uid,target,now())on conflict do nothing;
  delete from public.nerdout_follows where(follower=uid and following=target)or(follower=target and following=uid);return '{"blocked":true}';
 elsif op='unblock' then delete from public.nerdout_blocks where blocker=uid and blocked=target;return '{"blocked":false}';
 elsif op='unfollow' then delete from public.nerdout_follows where follower=uid and following=target;return '{"following":false}';
 elsif op='post_remove' then
  update public.nerdout_posts set status='removed' where id=(args->>'post_id')::bigint and(author=uid or isadmin);if not found then raise exception 'Ação não permitida.';end if;return '{"removed":true}';
 elsif op='comment_remove' then
  update public.nerdout_comments set status='removed' where id=(args->>'comment_id')::bigint and(author=uid or isadmin);if not found then raise exception 'Ação não permitida.';end if;return '{"removed":true}';
 elsif op='report' then
  kind:=args->>'kind';rid:=args->>'target';
  if kind='profile' then select user_id into owner_id from public.nerdout_profiles where username=lower(rid);
  elsif kind='post' then select author into owner_id from public.nerdout_posts where id=rid::bigint and(status='published'or author=uid);
  elsif kind='comment' then select c.author into owner_id from public.nerdout_comments c join public.nerdout_posts p on p.id=c.post_id where c.id=rid::bigint and(p.status='published'or p.author=uid);
  elsif kind='message' then select m.sender into owner_id from public.nerdout_messages m join public.nerdout_threads t on t.id=m.thread_id where m.id=rid::uuid and uid in(t.a,t.b);end if;
  if owner_id is null or(kind<>'message'and not public.nerdout_social_visible(owner_id))then raise exception 'Conteúdo não disponível.';end if;
  if(select count(*)from public.nerdout_reports where reporter=uid and created_at>now()-interval '1 day')>=10 then raise exception 'Limite diário de denúncias atingido.';end if;
  insert into public.nerdout_reports(reporter,kind,target,reason,detail,evidence)values(uid,kind,rid,args->>'reason',left(coalesce(args->>'detail',''),500),case when kind='message'then(select jsonb_build_object('body',m.body,'sender',m.sender,'thread_id',m.thread_id)from public.nerdout_messages m where m.id=rid::uuid)else'{}'::jsonb end)on conflict on constraint nerdout_reports_reporter_kind_target_key do nothing;return '{"received":true}';
 elsif op='media_own'then
  return(select coalesce(jsonb_agg(object_key),'[]')from public.nerdout_social_media where owner=uid);
 elsif op='review_request' then
  if not exists(select 1 from public.nerdout_profiles where user_id=uid)then raise exception 'Salve seu perfil primeiro.';end if;
  insert into public.nerdout_social_review_requests(user_id)values(uid)on conflict do nothing;return '{"requested":true}';
 elsif op like 'admin_%' then
  if not isadmin then raise exception 'Acesso de moderação necessário.';end if;
  if op='admin_queue' then return jsonb_build_object(   'media',(select coalesce(jsonb_agg(to_jsonb(m)),'[]')from public.nerdout_social_media m where status='pending'),'profiles',(select coalesce(jsonb_agg(jsonb_build_object('username',p.username,'display_name',p.display_name,'bio',p.bio,'interests',p.interests)),'[]')from public.nerdout_social_review_requests r join public.nerdout_profiles p on p.user_id=r.user_id),
   'posts',(select coalesce(jsonb_agg(to_jsonb(p)),'[]')from public.nerdout_posts p where status='pending'),'comments',(select coalesce(jsonb_agg(to_jsonb(c)),'[]')from public.nerdout_comments c where status='pending'),'reports',(select coalesce(jsonb_agg(to_jsonb(r)),'[]')from public.nerdout_reports r where status='open'));end if;
  if op='admin_suspend_member'then
   update public.nerdout_social_members set approved=false where user_id=target;
   update public.nerdout_profiles set visibility='private',searchable=false where user_id=target;
   return '{"suspended":true}';end if;
  if op='admin_approve_member'then
   if target is null or not exists(select 1 from public.nerdout_social_review_requests where user_id=target)then raise exception 'Solicitação não encontrada.';end if;
   insert into public.nerdout_social_members(user_id,safety_category,approved,guardian_verified,age_assured,approved_by,reviewed_at)
   values(target,args->>'category',true,coalesce((args->>'guardian_verified')::boolean,false),coalesce((args->>'age_assured')::boolean,false),uid,now())
   on conflict(user_id)do update set safety_category=excluded.safety_category,approved=true,guardian_verified=excluded.guardian_verified,age_assured=excluded.age_assured,approved_by=uid,reviewed_at=now();
   delete from public.nerdout_social_review_requests where user_id=target;return '{"updated":true}';end if;
  if op='admin_decide' then
   if args->>'kind'='post' then
    if(args->>'approve')::boolean and exists(select 1 from public.nerdout_posts p where p.id=(args->>'id')::bigint and p.image_path is not null and not exists(select 1 from public.nerdout_social_media m where m.object_key=p.image_path and m.status='approved'))then raise exception 'Revise e aprove a imagem antes da publicação.';end if;
    update public.nerdout_posts set status=case when(args->>'approve')::boolean then'published'else'removed'end where id=(args->>'id')::bigint;
   elsif args->>'kind'='media'then
    if(args->>'approve')::boolean and not coalesce((args->>'review_confirmed')::boolean,false)then raise exception 'Confirme a revisão humana de conteúdo e privacidade da imagem.';end if;
    update public.nerdout_social_media set status=case when(args->>'approve')::boolean then'approved'else'removed'end where object_key=args->>'id';
   elsif args->>'kind'='comment' then update public.nerdout_comments set status=case when(args->>'approve')::boolean then'published'else'removed'end where id=(args->>'id')::bigint;
   elsif args->>'kind'='report' then update public.nerdout_reports set status=case when(args->>'approve')::boolean then'resolved'else'dismissed'end where id=(args->>'id')::bigint;end if;
   return '{"updated":true}';end if;
  raise exception 'Operação de moderação inválida.';
 end if;
 -- All remaining interaction writes require a reviewed beta account.
 if not public.nerdout_social_is_approved(uid)then raise exception 'Recursos sociais em beta: revisão de segurança da conta pendente.';end if;
 perform pg_advisory_xact_lock(hashtext(uid::text));
 if op='media_register'then
  img:=args->>'object_key';kind:=args->>'purpose';
  if kind not in('avatar','cover','post')or img is null or split_part(img,'/',1)<>uid::text or img!~'^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'then raise exception 'Imagem inválida.';end if;
  if not exists(select 1 from storage.objects where bucket_id='nerdout-social'and name=img and metadata->>'mimetype'='image/jpeg')then raise exception 'Upload JPEG não encontrado.';end if;
  insert into public.nerdout_social_media(object_key,owner,purpose)values(img,uid,kind)on conflict do nothing;
  if kind='avatar'then update public.nerdout_profiles set avatar_path=img where user_id=uid;elsif kind='cover'then update public.nerdout_profiles set cover_path=img where user_id=uid;end if;
  return jsonb_build_object('object_key',img,'status','pending');
 elsif op in('follow','accept_follow')then
  if target is null or target=uid or public.nerdout_social_blocked(uid,target)or not public.nerdout_social_is_approved(target)then raise exception 'Interação não disponível.';end if;
  if op='accept_follow' then update public.nerdout_follows set status='accepted'where follower=target and following=uid;return '{"accepted":true}';end if;
  if(select count(*)from public.nerdout_follows where follower=uid and created_at>now()-interval'1 day')>=30 then raise exception 'Limite diário de novos seguidores atingido.';end if;
  insert into public.nerdout_follows values(uid,target,case when exists(select 1 from public.nerdout_profiles where user_id=target and visibility='public')then'accepted'else'pending'end,now())on conflict do nothing;return '{"requested":true}';
 elsif op in('post_create','comment_create')then
  body:=trim(args->>'body');if body is null or length(body)<1 then raise exception 'Escreva um texto.';end if;
  if op='post_create' then
   if length(body)>2000 then raise exception 'Use até 2000 caracteres.';end if;
   img:=nullif(args->>'image_path','');
   if img is not null and not exists(select 1 from public.nerdout_social_media where object_key=img and owner=uid and purpose='post'and status in('pending','approved'))then raise exception 'Imagem não pertence a esta conta ou não está disponível.';end if;
   if(select count(*)from public.nerdout_posts where author=uid and created_at>now()-interval'1 day')>=5 then raise exception 'Limite diário de publicações atingido.';end if;
   insert into public.nerdout_posts(author,body,image_path)values(uid,body,img)returning id into pid;return jsonb_build_object('id',pid,'status','pending');
  else
   if length(body)>500 then raise exception 'Use até 500 caracteres.';end if;
   pid:=(args->>'post_id')::bigint;select author into owner_id from public.nerdout_posts where id=pid and status='published';
   if owner_id is null or not public.nerdout_social_visible(owner_id)then raise exception 'Publicação não disponível.';end if;
   if(select count(*)from public.nerdout_comments where author=uid and created_at>now()-interval'1 day')>=20 then raise exception 'Limite diário de comentários atingido.';end if;
   insert into public.nerdout_comments(post_id,author,body)values(pid,uid,body)returning id into cid;return jsonb_build_object('id',cid,'status','pending');end if;
 elsif op='like' then
  pid:=(args->>'post_id')::bigint;select author into owner_id from public.nerdout_posts where id=pid and status='published';
  if owner_id is null or not public.nerdout_social_visible(owner_id)then raise exception 'Publicação não disponível.';end if;
  if coalesce((args->>'enabled')::boolean,true)then insert into public.nerdout_likes values(pid,uid,now())on conflict do nothing;else delete from public.nerdout_likes where post_id=pid and user_id=uid;end if;return '{"updated":true}';
 elsif op in('dm_open','dm_send','dm_list','inbox')then
  if op='inbox' then
   select coalesce(jsonb_agg(row_to_json(r)),'[]')into result from(select t.id,p.username,p.display_name from public.nerdout_threads t join public.nerdout_profiles p on p.user_id=case when t.a=uid then t.b else t.a end where uid in(t.a,t.b)and public.nerdout_social_dm_allowed(t.a,t.b)order by t.created_at desc limit 30)r;return result;end if;
  if op='dm_open'then
   if target is null or not public.nerdout_social_dm_allowed(uid,target)then raise exception 'Mensagens exigem faixa etária verificada compatível e seguidores mútuos. Crianças não têm mensagens privadas.';end if;
   insert into public.nerdout_threads(a,b)values(least(uid,target),greatest(uid,target))on conflict(a,b)do update set a=excluded.a returning id into tid;return jsonb_build_object('thread_id',tid);end if;
  tid:=(args->>'thread_id')::uuid;select case when a=uid then b else a end into target from public.nerdout_threads where id=tid and uid in(a,b);
  if target is null or not public.nerdout_social_dm_allowed(uid,target)then raise exception 'Conversa não disponível.';end if;
  if op='dm_list'then select coalesce(jsonb_agg(row_to_json(r)),'[]')into result from(select m.id,m.body,m.created_at,m.sender=uid as own from public.nerdout_messages m where m.thread_id=tid order by m.created_at desc limit 100)r;return result;end if;
  body:=trim(args->>'body');if body is null or length(body)not between 1 and 1500 then raise exception 'Mensagem inválida.';end if;
  if body~*'(https?://|www\.)'then raise exception 'Links externos estão desativados nas mensagens do beta.';end if;
  if(select count(*)from public.nerdout_messages where sender=uid and created_at>now()-interval'1 day')>=50 then raise exception 'Limite diário de mensagens atingido.';end if;
  insert into public.nerdout_messages(thread_id,sender,body)values(tid,uid,body);return '{"sent":true}';
 elsif op in('complete','undo_complete')then
  if not exists(select 1 from public.nerdout_social_catalog where id=args->>'item_id' and min_age<=case(select safety_category from public.nerdout_social_members where user_id=uid)when'adult'then 18 when'teen'then 13 else 11 end)then raise exception 'Item de catálogo inválido ou inadequado à faixa etária.';end if;
  if op='undo_complete'then update public.nerdout_xp set active=false where user_id=uid and item_id=args->>'item_id';return public.nerdout_social_score(uid);end if;
  if exists(select 1 from public.nerdout_xp where user_id=uid and item_id=args->>'item_id')then update public.nerdout_xp set active=true where user_id=uid and item_id=args->>'item_id';return public.nerdout_social_score(uid);end if;
  if(select count(*)from public.nerdout_xp where user_id=uid and awarded_on=today)>=3 then raise exception 'XP de novas conclusões do dia já atingiu o limite. Você pode continuar explorando sem pontos extras.';end if;
  insert into public.nerdout_xp(user_id,item_id)values(uid,args->>'item_id');return public.nerdout_social_score(uid);
 end if;
 raise exception 'Operação social inválida.';
end $$;
revoke all on function public.nerdout_social(text,jsonb)from public;
grant execute on function public.nerdout_social(text,jsonb)to anon,authenticated;
commit;
select 'Social beta backend created; no accounts are approved automatically' as result;
