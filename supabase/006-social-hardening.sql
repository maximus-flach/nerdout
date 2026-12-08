begin;
create or replace function public.nerdout_profile_save(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); old public.nerdout_profiles; handle text; name text; vis text; settings jsonb; tags text[]; formats text[]; hidden text[]; col text;
begin
 if uid is null then raise exception 'Entre na conta para configurar o perfil.';end if;
 if jsonb_typeof(input)<>'object' or octet_length(input::text)>20000 then raise exception 'Dados de perfil inválidos.';end if;
 if exists(select 1 from jsonb_object_keys(input) k where k not in ('username','display_name','bio','interests','visibility','searchable','share_formats','hidden_items','show_progress','theme')) then raise exception 'Campo não permitido.';end if;
 perform pg_advisory_xact_lock(hashtext(uid::text));
 select * into old from public.nerdout_profiles where user_id=uid;
 handle:=lower(trim(input->>'username'));name:=trim(input->>'display_name');vis:=coalesce(input->>'visibility','private');
 if handle is null or handle !~ '^[a-z][a-z0-9_]{2,23}$' or handle in ('admin','administrator','suporte','nerdout','oficial','moderador','support','api','root') then raise exception 'Identificador inválido ou reservado. Use 3–24 caracteres, letras, números e sublinhado.';end if;
 if name is null or length(name) not between 1 and 40 or length(coalesce(input->>'bio',''))>180 then raise exception 'Nome ou bio inválidos.';end if;
 if old.user_id is not null and old.username<>handle and now()<old.username_changed_at+interval '7 days' then raise exception 'Você pode trocar o identificador novamente em %.',old.username_changed_at+interval '7 days';end if;
 if vis not in ('private','public') then raise exception 'Visibilidade inválida.';end if;
 if vis='public' and not public.nerdout_social_is_approved(uid) then raise exception 'Publicação do perfil em beta: revisão de segurança pendente. Você pode salvar como privado.';end if;
 if jsonb_typeof(coalesce(input->'interests','[]'))<>'array' or jsonb_typeof(coalesce(input->'share_formats','[]'))<>'array' or jsonb_typeof(coalesce(input->'hidden_items','[]'))<>'array' then raise exception 'Listas inválidas.';end if;
 tags:=array(select jsonb_array_elements_text(coalesce(input->'interests','[]')));formats:=array(select jsonb_array_elements_text(coalesce(input->'share_formats','[]')));hidden:=array(select jsonb_array_elements_text(coalesce(input->'hidden_items','[]')));
 if cardinality(tags)>12 or exists(select 1 from unnest(tags) x where length(x)>45) or cardinality(hidden)>500 then raise exception 'Limite de interesses ou itens excedido.';end if;
 if not(formats <@ array['book','film','series','game','video','podcast','activity','channel','read']::text[]) then raise exception 'Formato inválido.';end if;
 settings:=coalesce(input->'theme','{}');
 if jsonb_typeof(settings)<>'object' or exists(select 1 from jsonb_object_keys(settings) k where k not in ('background','foreground','accent','cover')) then raise exception 'Tema inválido: código e URLs externos não são permitidos.';end if;
 foreach col in array array['background','foreground','accent'] loop if settings?col and settings->>col !~ '^#[0-9a-fA-F]{6}$' then raise exception 'Cor inválida.';end if;end loop;
 if settings?'cover' and settings->>'cover' not in ('stars','paper','grid','waves') then raise exception 'Capa inválida.';end if;
 settings:='{"background":"#17151e","foreground":"#ffffff","accent":"#8a02fc","cover":"stars"}'::jsonb||settings;
 insert into public.nerdout_profiles(user_id,username,display_name,bio,interests,visibility,searchable,share_formats,hidden_items,show_progress,theme)
 values(uid,handle,name,coalesce(input->>'bio',''),tags,vis,coalesce((input->>'searchable')::boolean,false),formats,hidden,coalesce((input->>'show_progress')::boolean,false),settings)
 on conflict(user_id) do update set username=excluded.username,display_name=excluded.display_name,bio=excluded.bio,interests=excluded.interests,visibility=excluded.visibility,searchable=excluded.searchable,share_formats=excluded.share_formats,hidden_items=excluded.hidden_items,show_progress=excluded.show_progress,theme=excluded.theme,username_changed_at=case when nerdout_profiles.username<>excluded.username then now() else nerdout_profiles.username_changed_at end,updated_at=now();
 if old.user_id is not null and (old.display_name<>name or old.bio<>coalesce(input->>'bio','') or old.interests<>tags or old.username<>handle) then update public.nerdout_social_members set approved=false where user_id=uid;end if;
 return jsonb_build_object('username',handle,'saved',true);
exception when unique_violation then raise exception 'Este identificador já está em uso.';
end $$;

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
 where (own or c.min_age<=case(select safety_category from public.nerdout_social_members where user_id=auth.uid())when'adult'then 18 when'teen'then 13 else 11 end) and c.kind=any(p.share_formats) and not(c.id=any(p.hidden_items)) and e.value->>'status' in ('saved','started','done');
 return jsonb_build_object('username',p.username,'display_name',p.display_name,'bio',p.bio,'interests',p.interests,'visibility',p.visibility,'searchable',p.searchable,'show_progress',p.show_progress,'theme',p.theme,'library',shared,'owner',own,'reviewed',public.nerdout_social_is_approved(p.user_id))
 ||case when own then jsonb_build_object('share_formats',p.share_formats,'hidden_items',p.hidden_items,'username_change_available_at',p.username_changed_at+interval '7 days') else '{}'::jsonb end;
