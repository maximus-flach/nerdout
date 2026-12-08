-- Meu Universo 3D: layout do quarto (móveis, posição, cores). Leitura por visitantes segue a mesma autorização de 013.
begin;
create table if not exists public.nerdout_room_layouts(user_id uuid primary key references auth.users(id) on delete cascade, layout jsonb not null, updated_at timestamptz not null default now());
alter table public.nerdout_room_layouts enable row level security;
revoke all on public.nerdout_room_layouts from anon,authenticated;

create or replace function public.nerdout_room_save(layout jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'Entre na conta para salvar o quarto.';end if;
 if jsonb_typeof(layout)<>'object' or octet_length(layout::text)>24000 or jsonb_typeof(layout->'items')<>'array' or jsonb_array_length(layout->'items')>80 then raise exception 'Quarto inválido.';end if;
 if exists(select 1 from jsonb_array_elements(layout->'items') i where jsonb_typeof(i)<>'object' or coalesce(i->>'t','')!~'^[a-z0-9-]{2,24}$') then raise exception 'Objeto inválido.';end if;
 insert into public.nerdout_room_layouts(user_id,layout) values(uid,layout) on conflict(user_id) do update set layout=excluded.layout,updated_at=now();
 return '{"saved":true}';
end $$;
revoke all on function public.nerdout_room_save(jsonb) from public,anon;
grant execute on function public.nerdout_room_save(jsonb) to authenticated;

create or replace function public.nerdout_room(handle text default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare target uuid; own boolean; payload jsonb; quests int;
begin
 if handle is null then target:=auth.uid(); else select user_id into target from public.nerdout_profiles where username=lower(handle); end if;
 if target is null then return null; end if;
 own:=coalesce(auth.uid()=target,false);
 if not own and not (public.nerdout_social_visible(target) and exists(select 1 from public.nerdout_profiles where user_id=target and theme->>'room'='public')) then return jsonb_build_object('allowed',false); end if;
 select l.payload into payload from public.nerdout_library l where l.user_id=target;
 select count(*) into quests from public.nerdout_quests q where target in(q.creator,q.partner) and q.status='active'
   and public.nerdout_quest_done(q.creator,q.started_at,q.started_at+make_interval(days=>q.days))+public.nerdout_quest_done(q.partner,q.started_at,q.started_at+make_interval(days=>q.days))>=q.goal;
 return jsonb_build_object('allowed',true,'owner',own,'quests_done',quests,
  'layout',(select layout from public.nerdout_room_layouts where user_id=target),
  'done',(select coalesce(jsonb_agg(jsonb_build_object('id',i.key,'at',i.value->'doneAt')),'[]') from jsonb_each(case when jsonb_typeof(payload->'items')='object' then payload->'items' else '{}'::jsonb end) i
          where i.value->>'status'='done' and exists(select 1 from public.nerdout_social_catalog c where c.id=i.key and (own or c.min_age<=public.nerdout_social_min_age(auth.uid())))));
end $$;
commit;
select 'room layouts ready' as result;
