-- PEGAS AI user profiles
-- Run this migration in Supabase after review

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text default 'student',
  created_at timestamp with time zone default now()
);

alter table profiles enable row level security;

create policy "Users can read own profile"
on profiles
for select
using (auth.uid() = id);
