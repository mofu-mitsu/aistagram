-- AIスタグラム公開版 — Supabase schema
-- Run in the Supabase SQL editor (Dashboard -> SQL Editor -> New query).
-- Requires Supabase Auth (Google provider) to be enabled first.
-- Every table is owner-only via RLS: a user can only read/write their own rows.
-- NOTE: do not run this against the TypeDrift production project. This schema
-- belongs in a NEW Supabase project for AIスタグラム (see README.md — the
-- free tier allows 2 active projects and the existing org may already be
-- full, so check at creation time).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'わたし',
  handle text not null default 'me',
  avatar_url text,
  avatar_emoji text default '🙂',
  bio text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -------------------------------------------------------------- characters
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  handle text not null,
  icon_emoji text default '🙂',
  icon_url text,
  tags text[] not null default '{}',
  first_person text not null default '私',
  endings text not null default '',
  catchphrase text not null default '',
  likes text not null default '',
  param_speed int not null default 50 check (param_speed between 0 and 100),
  param_frequency int not null default 50 check (param_frequency between 0 and 100),
  param_praise_vs_tease int not null default 50 check (param_praise_vs_tease between 0 and 100),
  param_emoji int not null default 50 check (param_emoji between 0 and 100),
  is_preset boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists characters_owner_idx on public.characters (owner_id);

-- ------------------------------------------------------------------- posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  author_type text not null default 'me' check (author_type in ('me', 'character')),
  author_character_id uuid references public.characters (id) on delete cascade,
  image_url text,
  illustration_id text,
  caption text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists posts_owner_idx on public.posts (owner_id, created_at desc);

-- --------------------------------------------------------------- reactions
create table if not exists public.reactions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  character_id uuid not null references public.characters (id) on delete cascade,
  scheduled_at timestamptz not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists reactions_due_idx on public.reactions (owner_id, scheduled_at) where not done;

-- ---------------------------------------------------------------- comments
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  character_id uuid references public.characters (id) on delete cascade,
  author_type text not null default 'character' check (author_type in ('me', 'character')),
  body text not null,
  scheduled_at timestamptz,
  done boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);

-- ------------------------------------------------------------ notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('like', 'comment', 'follow', 'dm', 'post', 'system')),
  post_id uuid references public.posts (id) on delete cascade,
  character_id uuid references public.characters (id) on delete cascade,
  body text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_owner_idx on public.notifications (owner_id, created_at desc);

-- --------------------------------------------------------- dm_threads / messages
create table if not exists public.dm_threads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  character_id uuid not null references public.characters (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (owner_id, character_id)
);
create table if not exists public.dm_messages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  thread_id uuid not null references public.dm_threads (id) on delete cascade,
  sender text not null check (sender in ('me', 'character')),
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists dm_messages_thread_idx on public.dm_messages (thread_id, created_at);

-- ------------------------------------------------------------------ stories
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  author_type text not null default 'character' check (author_type in ('me', 'character')),
  author_character_id uuid references public.characters (id) on delete cascade,
  image_url text,
  illustration_id text,
  text text not null default '',
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists stories_owner_idx on public.stories (owner_id, created_at desc);

-- --------------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.characters enable row level security;
alter table public.posts enable row level security;
alter table public.reactions enable row level security;
alter table public.comments enable row level security;
alter table public.notifications enable row level security;
alter table public.dm_threads enable row level security;
alter table public.dm_messages enable row level security;
alter table public.stories enable row level security;

-- Owner-only policies (auth.uid() = the signed-in user). No shared/public reads.
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "own characters" on public.characters
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "own posts" on public.posts
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "own reactions" on public.reactions
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "own comments" on public.comments
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "own notifications" on public.notifications
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "own dm_threads" on public.dm_threads
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "own dm_messages" on public.dm_messages
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "own stories" on public.stories
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- ------------------------------------------------- updated_at maintenance
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
drop trigger if exists characters_touch on public.characters;
create trigger characters_touch before update on public.characters
  for each row execute function public.touch_updated_at();
