-- Additive social foundation. Existing authentication/library tables are not modified.
-- Public release is gated on an independently reviewed safety membership.
begin;
create table public.nerdout_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 username text not null unique check(username ~ '^[a-z][a-z0-9_]{2,23}$'),
 display_name text not null check(length(display_name) between 1 and 40),
 bio text not null default '' check(length(bio)<=180),
 interests text[] not null default '{}' check(cardinality(interests)<=12),
 visibility text not null default 'private' check(visibility in ('private','public')),
 searchable boolean not null default false,
 share_formats text[] not null default '{}' check(share_formats <@ array['book','film','series','game','video','podcast','activity','channel','read']::text[]),
 hidden_items text[] not null default '{}' check(cardinality(hidden_items)<=500),
 show_progress boolean not null default false,
 theme jsonb not null default '{"background":"#17151e","foreground":"#ffffff","accent":"#8a02fc","cover":"stars"}',
 username_changed_at timestamptz not null default now(),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table public.nerdout_social_members (
 user_id uuid primary key references auth.users(id) on delete cascade,
 safety_category text not null check(safety_category in ('adult','teen','child')),
 approved boolean not null default false,
 guardian_verified boolean not null default false,
 age_assured boolean not null default false,
 approved_by uuid references auth.users(id),reviewed_at timestamptz
);
create table public.nerdout_social_catalog (
 id text primary key,title text not null,kind text not null,min_age int not null default 18
);
create table public.nerdout_social_admins (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.nerdout_profiles enable row level security;
alter table public.nerdout_social_members enable row level security;
alter table public.nerdout_social_catalog enable row level security;
alter table public.nerdout_social_admins enable row level security;
revoke all on public.nerdout_profiles,public.nerdout_social_members,public.nerdout_social_catalog,public.nerdout_social_admins from anon,authenticated;

create function public.nerdout_social_is_approved(target uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.nerdout_social_members m where m.user_id=target and m.approved and m.reviewed_at is not null and (m.safety_category<>'child' or m.guardian_verified));
$$;
revoke all on function public.nerdout_social_is_approved(uuid) from public;

create function public.nerdout_profile_save(input jsonb) returns jsonb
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
 return jsonb_build_object('username',handle,'saved',true);
exception when unique_violation then raise exception 'Este identificador já está em uso.';
end $$;
revoke all on function public.nerdout_profile_save(jsonb) from public;
grant execute on function public.nerdout_profile_save(jsonb) to authenticated;

create function public.nerdout_profile_get(handle text default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare p public.nerdout_profiles; own boolean; shared jsonb; payload jsonb;
begin
 if handle is null then select * into p from public.nerdout_profiles where user_id=auth.uid();
 else select * into p from public.nerdout_profiles where username=lower(handle);end if;
 if p.user_id is null then return null;end if;
 own:=coalesce(auth.uid()=p.user_id,false);
 if not own and (p.visibility<>'public' or not public.nerdout_social_is_approved(p.user_id)) then return null;end if;
 select l.payload into payload from public.nerdout_library l where l.user_id=p.user_id;
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'kind',c.kind,'status',e.value->>'status') order by c.title),'[]') into shared
 from jsonb_each(case when jsonb_typeof(payload->'items')='object' then payload->'items' else '{}'::jsonb end) e
 join public.nerdout_social_catalog c on c.id=e.key
 where c.kind=any(p.share_formats) and not(c.id=any(p.hidden_items)) and e.value->>'status' in ('saved','started','done');
 return jsonb_build_object('username',p.username,'display_name',p.display_name,'bio',p.bio,'interests',p.interests,'visibility',p.visibility,'searchable',p.searchable,'show_progress',p.show_progress,'theme',p.theme,'library',shared,'owner',own,'reviewed',public.nerdout_social_is_approved(p.user_id))
 ||case when own then jsonb_build_object('share_formats',p.share_formats,'hidden_items',p.hidden_items,'username_change_available_at',p.username_changed_at+interval '7 days') else '{}'::jsonb end;
end $$;
revoke all on function public.nerdout_profile_get(text) from public;
grant execute on function public.nerdout_profile_get(text) to anon,authenticated;

create function public.nerdout_profile_search(term text) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(row_to_json(r)),'[]') from (
 select p.username,p.display_name,p.interests,p.theme from public.nerdout_profiles p
 where length(trim(term)) between 2 and 50 and p.visibility='public' and p.searchable and public.nerdout_social_is_approved(p.user_id)
 and (p.username ilike '%'||left(term,50)||'%' or p.display_name ilike '%'||left(term,50)||'%')
 order by p.username limit 20) r;
$$;
revoke all on function public.nerdout_profile_search(text) from public;
grant execute on function public.nerdout_profile_search(text) to anon,authenticated;
commit;
select 'Profile foundation ready; public release still safety-gated' as result;
