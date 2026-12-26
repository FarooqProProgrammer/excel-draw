create table public.drawings (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default (auth.jwt() ->> 'sub'),
  title text not null default 'Untitled Sketch',
  elements jsonb not null default '[]'::jsonb,
  thumbnail text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index drawings_user_updated on public.drawings (user_id, updated_at desc);

alter table public.drawings enable row level security;

revoke all on public.drawings from anon;
grant select, insert, update, delete on public.drawings to authenticated;

create policy "read own" on public.drawings for select to authenticated
  using (user_id = (select auth.jwt() ->> 'sub'));
create policy "insert own" on public.drawings for insert to authenticated
  with check (user_id = (select auth.jwt() ->> 'sub'));
create policy "update own" on public.drawings for update to authenticated
  using (user_id = (select auth.jwt() ->> 'sub'))
  with check (user_id = (select auth.jwt() ->> 'sub'));
create policy "delete own" on public.drawings for delete to authenticated
  using (user_id = (select auth.jwt() ->> 'sub'));
