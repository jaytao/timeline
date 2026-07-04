-- Extensions
create extension if not exists citext;
create extension if not exists btree_gist;

-- profiles: one row per auth user, public-facing identity
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username citext not null unique,
  display_name text,
  avatar_url text,
  bio text,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- entries: a diary entry and/or photo set attached to a date or date range
create table entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text,
  body text,
  start_date date not null,
  end_date date not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint entries_date_range_valid check (end_date >= start_date)
);

create index entries_user_start_date_idx on entries (user_id, start_date desc);
create index entries_daterange_idx on entries using gist (daterange(start_date, end_date, '[]'));

-- photos: always children of an entry
create table photos (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references entries (id) on delete cascade,
  storage_path text not null,
  width int,
  height int,
  position int not null default 0,
  taken_at timestamptz,
  created_at timestamptz not null default now()
);

create index photos_entry_id_idx on photos (entry_id, position);

-- keep updated_at fresh
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_set_updated_at
  before update on profiles
  for each row execute function set_updated_at();

create trigger entries_set_updated_at
  before update on entries
  for each row execute function set_updated_at();

-- auto-create a profile row when a new auth user signs up
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username)
  values (new.id, 'user_' || substr(new.id::text, 1, 8));
  return new;
end;
$$ language plpgsql security definer set search_path = public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- storage bucket for photos (private; access via signed URLs only)
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;
