-- Flexible social beta: no human pre-approval, no posts/comments/post photos, E2E DMs.
begin;
create table if not exists public.nerdout_social_suspensions(user_id uuid primary key references auth.users(id) on delete cascade,reason text not null default '',created_at timestamptz not null default now());
create table if not exists public.nerdout_keys(user_id uuid primary key references auth.users(id) on delete cascade,public_key text not null check(length(public_key) between 20 and 2000),updated_at timestamptz not null default now());
alter table public.nerdout_social_suspensions enable row level security;
alter table public.nerdout_keys enable row level security;
revoke all on public.nerdout_social_suspensions,public.nerdout_keys from anon,authenticated;
alter table public.nerdout_messages drop constraint if exists nerdout_messages_body_check;
alter table public.nerdout_messages add constraint nerdout_messages_body_check check(length(body) between 1 and 8000);
drop table if exists public.nerdout_likes;
drop table if exists public.nerdout_comments;
drop table if exists public.nerdout_posts;
update public.nerdout_social_media set status='approved' where purpose in('avatar','cover') and status='pending';
delete from public.nerdout_social_media where purpose='post';

-- Self-declared age band from signup metadata. Not identity verification.
create or replace function public.nerdout_social_category(target uuid) returns text language sql stable security definer set search_path='' as $$
 select case coalesce((select raw_user_meta_data->>'age_band' from auth.users where id=target),'') when '18+' then 'adult' when '16-17' then 'teen' when '13-15' then 'teen' when '11-12' then 'child' else 'unknown' end;
$$;
create or replace function public.nerdout_social_is_approved(target uuid) returns boolean language sql stable security definer set search_path='' as $$
 select target is not null and exists(select 1 from auth.users where id=target) and not exists(select 1 from public.nerdout_social_suspensions where user_id=target);
$$;
-- Adults with adults; minors with minors. Never adult<->minor. Unknown age gets no DMs.
create or replace function public.nerdout_social_dm_allowed(x uuid,y uuid) returns boolean language sql stable security definer set search_path='' as $$
 select x<>y and public.nerdout_social_is_approved(x) and public.nerdout_social_is_approved(y) and not public.nerdout_social_blocked(x,y)
 and public.nerdout_social_category(x)<>'unknown' and public.nerdout_social_category(y)<>'unknown'
 and (public.nerdout_social_category(x)='adult')=(public.nerdout_social_category(y)='adult');
$$;
create or replace function public.nerdout_media_can_read(object_name text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.nerdout_social_media m where m.object_key=object_name and m.status='approved' and m.purpose in('avatar','cover') and(
  m.owner=auth.uid() or exists(select 1 from public.nerdout_social_admins where user_id=auth.uid()) or
  (public.nerdout_social_visible(m.owner) and exists(select 1 from public.nerdout_profiles p where p.user_id=m.owner and (m.object_key=p.avatar_path or m.object_key=p.cover_path)))));
$$;
commit;
select 'flexible social base ready' as result;
