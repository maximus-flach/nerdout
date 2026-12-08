create table public.nerdout_social_review_requests(user_id uuid primary key references auth.users(id) on delete cascade,created_at timestamptz not null default now());
alter table public.nerdout_social_review_requests enable row level security;
revoke all on public.nerdout_social_review_requests from anon,authenticated;
