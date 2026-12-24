-- EDUVORA database baseline reconciliation
-- This migration is aligned with the existing UUID-based Supabase schema.
-- It is intentionally additive and re-runnable: it does not drop policies,
-- change column types, recreate populated tables, or delete existing records.
--
-- Existing catalogue:
-- exams -> subjects -> chapters
-- chapters -> chapter_notes / chapter_formulas / chapter_videos / questions
-- mock_tests -> mock_test_questions -> questions
-- Student data uses profiles.id = auth.users.id.

begin;

create extension if not exists pgcrypto;

-- 1. Indexes matching the verified live schema.
create index if not exists idx_subjects_exam_display
  on public.subjects (exam_id, display_order);

create index if not exists idx_chapters_subject_display
  on public.chapters (subject_id, display_order);

create index if not exists idx_chapter_notes_chapter_sort
  on public.chapter_notes (chapter_id, sort_order);

create index if not exists idx_chapter_formulas_chapter_sort
  on public.chapter_formulas (chapter_id, sort_order);

create index if not exists idx_chapter_videos_chapter_sort
  on public.chapter_videos (chapter_id, sort_order);

create index if not exists idx_questions_chapter_type_published
  on public.questions (chapter_id, question_type, is_published);

create index if not exists idx_questions_exam_year
  on public.questions (exam_id, exam_year)
  where question_type = 'pyq';

create index if not exists idx_mock_test_questions_test_order
  on public.mock_test_questions (mock_test_id, question_order);

create index if not exists idx_study_sessions_student_started
  on public.study_sessions (student_id, started_at desc);

create index if not exists idx_chapter_progress_student_chapter
  on public.student_chapter_progress (student_id, chapter_id);

create index if not exists idx_question_performance_student_updated
  on public.student_question_performance (student_id, updated_at desc);

create index if not exists idx_study_plans_student_status
  on public.study_plans (student_id, status);

create index if not exists idx_study_plan_tasks_plan_date
  on public.study_plan_tasks (plan_id, scheduled_date);

create index if not exists idx_test_attempts_student_created
  on public.test_attempts (student_id, created_at desc);

create index if not exists idx_test_attempt_answers_attempt
  on public.test_attempt_answers (attempt_id);

create index if not exists idx_student_subscriptions_student_status
  on public.student_subscriptions (student_id, status);

-- 2. Common updated_at trigger function.
create or replace function public.eduvora_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Attach the trigger only to verified tables that actually have updated_at.
-- This avoids failures on tables such as study_sessions and mock_test_questions,
-- which intentionally do not contain that column.
do $$
declare
  table_name text;
  candidate_tables text[] := array[
    'exams',
    'subjects',
    'chapters',
    'chapter_notes',
    'chapter_formulas',
    'chapter_videos',
    'questions',
    'mock_tests',
    'profiles',
    'student_chapter_progress',
    'student_question_performance',
    'student_subscriptions',
    'study_plans',
    'study_plan_tasks',
    'test_attempts',
    'test_attempt_answers',
    'subscription_plans'
  ];
begin
  foreach table_name in array candidate_tables loop
    if to_regclass(format('public.%I', table_name)) is not null
       and exists (
         select 1
         from information_schema.columns
         where table_schema = 'public'
           and table_name = table_name
           and column_name = 'updated_at'
       ) then
      execute format(
        'drop trigger if exists %I on public.%I',
        'trg_' || table_name || '_updated_at',
        table_name
      );
      execute format(
        'create trigger %I before update on public.%I for each row execute function public.eduvora_set_updated_at()',
        'trg_' || table_name || '_updated_at',
        table_name
      );
    end if;
  end loop;
end;
$$;

-- 3. Preserve the existing RLS policies.
-- The existing policies on subjects, chapters, and chapter_notes depend on
-- exams UUID relationships and active flags. Do not drop or rewrite them here.
-- Do not expose questions.correct_answer through a public view. A secure
-- server-side grading/answer-delivery flow must be implemented before mocks
-- are released to students.

commit;

-- 4. Read-only verification. Expected to return the current UUID relationships.
select
  e.slug as exam_slug,
  s.name as subject_name,
  count(c.id) as chapter_count
from public.exams e
join public.subjects s on s.exam_id = e.id
left join public.chapters c on c.subject_id = s.id
group by e.slug, s.name, s.display_order
order by e.slug, s.display_order;

-- Resource counts by table (read-only).
select 'chapter_notes' as resource_table, count(*) as rows from public.chapter_notes
union all
select 'chapter_formulas', count(*) from public.chapter_formulas
union all
select 'chapter_videos', count(*) from public.chapter_videos
union all
select 'questions', count(*) from public.questions
union all
select 'mock_tests', count(*) from public.mock_tests;
