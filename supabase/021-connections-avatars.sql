-- Conexões em forma de universo: cada pessoa vira um planeta com o avatar dela. Só acrescenta theme e avatar_path
-- (mesma regra de foto aprovada da busca) à operação 'connections' de 020. Requer 020.
begin;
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
   select p.username, p.display_name, p.theme,
    case when exists(select 1 from public.nerdout_social_media m where m.object_key=p.avatar_path and m.status='approved') then p.avatar_path end as avatar_path,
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
commit;
select 'connections avatars ready' as result;
