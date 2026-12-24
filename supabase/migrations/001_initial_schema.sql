-- EDUVORA initial Supabase schema
-- Apply in Supabase SQL Editor for the EDUVORA project only.
-- This migration is safe to re-run. It does not create or expose a service-role key.
begin;

-- Existing installations may contain legacy RLS policies that depend on columns
-- being upgraded below (including chapters.exam_id). Remove policies from the
-- tables managed by this migration first; the intended policies are recreated
-- in section 8. This also prevents stale permissive policies surviving upgrades.
do $$
declare
  t text;
  p record;
begin
  foreach t in array array[
    'examinations','subjects','chapters','chapter_notes','chapter_learning_notes',
    'chapter_learning_formulas','chapter_learning_videos',
    'practice_questions','pyq_questions','mock_tests','mock_test_questions',
    'profiles','student_study_sessions','student_topic_performance',
    'student_study_plans','test_attempts','test_attempt_answers',
    'subscriptions','payment_transactions'
  ] loop
    for p in
      select policyname
      from pg_policies
      where schemaname = 'public' and tablename = t
    loop
      execute format('drop policy if exists %I on public.%I', p.policyname, t);
    end loop;
  end loop;
end $$;


create extension if not exists pgcrypto;

-- 1. Public academic catalogue
create table if not exists public.examinations (
  id text primary key,
  name text not null,
  category text,
  description text,
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  exam_id text not null references public.examinations(id) on delete cascade,
  name text not null,
  slug text not null,
  description text,
  display_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (exam_id, slug)
);

-- Upgrade an existing subjects table created by an earlier setup.
alter table public.subjects add column if not exists is_published boolean not null default false;

-- Older EDUVORA setups may have used UUID exam identifiers in subjects.
-- The current examination catalogue uses stable text slugs, so safely
-- convert the legacy column while preserving its existing values.
do $$
declare fk record;
begin
  for fk in
    select conname
    from pg_constraint
    where conrelid = 'public.subjects'::regclass
      and contype = 'f'
      and pg_get_constraintdef(oid) ilike '%(exam_id)%'
  loop
    execute format('alter table public.subjects drop constraint %I', fk.conname);
  end loop;
end $$;

alter table public.subjects
  alter column exam_id type text using exam_id::text;

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  name text not null,
  slug text not null,
  chapter_number integer,
  description text,
  display_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (subject_id, slug)
);

-- Seed the eight examination routes currently defined in js/config.js.
insert into public.examinations (id, name, category, description, is_active, display_order)
values
  ('jee-main','JEE Main','engineering','Prepare for NTA JEE Main.',true,1),
  ('jee-advanced','JEE Advanced','engineering','Prepare for the JEE Advanced examination.',true,2),
  ('neet-ug','NEET UG','medical','Prepare for NEET undergraduate medical entrance.',true,3),
  ('mht-cet-pcm','MHT-CET PCM','engineering','Maharashtra engineering entrance preparation.',true,4),
  ('mht-cet-pcb','MHT-CET PCB','medical','Maharashtra PCB entrance preparation.',true,5),
  ('maharashtra-board','Maharashtra State Board','school','Maharashtra State Board learning resources.',true,6),
  ('cbse','CBSE','school','CBSE curriculum learning resources.',true,7),
  ('icse','ICSE','school','ICSE curriculum learning resources.',true,8)
on conflict (id) do update set
  name = excluded.name, category = excluded.category,
  description = excluded.description, is_active = excluded.is_active,
  display_order = excluded.display_order;

-- Seed the entrance-exam subject catalogue. Board-specific subject/class
-- structures should be added as separately reviewed curriculum data.
insert into public.subjects (exam_id, name, slug, display_order, is_published)
select e.id, s.name, lower(replace(s.name, ' ', '-')), s.position, true
from (values
  ('jee-main','Physics',1),('jee-main','Chemistry',2),('jee-main','Mathematics',3),
  ('jee-advanced','Physics',1),('jee-advanced','Chemistry',2),('jee-advanced','Mathematics',3),
  ('neet-ug','Physics',1),('neet-ug','Chemistry',2),('neet-ug','Biology',3),
  ('mht-cet-pcm','Physics',1),('mht-cet-pcm','Chemistry',2),('mht-cet-pcm','Mathematics',3),
  ('mht-cet-pcb','Physics',1),('mht-cet-pcb','Chemistry',2),('mht-cet-pcb','Biology',3)
) as s(exam_id,name,position)
join public.examinations e on e.id = s.exam_id
on conflict (exam_id, slug) do update set
  name = excluded.name, display_order = excluded.display_order,
  is_published = excluded.is_published;

