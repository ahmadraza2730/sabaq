-- Exam datesheet, phone notifications and the campus book exchange.

-- ---------- Exams (datesheet) ----------
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  course text not null check (char_length(course) between 1 and 120),
  course_slug text check (char_length(course_slug) <= 120),
  kind text not null default 'Final' check (kind in ('Sessional I', 'Sessional II', 'Mid', 'Final', 'Quiz', 'Lab', 'Other')),
  starts_at timestamptz not null,
  room text check (char_length(room) <= 60),
  created_at timestamptz not null default now()
);
create index if not exists exams_user_time on public.exams (user_id, starts_at);
alter table public.exams enable row level security;
drop policy if exists "exams own rows" on public.exams;
create policy "exams own rows" on public.exams
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke all on public.exams from anon;
grant select, insert, update, delete on public.exams to authenticated;

-- ---------- Phone notifications (Web Push) ----------
create table if not exists public.push_subscriptions (
  endpoint text primary key check (char_length(endpoint) <= 1000),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
drop policy if exists "push own rows" on public.push_subscriptions;
create policy "push own rows" on public.push_subscriptions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- The daily reminder job proves itself with a secret kept here, outside the API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.app_secrets (
  name text primary key,
  value text not null
);
revoke all on private.app_secrets from public, anon, authenticated;

-- One row per phone, with what is due in the next day and exams in the next two.
create or replace function public.push_digest(p_secret text)
returns table (endpoint text, p256dh text, auth text, due_count int, first_due text, exam_count int, first_exam text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_secret is null or p_secret <> coalesce((select s.value from private.app_secrets s where s.name = 'push_cron'), '') then
    raise exception 'not allowed';
  end if;
  return query
  select s.endpoint, s.p256dh, s.auth,
    (select count(*)::int from public.tasks t where t.user_id = s.user_id and not t.done and t.due_at between now() - interval '1 hour' and now() + interval '1 day'),
    (select t.title from public.tasks t where t.user_id = s.user_id and not t.done and t.due_at between now() - interval '1 hour' and now() + interval '1 day' order by t.due_at limit 1),
    (select count(*)::int from public.exams e where e.user_id = s.user_id and e.starts_at between now() and now() + interval '2 days'),
    (select e.course || ' ' || e.kind from public.exams e where e.user_id = s.user_id and e.starts_at between now() and now() + interval '2 days' order by e.starts_at limit 1)
  from public.push_subscriptions s;
end;
$$;
revoke all on function public.push_digest(text) from public;
grant execute on function public.push_digest(text) to anon, authenticated;

-- The job removes phones that have unsubscribed.
create or replace function public.push_forget(p_secret text, p_endpoint text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_secret is null or p_secret <> coalesce((select s.value from private.app_secrets s where s.name = 'push_cron'), '') then
    raise exception 'not allowed';
  end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
end;
$$;
revoke all on function public.push_forget(text, text) from public;
grant execute on function public.push_forget(text, text) to anon, authenticated;

-- ---------- Book exchange ----------
create table if not exists public.book_listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  campus text not null check (campus in ('Islamabad', 'Lahore', 'Karachi', 'Peshawar', 'Chiniot-Faisalabad', 'Multan')),
  title text not null check (char_length(title) between 2 and 140),
  course text check (char_length(course) <= 120),
  offer text not null default 'sell' check (offer in ('sell', 'free', 'swap')),
  price int check (price is null or price between 0 and 100000),
  condition text not null default 'good' check (condition in ('new', 'good', 'used', 'notes')),
  details text check (char_length(details) <= 500),
  contact text not null check (char_length(contact) between 3 and 120),
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists book_listings_campus on public.book_listings (campus, is_open, created_at desc);
alter table public.book_listings enable row level security;
drop policy if exists "books readable by students" on public.book_listings;
create policy "books readable by students" on public.book_listings
  for select to authenticated using (is_open or user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "books own insert" on public.book_listings;
create policy "books own insert" on public.book_listings
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "books own update" on public.book_listings;
create policy "books own update" on public.book_listings
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "books own or admin delete" on public.book_listings;
create policy "books own or admin delete" on public.book_listings
  for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
revoke all on public.book_listings from anon;
grant select, insert, update, delete on public.book_listings to authenticated;

-- Usage counts for flashcards and CV reviews share code_runs.kind (added in 0009).
