-- Avatars: animated presets (theme.avatar) or an uploaded image (13+), visible immediately, reportable.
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
 if jsonb_typeof(settings)<>'object' or exists(select 1 from jsonb_object_keys(settings) k where k not in ('background','foreground','accent','cover','avatar')) then raise exception 'Tema inválido: código e URLs externos não são permitidos.';end if;
 foreach col in array array['background','foreground','accent'] loop if settings?col and settings->>col !~ '^#[0-9a-fA-F]{6}$' then raise exception 'Cor inválida.';end if;end loop;
 if settings?'cover' and settings->>'cover' not in ('stars','paper','grid','waves') then raise exception 'Capa inválida.';end if;
 if settings?'avatar' and settings->>'avatar' not in ('constellation','planet','rocket','book','controller','guitar','ball','dino','atom','upload') then raise exception 'Avatar inválido.';end if;
 settings:='{"background":"#17151e","foreground":"#ffffff","accent":"#8a02fc","cover":"stars","avatar":"constellation"}'::jsonb||settings;
 insert into public.nerdout_profiles(user_id,username,display_name,bio,interests,visibility,searchable,share_formats,hidden_items,show_progress,theme)
 values(uid,handle,name,coalesce(input->>'bio',''),tags,vis,coalesce((input->>'searchable')::boolean,false),formats,hidden,coalesce((input->>'show_progress')::boolean,false),settings)
 on conflict(user_id) do update set username=excluded.username,display_name=excluded.display_name,bio=excluded.bio,interests=excluded.interests,visibility=excluded.visibility,searchable=excluded.searchable,share_formats=excluded.share_formats,hidden_items=excluded.hidden_items,show_progress=excluded.show_progress,theme=excluded.theme,username_changed_at=case when nerdout_profiles.username<>excluded.username then now() else nerdout_profiles.username_changed_at end,updated_at=now();
 return jsonb_build_object('username',handle,'saved',true);
exception when unique_violation then raise exception 'Este identificador já está em uso.';
end $$;

-- Uploads: 13+ by self-declared band, not suspended, max 10/day. Bucket only accepts JPEG ≤2 MB (client re-encodes, strips metadata).
create or replace function public.nerdout_media_can_upload() returns boolean language sql stable security definer set search_path='' as $$
 select public.nerdout_social_is_approved(auth.uid()) and public.nerdout_social_min_age(auth.uid())>=13
 and (select count(*) from storage.objects where bucket_id='nerdout-social' and split_part(name,'/',1)=auth.uid()::text and created_at>now()-interval '1 day')<10;
$$;
create or replace function public.nerdout_media_can_read(object_name text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.nerdout_social_media m join public.nerdout_profiles p on p.user_id=m.owner and p.avatar_path=m.object_key
  where m.object_key=object_name and m.status='approved' and m.purpose='avatar' and (m.owner=auth.uid() or public.nerdout_social_visible(m.owner)));
$$;
create or replace function public.nerdout_avatar_register(p_key text) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null or public.nerdout_social_min_age(uid)<13 or not public.nerdout_social_is_approved(uid) then raise exception 'Envio de foto não permitido para esta conta.';end if;
 if split_part(p_key,'/',1)<>uid::text or p_key!~'^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$' then raise exception 'Imagem inválida.';end if;
 if not exists(select 1 from storage.objects where bucket_id='nerdout-social' and name=p_key and metadata->>'mimetype'='image/jpeg') then raise exception 'Upload JPEG não encontrado.';end if;
 if not exists(select 1 from public.nerdout_profiles where user_id=uid) then raise exception 'Salve o perfil antes de enviar a foto.';end if;
 update public.nerdout_social_media set status='removed' where owner=uid and purpose='avatar' and object_key<>p_key;
 insert into public.nerdout_social_media(object_key,owner,purpose,status) values(p_key,uid,'avatar','approved') on conflict on constraint nerdout_social_media_pkey do update set status='approved';
 update public.nerdout_profiles set avatar_path=p_key,theme=theme||'{"avatar":"upload"}' where user_id=uid;
 return jsonb_build_object('object_key',p_key);
end $$;
drop function if exists public.nerdout_avatar_register_old(text);
revoke all on function public.nerdout_avatar_register(text) from public,anon;
grant execute on function public.nerdout_avatar_register(text) to authenticated;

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
 return jsonb_build_object('username',p.username,'display_name',p.display_name,'bio',p.bio,'interests',p.interests,'visibility',p.visibility,'searchable',p.searchable,'show_progress',p.show_progress,'theme',p.theme,'library',shared,'owner',own,
  'avatar_path',case when exists(select 1 from public.nerdout_social_media m where m.object_key=p.avatar_path and m.status='approved') then p.avatar_path end)
 ||case when own then jsonb_build_object('share_formats',p.share_formats,'hidden_items',p.hidden_items,'username_change_available_at',p.username_changed_at+interval '7 days','can_upload',public.nerdout_social_min_age(p.user_id)>=13) else '{}'::jsonb end;
end $$;

create or replace function public.nerdout_profile_search(term text) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(row_to_json(r)),'[]') from (
 select p.username,p.display_name,p.interests,p.theme,case when exists(select 1 from public.nerdout_social_media m where m.object_key=p.avatar_path and m.status='approved') then p.avatar_path end as avatar_path from public.nerdout_profiles p
 where length(trim(term)) between 2 and 50 and p.visibility='public' and p.searchable and not public.nerdout_social_blocked(auth.uid(),p.user_id) and public.nerdout_social_is_approved(p.user_id)
 and (p.username ilike '%'||left(term,50)||'%' or p.display_name ilike '%'||left(term,50)||'%')
 order by p.username limit 20) r;
$$;
commit;
select 'avatars ready' as result;
