-- ORBIT initial schema
-- Run in the Supabase SQL editor (or via `supabase db push`).
-- Safe to run once on a fresh project.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  handle text not null default '',
  focus text not null default 'Creative studio',
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  folder text not null default 'Inbox',
  tags text[] not null default '{}',
  favorite boolean not null default false,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.outputs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.projects (id) on delete cascade,
  tool text not null check (tool in ('writer', 'content', 'slides', 'website', 'video', 'image')),
  title text not null check (char_length(title) between 1 and 200),
  prompt text not null default '',
  kind text not null check (kind in ('text', 'image')),
  content text not null,
  share_token text unique,
  created_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('project', 'output', 'account')),
  label text not null,
  project_id uuid references public.projects (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists projects_user_updated_idx on public.projects (user_id, updated_at desc);
create index if not exists projects_user_folder_idx on public.projects (user_id, folder);
create index if not exists outputs_user_created_idx on public.outputs (user_id, created_at desc);
create index if not exists outputs_user_tool_idx on public.outputs (user_id, tool);
create index if not exists outputs_project_idx on public.outputs (project_id);
create index if not exists activities_user_created_idx on public.activities (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_touch_updated_at on public.projects;
create trigger projects_touch_updated_at
  before update on public.projects
  for each row execute function public.touch_updated_at();

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Profile bootstrap on signup
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, handle)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'handle', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.outputs enable row level security;
alter table public.activities enable row level security;

drop policy if exists "profiles are private" on public.profiles;
create policy "profiles are private"
  on public.profiles for all
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "projects are private" on public.projects;
create policy "projects are private"
  on public.projects for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "outputs are private" on public.outputs;
create policy "outputs are private"
  on public.outputs for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Public read-only access is limited to outputs that were explicitly shared.
drop policy if exists "shared outputs are readable" on public.outputs;
create policy "shared outputs are readable"
  on public.outputs for select
  to anon, authenticated
  using (share_token is not null);

drop policy if exists "activities are private" on public.activities;
create policy "activities are private"
  on public.activities for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Grants (RLS still applies)
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.outputs to authenticated;
grant select on public.outputs to anon;
grant select, insert, update, delete on public.activities to authenticated;

-- ---------------------------------------------------------------------------
-- Storage (optional, for exporting large image outputs later)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('orbit-assets', 'orbit-assets', false)
on conflict (id) do nothing;

drop policy if exists "orbit assets are private to owner" on storage.objects;
create policy "orbit assets are private to owner"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'orbit-assets' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'orbit-assets' and (storage.foldername(name))[1] = auth.uid()::text);