-- 2. Learning resources. Practice and authentic PYQs are deliberately separate.
create table if not exists public.chapter_learning_notes (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  title text not null,
  content text not null default '',
  content_format text not null default 'markdown',
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chapter_learning_formulas (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  formula_name text not null,
  formula_text text not null,
  explanation text,
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chapter_learning_videos (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  title text not null,
  description text,
  video_url text not null,
  provider text,
  duration_seconds integer,
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.practice_questions (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  question_text text not null,
  question_type text not null default 'single_correct',
  options jsonb not null default '[]'::jsonb,
  correct_answer jsonb,
  explanation text,
  difficulty text not null default 'medium',
  question_order integer not null default 0,
  marks numeric(7,2) not null default 4,
  negative_marks numeric(7,2) not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pyq_questions (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  exam_id text not null references public.examinations(id),
  exam_year integer not null,
  exam_session text,
  exam_shift text,
  question_text text not null,
  question_type text not null default 'single_correct',
  options jsonb not null default '[]'::jsonb,
  correct_answer jsonb,
  explanation text,
  source_name text,
  source_url text,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','verified','rejected')),
  question_order integer not null default 0,
  marks numeric(7,2) not null default 4,
  negative_marks numeric(7,2) not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (exam_year between 1990 and 2100)
);

-- 3. Mock test catalogue and question bank
create table if not exists public.mock_tests (
  id uuid primary key default gen_random_uuid(),
  exam_id text references public.examinations(id),
  title text not null,
  description text,
  duration_minutes integer not null check (duration_minutes > 0),
  total_questions integer not null default 0,
  total_marks numeric(9,2) not null default 0,
  instructions text,
  test_type text not null default 'full_length',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.mock_test_questions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.mock_tests(id) on delete cascade,
  question_text text not null,
  question_type text not null default 'single_correct',
  options jsonb not null default '[]'::jsonb,
  correct_answer jsonb,
  explanation text,
  subject_id uuid references public.subjects(id),
  chapter_id uuid references public.chapters(id),
  question_order integer not null default 0,
  marks numeric(7,2) not null default 4,
  negative_marks numeric(7,2) not null default 0,
  created_at timestamptz not null default now(),
  unique (test_id, question_order)
);

-- Safe browser-facing mock question view: answer keys never leave the database.
create or replace view public.mock_test_questions_public
with (security_barrier = true) as
select
  q.id, q.test_id, q.question_text, q.question_type, q.options,
  null::jsonb as correct_answer, q.explanation, q.subject_id, q.chapter_id,
  q.question_order, q.marks, q.negative_marks, q.created_at
from public.mock_test_questions q
join public.mock_tests t on t.id = q.test_id
where t.is_published = true;

-- 4. Student-owned data
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  phone text,
  date_of_birth date,
  gender text,
  city text,
  state text,
  country text not null default 'India',
  school_name text,
  class_level text,
  target_exam text,
  bio text,
  preferred_exam_id text references public.examinations(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.student_study_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  page_path text,
  exam_id text references public.examinations(id),
  subject_id uuid references public.subjects(id),
  chapter_id uuid references public.chapters(id),
  topic_id text,
  created_at timestamptz not null default now(),
  check (ended_at is null or ended_at >= started_at)
);

create table if not exists public.student_topic_performance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  topic_id text not null,
  chapter_id uuid references public.chapters(id) on delete set null,
  subject_id uuid references public.subjects(id) on delete set null,
  exam_id text references public.examinations(id),
  progress_percentage numeric(5,2) not null default 0
    check (progress_percentage between 0 and 100),
  is_completed boolean not null default false,
  questions_attempted integer not null default 0,
  questions_correct integer not null default 0,
  last_studied_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (student_id, topic_id),
  check (questions_attempted >= 0 and questions_correct >= 0)
);

create table if not exists public.student_study_plans (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  exam_id text references public.examinations(id),
  subject_id uuid references public.subjects(id) on delete set null,
  chapter_id uuid references public.chapters(id) on delete set null,
  planned_date date not null,
  start_time time,
  duration_minutes integer not null check (duration_minutes between 1 and 1440),
  priority text not null default 'medium'
    check (priority in ('low','medium','high')),
  status text not null default 'pending'
    check (status in ('pending','in_progress','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.test_attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  test_id uuid not null references public.mock_tests(id),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  status text not null default 'in_progress'
    check (status in ('in_progress','submitted','graded','abandoned')),
  total_questions integer,
  attempted_questions integer,
  correct_answers integer,
  score numeric(9,2),
  percentage numeric(6,2),
  time_taken_seconds integer,
  grading_status text not null default 'pending'
    check (grading_status in ('pending','processing','graded','failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.test_attempt_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.test_attempts(id) on delete cascade,
  question_id uuid not null references public.mock_test_questions(id),
  selected_answer jsonb,
  selected_option_index integer,
  is_marked_for_review boolean not null default false,
  is_correct boolean,
  marks_awarded numeric(7,2),
  created_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);

-- 5. Subscriptions and payment audit records.
-- Only trusted server-side code should write verified payment/subscription state.
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null,
  status text not null default 'pending'
    check (status in ('pending','trialing','active','past_due','cancelled','expired','failed')),
  starts_at timestamptz,
  expires_at timestamptz,
  payment_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  provider text not null,
  provider_order_id text,
  provider_payment_id text,
  amount_paise bigint not null check (amount_paise >= 0),
  currency text not null default 'INR',
  status text not null default 'created'
    check (status in ('created','pending','authorized','captured','failed','refunded')),
  verified_at timestamptz,
  provider_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Automatically create a minimal profile row when Supabase Auth creates a user.
create or replace function public.eduvora_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_eduvora on auth.users;
create trigger on_auth_user_created_eduvora
after insert on auth.users
for each row execute function public.eduvora_handle_new_user();

-- 6. Common indexes for student dashboards and content retrieval.
create index if not exists idx_subjects_exam on public.subjects(exam_id, display_order);
create index if not exists idx_chapters_subject on public.chapters(subject_id, display_order);
create index if not exists idx_notes_chapter on public.chapter_learning_notes(chapter_id, sort_order);
create index if not exists idx_formulas_chapter on public.chapter_learning_formulas(chapter_id, sort_order);
create index if not exists idx_videos_chapter on public.chapter_learning_videos(chapter_id, sort_order);
create index if not exists idx_practice_chapter on public.practice_questions(chapter_id, question_order);
create index if not exists idx_pyq_lookup on public.pyq_questions(exam_id, exam_year, exam_session, exam_shift);
create index if not exists idx_mock_questions_test on public.mock_test_questions(test_id, question_order);
create index if not exists idx_sessions_student_date on public.student_study_sessions(student_id, started_at desc);
create index if not exists idx_performance_student on public.student_topic_performance(student_id, updated_at desc);
create index if not exists idx_plans_student_date on public.student_study_plans(student_id, planned_date, start_time);
create index if not exists idx_attempts_student on public.test_attempts(student_id, created_at desc);
create index if not exists idx_answers_attempt on public.test_attempt_answers(attempt_id);
create index if not exists idx_subscriptions_student on public.subscriptions(student_id, created_at desc);
create index if not exists idx_payments_student on public.payment_transactions(student_id, created_at desc);

-- 7. Updated timestamp helper.
create or replace function public.eduvora_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'examinations','subjects','chapters','chapter_learning_notes',
    'chapter_learning_formulas','chapter_learning_videos',
    'practice_questions','pyq_questions','mock_tests','profiles',
    'student_topic_performance','student_study_plans','test_attempts',
    'subscriptions','payment_transactions'
  ] loop
    execute format('drop trigger if exists %I on public.%I', 'trg_'||t||'_updated_at', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.eduvora_set_updated_at()', 'trg_'||t||'_updated_at', t);
  end loop;
end $$;

-- Prevent clients from changing their own verified subscription/payment status
-- or authoritative mock-test grading fields.
create or replace function public.eduvora_protect_server_managed_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user not in ('postgres','service_role','supabase_admin') then
    if tg_table_name = 'subscriptions' then
      new.status := old.status;
      new.starts_at := old.starts_at;
      new.expires_at := old.expires_at;
      new.payment_reference := old.payment_reference;
    elsif tg_table_name = 'payment_transactions' then
      new.status := old.status;
      new.verified_at := old.verified_at;
      new.provider_payload := old.provider_payload;
    elsif tg_table_name = 'test_attempts' then
      new.total_questions := old.total_questions;
      new.attempted_questions := old.attempted_questions;
      new.correct_answers := old.correct_answers;
      new.score := old.score;
      new.percentage := old.percentage;
      new.grading_status := old.grading_status;
    elsif tg_table_name = 'test_attempt_answers' then
      new.is_correct := old.is_correct;
      new.marks_awarded := old.marks_awarded;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_subscriptions on public.subscriptions;
create trigger trg_protect_subscriptions before update on public.subscriptions
for each row execute function public.eduvora_protect_server_managed_fields();
drop trigger if exists trg_protect_payments on public.payment_transactions;
create trigger trg_protect_payments before update on public.payment_transactions
for each row execute function public.eduvora_protect_server_managed_fields();
drop trigger if exists trg_protect_attempts on public.test_attempts;
create trigger trg_protect_attempts before update on public.test_attempts
for each row execute function public.eduvora_protect_server_managed_fields();
drop trigger if exists trg_protect_attempt_answers on public.test_attempt_answers;
create trigger trg_protect_attempt_answers before update on public.test_attempt_answers
for each row execute function public.eduvora_protect_server_managed_fields();

-- 8. Enable RLS on every exposed table.
alter table public.examinations enable row level security;
alter table public.subjects enable row level security;
alter table public.chapters enable row level security;
alter table public.chapter_learning_notes enable row level security;
alter table public.chapter_learning_formulas enable row level security;
alter table public.chapter_learning_videos enable row level security;
alter table public.practice_questions enable row level security;
alter table public.pyq_questions enable row level security;
alter table public.mock_tests enable row level security;
alter table public.mock_test_questions enable row level security;
alter table public.profiles enable row level security;
alter table public.student_study_sessions enable row level security;
alter table public.student_topic_performance enable row level security;
alter table public.student_study_plans enable row level security;
alter table public.test_attempts enable row level security;
alter table public.test_attempt_answers enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payment_transactions enable row level security;

-- Public catalogue: published content only. Content management is via trusted
-- SQL/admin tooling, not public client policies.
drop policy if exists "Published examinations are readable" on public.examinations;
create policy "Published examinations are readable" on public.examinations
for select to anon, authenticated using (is_active);

drop policy if exists "Published subjects are readable" on public.subjects;
create policy "Published subjects are readable" on public.subjects
for select to anon, authenticated using (
  is_published and exists (
    select 1 from public.examinations e
    where e.id = exam_id and e.is_active
  )
);

drop policy if exists "Published chapters are readable" on public.chapters;
create policy "Published chapters are readable" on public.chapters
for select to anon, authenticated using (
  is_published and exists (
    select 1 from public.subjects s
    where s.id = subject_id and s.is_published
  )
);

drop policy if exists "Published notes are readable" on public.chapter_learning_notes;
create policy "Published notes are readable" on public.chapter_learning_notes
for select to anon, authenticated using (
  is_published and exists (select 1 from public.chapters c where c.id = chapter_id and c.is_published)
);

drop policy if exists "Published formulas are readable" on public.chapter_learning_formulas;
create policy "Published formulas are readable" on public.chapter_learning_formulas
for select to anon, authenticated using (
  is_published and exists (select 1 from public.chapters c where c.id = chapter_id and c.is_published)
);

drop policy if exists "Published videos are readable" on public.chapter_learning_videos;
create policy "Published videos are readable" on public.chapter_learning_videos
for select to anon, authenticated using (
  is_published and exists (select 1 from public.chapters c where c.id = chapter_id and c.is_published)
);

drop policy if exists "Published practice questions are readable" on public.practice_questions;
create policy "Published practice questions are readable" on public.practice_questions
for select to anon, authenticated using (
  is_published and exists (select 1 from public.chapters c where c.id = chapter_id and c.is_published)
);

drop policy if exists "Verified published PYQs are readable" on public.pyq_questions;
create policy "Verified published PYQs are readable" on public.pyq_questions
for select to anon, authenticated using (
  is_published and verification_status = 'verified'
  and exists (select 1 from public.chapters c where c.id = chapter_id and c.is_published)
);

drop policy if exists "Published mock tests are readable" on public.mock_tests;
create policy "Published mock tests are readable" on public.mock_tests
for select to anon, authenticated using (is_published);

drop policy if exists "Questions of published mock tests are readable" on public.mock_test_questions;
revoke all on public.mock_test_questions from anon, authenticated;
grant select on public.mock_test_questions_public to anon, authenticated;

-- Profiles: each student sees and edits only their own profile.
drop policy if exists "Students read own profile" on public.profiles;
create policy "Students read own profile" on public.profiles
for select to authenticated using (id = (select auth.uid()));
drop policy if exists "Students create own profile" on public.profiles;
create policy "Students create own profile" on public.profiles
for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "Students update own profile" on public.profiles;
create policy "Students update own profile" on public.profiles
for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Student-owned tables.
drop policy if exists "Students manage own study sessions" on public.student_study_sessions;
create policy "Students manage own study sessions" on public.student_study_sessions
for all to authenticated using (student_id = (select auth.uid()))
with check (student_id = (select auth.uid()));

drop policy if exists "Students manage own topic progress" on public.student_topic_performance;
create policy "Students manage own topic progress" on public.student_topic_performance
for all to authenticated using (student_id = (select auth.uid()))
with check (student_id = (select auth.uid()));

drop policy if exists "Students manage own study plans" on public.student_study_plans;
create policy "Students manage own study plans" on public.student_study_plans
for all to authenticated using (student_id = (select auth.uid()))
with check (student_id = (select auth.uid()));

drop policy if exists "Students read own attempts" on public.test_attempts;
create policy "Students read own attempts" on public.test_attempts
for select to authenticated using (student_id = (select auth.uid()));
drop policy if exists "Students create own attempts" on public.test_attempts;
create policy "Students create own attempts" on public.test_attempts
for insert to authenticated with check (student_id = (select auth.uid()));
drop policy if exists "Students update own attempts" on public.test_attempts;
create policy "Students update own attempts" on public.test_attempts
for update to authenticated using (student_id = (select auth.uid())) with check (student_id = (select auth.uid()));

drop policy if exists "Students read own attempt answers" on public.test_attempt_answers;
create policy "Students read own attempt answers" on public.test_attempt_answers
for select to authenticated using (
  exists (select 1 from public.test_attempts a where a.id = attempt_id and a.student_id = (select auth.uid()))
);
drop policy if exists "Students add answers to own attempts" on public.test_attempt_answers;
create policy "Students add answers to own attempts" on public.test_attempt_answers
for insert to authenticated with check (
  exists (select 1 from public.test_attempts a where a.id = attempt_id and a.student_id = (select auth.uid()) and a.status = 'in_progress')
);

drop policy if exists "Students read own subscriptions" on public.subscriptions;
create policy "Students read own subscriptions" on public.subscriptions
for select to authenticated using (student_id = (select auth.uid()));

drop policy if exists "Students read own payment records" on public.payment_transactions;
create policy "Students read own payment records" on public.payment_transactions
for select to authenticated using (student_id = (select auth.uid()));

-- 9. Storage: private avatar bucket. Object access is limited to the owner's folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars','avatars',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Students view own avatar objects" on storage.objects;
create policy "Students view own avatar objects" on storage.objects
for select to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Students upload own avatar objects" on storage.objects;
create policy "Students upload own avatar objects" on storage.objects
for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Students update own avatar objects" on storage.objects;
create policy "Students update own avatar objects" on storage.objects
for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Students delete own avatar objects" on storage.objects;
create policy "Students delete own avatar objects" on storage.objects
for delete to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Expose schema to the Supabase API (default grants may differ on older projects).
grant usage on schema public to anon, authenticated;
grant select on public.examinations, public.subjects, public.chapters,
  public.chapter_learning_notes, public.chapter_learning_formulas,
  public.chapter_learning_videos, public.practice_questions,
  public.pyq_questions, public.mock_tests to anon, authenticated;
grant select, insert, update, delete on public.profiles,
  public.student_study_sessions, public.student_topic_performance,
  public.student_study_plans, public.test_attempts,
  public.test_attempt_answers to authenticated;
grant select on public.subscriptions, public.payment_transactions to authenticated;
grant usage, select on all sequences in schema public to authenticated;

commit;

-- IMPORTANT FOLLOW-UP:
-- * Create the profile row after signup (trusted trigger or authenticated insert).
-- * Do not publish question rows containing correct_answer to the browser before
--   the test/quiz flow has been redesigned to keep answer keys server-side.
-- * The current mock-test browser code fetches correct_answer. RLS alone cannot
--   hide selected columns from that client; use a secure RPC/Edge Function for
--   grading and answer delivery before releasing paid/high-stakes tests.
-- * Current avatar module uses getPublicUrl(); for this private bucket, update it
--   to create signed URLs (or deliberately choose a public bucket after review).