end $$;

create or replace function public.nerdout_profile_search(term text) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(row_to_json(r)),'[]') from (
 select p.username,p.display_name,p.interests,p.theme from public.nerdout_profiles p
 where length(trim(term)) between 2 and 50 and p.visibility='public' and p.searchable and not public.nerdout_social_blocked(auth.uid(),p.user_id) and public.nerdout_social_is_approved(p.user_id)
 and (p.username ilike '%'||left(term,50)||'%' or p.display_name ilike '%'||left(term,50)||'%')
 order by p.username limit 20) r;
$$;

create or replace function public.nerdout_social(op text,args jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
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
  insert into public.nerdout_reports(reporter,kind,target,reason,detail)values(uid,kind,rid,args->>'reason',left(coalesce(args->>'detail',''),500))on conflict(reporter,kind,target)do nothing;return '{"received":true}';
 elsif op='review_request' then
  if not exists(select 1 from public.nerdout_profiles where user_id=uid)then raise exception 'Salve seu perfil primeiro.';end if;
  insert into public.nerdout_social_review_requests(user_id)values(uid)on conflict do nothing;return '{"requested":true}';
 elsif op like 'admin_%' then
  if not isadmin then raise exception 'Acesso de moderação necessário.';end if;
  if op='admin_queue' then return jsonb_build_object(   'profiles',(select coalesce(jsonb_agg(jsonb_build_object('username',p.username,'display_name',p.display_name,'bio',p.bio,'interests',p.interests)),'[]')from public.nerdout_social_review_requests r join public.nerdout_profiles p on p.user_id=r.user_id),
   'posts',(select coalesce(jsonb_agg(to_jsonb(p)),'[]')from public.nerdout_posts p where status='pending'),'comments',(select coalesce(jsonb_agg(to_jsonb(c)),'[]')from public.nerdout_comments c where status='pending'),'reports',(select coalesce(jsonb_agg(to_jsonb(r)),'[]')from public.nerdout_reports r where status='open'));end if;
  if op='admin_approve_member'then
   if target is null or not exists(select 1 from public.nerdout_social_review_requests where user_id=target)then raise exception 'Solicitação não encontrada.';end if;
   insert into public.nerdout_social_members(user_id,safety_category,approved,guardian_verified,age_assured,approved_by,reviewed_at)
   values(target,args->>'category',true,coalesce((args->>'guardian_verified')::boolean,false),coalesce((args->>'age_assured')::boolean,false),uid,now())
   on conflict(user_id)do update set safety_category=excluded.safety_category,approved=true,guardian_verified=excluded.guardian_verified,age_assured=excluded.age_assured,approved_by=uid,reviewed_at=now();
   delete from public.nerdout_social_review_requests where user_id=target;return '{"updated":true}';end if;
  if op='admin_decide' then
   if args->>'kind'='post' then update public.nerdout_posts set status=case when(args->>'approve')::boolean then'published'else'removed'end where id=(args->>'id')::bigint;
   elsif args->>'kind'='comment' then update public.nerdout_comments set status=case when(args->>'approve')::boolean then'published'else'removed'end where id=(args->>'id')::bigint;
   elsif args->>'kind'='report' then update public.nerdout_reports set status=case when(args->>'approve')::boolean then'resolved'else'dismissed'end where id=(args->>'id')::bigint;end if;
   return '{"updated":true}';end if;
  raise exception 'Operação de moderação inválida.';
 end if;
 -- All remaining interaction writes require a reviewed beta account.
 if not public.nerdout_social_is_approved(uid)then raise exception 'Recursos sociais em beta: revisão de segurança da conta pendente.';end if;
 perform pg_advisory_xact_lock(hashtext(uid::text));
 if op in('follow','accept_follow')then
  if target is null or target=uid or public.nerdout_social_blocked(uid,target)or not public.nerdout_social_is_approved(target)then raise exception 'Interação não disponível.';end if;
  if op='accept_follow' then update public.nerdout_follows set status='accepted'where follower=target and following=uid;return '{"accepted":true}';end if;
  if(select count(*)from public.nerdout_follows where follower=uid and created_at>now()-interval'1 day')>=30 then raise exception 'Limite diário de novos seguidores atingido.';end if;
  insert into public.nerdout_follows values(uid,target,case when exists(select 1 from public.nerdout_profiles where user_id=target and visibility='public')then'accepted'else'pending'end,now())on conflict do nothing;return '{"requested":true}';
 elsif op in('post_create','comment_create')then
  body:=trim(args->>'body');if body is null or length(body)<1 then raise exception 'Escreva um texto.';end if;
  if op='post_create' then
   if length(body)>2000 then raise exception 'Use até 2000 caracteres.';end if;
   if args?'image_path'and nullif(args->>'image_path','')is not null then raise exception 'Fotos aguardam a implantação do processamento e revisão de mídia.';end if;
   if(select count(*)from public.nerdout_posts where author=uid and created_at>now()-interval'1 day')>=5 then raise exception 'Limite diário de publicações atingido.';end if;
   insert into public.nerdout_posts(author,body)values(uid,body)returning id into pid;return jsonb_build_object('id',pid,'status','pending');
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
  if op='dm_list'then select coalesce(jsonb_agg(row_to_json(r)),'[]')into result from(select id,body,created_at,sender=uid as own from public.nerdout_messages where thread_id=tid order by created_at desc limit 100)r;return result;end if;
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
commit;
