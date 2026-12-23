-- Run once in Supabase SQL Editor

create table if not exists projects (
  user_id text primary key,
  name text not null default 'Untitled App',
  files jsonb not null default '[]'::jsonb,
  messages jsonb not null default '[]'::jsonb,
  backend_type text not null default 'none',
  active_skill_id text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists skills (
  id text primary key,
  user_id text not null,
  name text not null,
  description text not null default '',
  instructions text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists skills_user_id_idx on skills (user_id);

-- Permanent published apps (never expire)
create table if not exists published_apps (
  slug text primary key,
  user_id text not null,
  name text not null default 'Published App',
  html text not null,
  project_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists published_apps_user_id_idx on published_apps (user_id);

create table if not exists env_secrets (
  id text primary key,
  user_id text not null,
  key_name text not null,
  key_value text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, key_name)
);

create index if not exists env_secrets_user_id_idx on env_secrets (user_id);
