-- Meu Universo: quarto virtual montado a partir do que a pessoa FEZ (biblioteca sincronizada).
-- Visitas só com autorização (theme.room = 'public') e perfil visível para quem visita. Padrão: privado.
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
 if not public.nerdout_social_is_approved(uid) and vis='public' then raise exception 'Conta suspensa: o perfil só pode ficar privado.';end if;
 if jsonb_typeof(coalesce(input->'interests','[]'))<>'array' or jsonb_typeof(coalesce(input->'share_formats','[]'))<>'array' or jsonb_typeof(coalesce(input->'hidden_items','[]'))<>'array' then raise exception 'Listas inválidas.';end if;
 tags:=array(select jsonb_array_elements_text(coalesce(input->'interests','[]')));formats:=array(select jsonb_array_elements_text(coalesce(input->'share_formats','[]')));hidden:=array(select jsonb_array_elements_text(coalesce(input->'hidden_items','[]')));
 if cardinality(tags)>12 or exists(select 1 from unnest(tags) x where length(x)>45) or cardinality(hidden)>500 then raise exception 'Limite de interesses ou itens excedido.';end if;
 if not(formats <@ array['book','film','series','game','video','podcast','activity','channel','read']::text[]) then raise exception 'Formato inválido.';end if;
 settings:=coalesce(input->'theme','{}');
 if jsonb_typeof(settings)<>'object' or exists(select 1 from jsonb_object_keys(settings) k where k not in ('background','foreground','accent','cover','avatar','room')) then raise exception 'Tema inválido: código e URLs externos não são permitidos.';end if;
 foreach col in array array['background','foreground','accent'] loop if settings?col and settings->>col !~ '^#[0-9a-fA-F]{6}$' then raise exception 'Cor inválida.';end if;end loop;
 if settings?'cover' and settings->>'cover' not in ('stars','paper','grid','waves') then raise exception 'Capa inválida.';end if;
 if settings?'avatar' and settings->>'avatar' not in ('constellation','planet','rocket','book','controller','guitar','ball','dino','atom','upload') then raise exception 'Avatar inválido.';end if;
 if settings?'room' and settings->>'room' not in ('public','private') then raise exception 'Opção do quarto inválida.';end if;
 settings:='{"background":"#17151e","foreground":"#ffffff","accent":"#8a02fc","cover":"stars","avatar":"constellation","room":"private"}'::jsonb||settings;
 insert into public.nerdout_profiles(user_id,username,display_name,bio,interests,visibility,searchable,share_formats,hidden_items,show_progress,theme)
 values(uid,handle,name,coalesce(input->>'bio',''),tags,vis,coalesce((input->>'searchable')::boolean,false),formats,hidden,coalesce((input->>'show_progress')::boolean,false),settings)
 on conflict(user_id) do update set username=excluded.username,display_name=excluded.display_name,bio=excluded.bio,interests=excluded.interests,visibility=excluded.visibility,searchable=excluded.searchable,share_formats=excluded.share_formats,hidden_items=excluded.hidden_items,show_progress=excluded.show_progress,theme=excluded.theme,username_changed_at=case when nerdout_profiles.username<>excluded.username then now() else nerdout_profiles.username_changed_at end,updated_at=now();
 return jsonb_build_object('username',handle,'saved',true);
exception when unique_violation then raise exception 'Este identificador já está em uso.';
end $$;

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
  'done',(select coalesce(jsonb_agg(jsonb_build_object('id',i.key,'at',i.value->'doneAt')),'[]') from jsonb_each(case when jsonb_typeof(payload->'items')='object' then payload->'items' else '{}'::jsonb end) i
          where i.value->>'status'='done' and exists(select 1 from public.nerdout_social_catalog c where c.id=i.key and (own or c.min_age<=public.nerdout_social_min_age(auth.uid())))));
end $$;
revoke all on function public.nerdout_room(text) from public;
grant execute on function public.nerdout_room(text) to anon,authenticated;
commit;
select 'room ready' as result;
