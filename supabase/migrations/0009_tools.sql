-- Sabaq tools: notifications, timetable and attendance, course tips from
-- seniors, events, practice leaderboard, and usage counts for mock exams.

-- ---------- Notifications ----------
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text not null check (char_length(key) between 1 and 120),
  kind text not null check (kind in ('due', 'overdue', 'event', 'tip', 'review', 'system')),
  title text not null check (char_length(title) between 1 and 200),
  body text check (char_length(body) <= 500),
  link text check (char_length(link) <= 300),
  read boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, key)
);
create index if not exists notifications_user_time on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists "notifications own rows" on public.notifications;
create policy "notifications own rows" on public.notifications
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke all on public.notifications from anon;
grant select, insert, update, delete on public.notifications to authenticated;

-- Admins tell a student their tip or event was reviewed.
create or replace function public.notify_user(target uuid, n_key text, n_kind text, n_title text, n_body text, n_link text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can notify other users';
  end if;
  insert into public.notifications (user_id, key, kind, title, body, link)
  values (target, n_key, n_kind, n_title, n_body, n_link)
  on conflict (user_id, key) do nothing;
end;
$$;
revoke all on function public.notify_user(uuid, text, text, text, text, text) from public, anon;
grant execute on function public.notify_user(uuid, text, text, text, text, text) to authenticated;

-- ---------- Timetable and attendance ----------
create table if not exists public.timetable_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  course_label text not null check (char_length(course_label) between 1 and 80),
  course_id uuid references public.courses (id) on delete set null,
  day smallint not null check (day between 1 and 7), -- 1 = Monday
  starts_at time not null,
  ends_at time not null check (ends_at > starts_at),
  room text check (char_length(room) <= 40),
  kind text not null default 'lecture' check (kind in ('lecture', 'lab')),
  created_at timestamptz not null default now()
);
create index if not exists timetable_user on public.timetable_entries (user_id, day, starts_at);
alter table public.timetable_entries enable row level security;
drop policy if exists "timetable own rows" on public.timetable_entries;
create policy "timetable own rows" on public.timetable_entries
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke all on public.timetable_entries from anon;
grant select, insert, update, delete on public.timetable_entries to authenticated;

create table if not exists public.attendance_marks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry_id uuid not null references public.timetable_entries (id) on delete cascade,
  on_date date not null,
  present boolean not null,
  created_at timestamptz not null default now(),
  unique (entry_id, on_date)
);
alter table public.attendance_marks enable row level security;
drop policy if exists "attendance own rows" on public.attendance_marks;
create policy "attendance own rows" on public.attendance_marks
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke all on public.attendance_marks from anon;
grant select, insert, update, delete on public.attendance_marks to authenticated;

-- ---------- Course tips from seniors ----------
create table if not exists public.course_tips (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workload smallint not null check (workload between 1 and 5),
  difficulty smallint not null check (difficulty between 1 and 5),
  body text not null check (char_length(body) between 30 and 1500),
  taken text check (char_length(taken) <= 30),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
create index if not exists course_tips_course on public.course_tips (course_id, status);
alter table public.course_tips enable row level security;
drop policy if exists "tips readable" on public.course_tips;
create policy "tips readable" on public.course_tips
  for select using (status = 'approved' or author_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "tips insert own" on public.course_tips;
create policy "tips insert own" on public.course_tips
  for insert to authenticated with check (author_id = (select auth.uid()) and status = 'pending');
drop policy if exists "tips admin review" on public.course_tips;
create policy "tips admin review" on public.course_tips
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "tips delete own" on public.course_tips;
create policy "tips delete own" on public.course_tips
  for delete to authenticated using (author_id = (select auth.uid()) or (select public.is_admin()));
grant select on public.course_tips to anon;
grant select, insert, update, delete on public.course_tips to authenticated;

-- ---------- Events and opportunities ----------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 4 and 120),
  kind text not null check (kind in ('competition', 'hackathon', 'workshop', 'talk', 'job_fair', 'internship', 'society', 'other')),
  starts_at timestamptz not null,
  ends_at timestamptz,
  campus text check (campus in ('Islamabad', 'Lahore', 'Karachi', 'Peshawar', 'Chiniot-Faisalabad', 'Multan', 'Online', 'Other')),
  location text check (char_length(location) <= 120),
  link text check (link ~ '^https?://' and char_length(link) <= 300),
  description text check (char_length(description) <= 1000),
  submitted_by uuid default auth.uid() references auth.users (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);
create index if not exists events_time on public.events (status, starts_at);
alter table public.events enable row level security;
drop policy if exists "events readable" on public.events;
create policy "events readable" on public.events
  for select using (status = 'approved' or submitted_by = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "events insert own" on public.events;
create policy "events insert own" on public.events
  for insert to authenticated with check (submitted_by = (select auth.uid()) and status = 'pending');
drop policy if exists "events admin" on public.events;
create policy "events admin" on public.events
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "events delete" on public.events;
create policy "events delete" on public.events
  for delete to authenticated using (submitted_by = (select auth.uid()) or (select public.is_admin()));
grant select on public.events to anon;
grant select, insert, update, delete on public.events to authenticated;

-- ---------- Practice leaderboard ----------
alter table public.profiles add column if not exists show_on_leaderboard boolean not null default true;
grant update (show_on_leaderboard) on public.profiles to authenticated;

-- First name and last initial only, for students who have not opted out.
create or replace function public.practice_leaderboard(max_rows int default 50)
returns table (display_name text, solved int, last_solved timestamptz, is_me boolean)
language sql
stable
security definer
set search_path = public
as $$
  select
    split_part(trim(p.full_name), ' ', 1)
      || case when position(' ' in trim(p.full_name)) > 0
              then ' ' || left(split_part(trim(p.full_name), ' ', array_length(string_to_array(trim(p.full_name), ' '), 1)), 1) || '.'
              else '' end as display_name,
    count(*)::int as solved,
    max(s.solved_at) as last_solved,
    s.user_id = auth.uid() as is_me
  from public.practice_solved s
  join public.profiles p on p.id = s.user_id
  where p.show_on_leaderboard or s.user_id = auth.uid()
  group by s.user_id, p.full_name
  order by solved desc, last_solved asc
  limit least(greatest(max_rows, 1), 100);
$$;
revoke all on function public.practice_leaderboard(int) from public;
grant execute on function public.practice_leaderboard(int) to anon, authenticated;

-- ---------- Usage counts for AI tools (mock exams) ----------
alter table public.code_runs add column if not exists kind text not null default 'run';
create index if not exists code_runs_user_kind_time on public.code_runs (user_id, kind, created_at desc);
