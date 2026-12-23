-- Saved job match analyses. Row Level Security limits every user to their own rows.
create table public.analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  job_title text not null,
  job_description text not null,
  score numeric not null check (score between 0 and 100),
  result jsonb not null,
  status text not null default 'saved'
    check (status in ('saved', 'applied', 'interview', 'offer', 'rejected'))
);

create index analyses_user_created_idx on public.analyses (user_id, created_at desc);

alter table public.analyses enable row level security;

-- Signed-out visitors get no access at all
revoke all on public.analyses from anon;
grant select, insert, update, delete on public.analyses to authenticated;

create policy "Users can read their own analyses" on public.analyses
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Users can add their own analyses" on public.analyses
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Users can update their own analyses" on public.analyses
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own analyses" on public.analyses
  for delete to authenticated using ((select auth.uid()) = user_id);
