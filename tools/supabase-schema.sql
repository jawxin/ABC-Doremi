-- Student Case Dashboard: Supabase schema (run once in the SQL Editor)
-- Safe to re-run: objects are created only if missing.

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text,
  data jsonb not null default '{}'::jsonb,
  is_advisor boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.students enable row level security;

-- True when the signed-in user's email belongs to an advisor row
create or replace function public.is_advisor()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.students
    where lower(email) = lower(auth.jwt() ->> 'email') and is_advisor
  );
$$;

grant execute on function public.is_advisor() to authenticated;
grant select on public.students to authenticated;

-- Each student reads only their own row; advisors read every row
drop policy if exists "students read own or advisor" on public.students;
create policy "students read own or advisor" on public.students
  for select to authenticated
  using (lower(email) = lower(auth.jwt() ->> 'email') or public.is_advisor());

-- Seed rows (replace with real ones):
-- insert into public.students (email, name, data, is_advisor)
-- values ('student@example.com', 'Student Name', '{"profile":{}}'::jsonb, false);
-- insert into public.students (email, name, is_advisor)
-- values ('advisor@example.com', 'Advisor Name', true)
-- on conflict (email) do update set is_advisor = true;
