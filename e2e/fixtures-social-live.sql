-- Cópia (somente leitura) das funções de produção usadas pelo teste PGlite de 020. Atualize se 015/010 mudarem.
CREATE OR REPLACE FUNCTION public.nerdout_news(since timestamp with time zone DEFAULT (now() - '1 day'::interval))
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$;

CREATE OR REPLACE FUNCTION public.nerdout_social_category(target uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select case coalesce((select raw_user_meta_data->>'age_band' from auth.users where id=target),'') when '18+' then 'adult' when '16-17' then 'teen' when '13-15' then 'teen' when '11-12' then 'child' else 'unknown' end;
$function$;

CREATE OR REPLACE FUNCTION public.nerdout_social_min_age(target uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select case coalesce((select raw_user_meta_data->>'age_band' from auth.users where id=target),'') when '18+' then 18 when '16-17' then 16 when '13-15' then 13 else 11 end;
$function$;

CREATE OR REPLACE FUNCTION public.nerdout_social_mutual(x uuid, y uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select x<>y and exists(select 1 from public.nerdout_follows where follower=x and following=y and status='accepted')
 and exists(select 1 from public.nerdout_follows where follower=y and following=x and status='accepted');
$function$;

CREATE OR REPLACE FUNCTION public.nerdout_social_visible(target uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select coalesce(auth.uid()=target,false) or (public.nerdout_social_is_approved(target) and not public.nerdout_social_blocked(auth.uid(),target) and exists(select 1 from public.nerdout_profiles p where p.user_id=target and (p.visibility='public' or exists(select 1 from public.nerdout_follows f where f.follower=auth.uid() and f.following=target and f.status='accepted'))));$function$;
