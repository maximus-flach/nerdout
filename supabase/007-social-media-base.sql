begin;
alter table public.nerdout_reports add column evidence jsonb not null default '{}';
alter table public.nerdout_profiles add column avatar_path text,add column cover_path text;
create table public.nerdout_social_media(object_key text primary key,owner uuid not null references auth.users(id)on delete cascade,purpose text not null check(purpose in('avatar','cover','post')),status text not null default 'pending'check(status in('pending','approved','removed')),created_at timestamptz not null default now());
alter table public.nerdout_social_media enable row level security;
revoke all on public.nerdout_social_media from anon,authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)values('nerdout-social','nerdout-social',false,2097152,array['image/jpeg'])on conflict(id)do nothing;
create function public.nerdout_media_can_read(object_name text)returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.nerdout_social_media m where m.object_key=object_name and(
 m.owner=auth.uid() or exists(select 1 from public.nerdout_social_admins where user_id=auth.uid())or
 (m.status='approved'and public.nerdout_social_visible(m.owner)and(
 exists(select 1 from public.nerdout_profiles p where p.user_id=m.owner and(m.object_key=p.avatar_path or m.object_key=p.cover_path))or exists(select 1 from public.nerdout_posts p where p.author=m.owner and p.image_path=m.object_key and p.status='published')))));
$$;
create function public.nerdout_media_can_upload()returns boolean language sql stable security definer set search_path='' as $$
 select public.nerdout_social_is_approved(auth.uid()) and(select count(*)from storage.objects where bucket_id='nerdout-social'and split_part(name,'/',1)=auth.uid()::text and created_at>now()-interval'1 day')<10;
$$;
revoke all on function public.nerdout_media_can_read(text),public.nerdout_media_can_upload()from public;
grant execute on function public.nerdout_media_can_read(text)to anon,authenticated;
grant execute on function public.nerdout_media_can_upload()to authenticated;
create policy nerdout_media_insert on storage.objects for insert to authenticated with check(bucket_id='nerdout-social'and split_part(name,'/',1)=auth.uid()::text and name~'^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'and public.nerdout_media_can_upload());
create policy nerdout_media_read on storage.objects for select to anon,authenticated using(bucket_id='nerdout-social'and(split_part(name,'/',1)=auth.uid()::text or public.nerdout_media_can_read(name)));
create policy nerdout_media_delete on storage.objects for delete to authenticated using(bucket_id='nerdout-social'and split_part(name,'/',1)=auth.uid()::text);
commit;
