-- EDUVORA: secure question delivery and mock-test lifecycle
-- Additive migration. Existing RLS policies are preserved.
-- Question answer keys remain private; student submissions are persisted
-- through authenticated SECURITY DEFINER RPCs and are not graded client-side.

begin;

-- 1. Remove table-wide question reads from browser roles. Re-grant only
-- non-secret columns. Existing row-level SELECT policies still apply.
revoke select on table public.questions from public, anon, authenticated;

grant select (
  id,
  chapter_id,
  exam_id,
  question_text,
  question_type,
  question_format,
  options,
  explanation,
  difficulty,
  marks,
  negative_marks,
  exam_year,
  source_name,
  language,
  is_verified,
  is_published,
  created_at,
  updated_at
) on table public.questions to anon, authenticated;

-- 2. Safe mock-test question view. It intentionally has no correct_answer.
-- security_invoker ensures the caller's underlying table grants and RLS
-- policies are applied instead of silently bypassing them.
create or replace view public.mock_test_questions_public
with (security_invoker = true)
as
select
  mtq.mock_test_id as test_id,
  mtq.question_id,
  mtq.question_order,
  q.id,
  q.question_text,
  q.question_format,
  q.options,
  q.difficulty,
  mtq.marks,
  mtq.negative_marks,
  q.language,
  q.question_type
from public.mock_test_questions mtq
join public.mock_tests mt
  on mt.id = mtq.mock_test_id
join public.questions q
  on q.id = mtq.question_id
where mt.is_published = true
  and q.is_published = true
  and q.question_format = 'mcq'
  and (
    q.question_type = 'practice'
    or (q.question_type = 'pyq' and q.is_verified = true)
  );

grant select on public.mock_test_questions_public to anon, authenticated;

-- 3. Authenticated students start attempts through this function.
-- It creates a missing profile row safely and rejects unpublished or
-- incomplete tests. It returns only the new attempt UUID.
create or replace function public.eduvora_start_mock_test(p_mock_test_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_test public.mock_tests%rowtype;
  v_total_questions integer;
  v_eligible_questions integer;
  v_attempt_id uuid;
begin
  if v_user_id is null then
    raise exception 'Please sign in to start a mock test.'
      using errcode = '28000';
  end if;

  select *
    into v_test
  from public.mock_tests
  where id = p_mock_test_id
    and is_published = true
  for share;

  if not found then
    raise exception 'This mock test is not available.'
      using errcode = 'P0002';
  end if;

  insert into public.profiles (id, full_name)
  select
    u.id,
    nullif(u.raw_user_meta_data ->> 'full_name', '')
  from auth.users u
  where u.id = v_user_id
  on conflict (id) do nothing;

  select count(*)
    into v_total_questions
  from public.mock_test_questions
  where mock_test_id = p_mock_test_id;

  select count(*)
    into v_eligible_questions
  from public.mock_test_questions mtq
  join public.questions q on q.id = mtq.question_id
  where mtq.mock_test_id = p_mock_test_id
    and q.is_published = true
    and q.question_format = 'mcq'
    and (
      q.question_type = 'practice'
      or (q.question_type = 'pyq' and q.is_verified = true)
    );

  if v_total_questions = 0 or v_total_questions <> v_eligible_questions then
    raise exception 'This test is not ready. It contains unpublished or unsupported questions.'
      using errcode = '22023';
  end if;

  insert into public.test_attempts (
    student_id,
    mock_test_id,
    status,
    started_at,
    total_marks
  )
  values (
    v_user_id,
    p_mock_test_id,
    'in_progress',
    now(),
    v_test.total_marks
  )
  returning id into v_attempt_id;

  return v_attempt_id;
end;
$$;

revoke all on function public.eduvora_start_mock_test(uuid) from public, anon;
grant execute on function public.eduvora_start_mock_test(uuid) to authenticated;

-- 4. Submit answer selections through a trusted database function.
-- The browser sends option indexes only. The function validates every
-- question against the attempt, stores responses, and never returns keys.
-- Grading is deliberately a separate future step.
create or replace function public.eduvora_submit_mock_test(
  p_attempt_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_attempt record;
  v_item jsonb;
  v_question_id uuid;
  v_option_text text;
  v_option_index integer;
  v_option_count integer;
  v_question_ids uuid[] := array[]::uuid[];
  v_expected integer;
  v_received integer;
  v_unanswered integer;
  v_submitted_at timestamptz := clock_timestamp();
begin
  if v_user_id is null then
    raise exception 'Please sign in to submit this test.'
      using errcode = '28000';
  end if;

  if p_answers is null or jsonb_typeof(p_answers) <> 'array' then
    raise exception 'Answers must be supplied as a JSON array.'
      using errcode = '22023';
  end if;

  select
    a.id,
    a.student_id,
    a.mock_test_id,
    a.started_at,
    a.status
  into v_attempt
  from public.test_attempts a
  where a.id = p_attempt_id
    and a.student_id = v_user_id
  for update;

  if not found then
    raise exception 'Test attempt not found.'
      using errcode = 'P0002';
  end if;

  if v_attempt.status <> 'in_progress' then
    raise exception 'This test attempt has already been submitted or closed.'
      using errcode = '22023';
  end if;

  select count(*)
    into v_expected
  from public.mock_test_questions mtq
  join public.questions q on q.id = mtq.question_id
  where mtq.mock_test_id = v_attempt.mock_test_id
    and q.is_published = true
    and q.question_format = 'mcq'
    and (
      q.question_type = 'practice'
      or (q.question_type = 'pyq' and q.is_verified = true)
    );

  select count(*) into v_received
  from jsonb_array_elements(p_answers);

  if v_received <> v_expected then
    raise exception 'The submitted answer list does not match this test.'
      using errcode = '22023';
  end if;

  for v_item in
    select value from jsonb_array_elements(p_answers)
  loop
    if nullif(v_item ->> 'question_id', '') is null then
      raise exception 'A submitted answer is missing its question ID.'
        using errcode = '22023';
    end if;

    v_question_id := (v_item ->> 'question_id')::uuid;

    if v_question_id = any(v_question_ids) then
      raise exception 'A question was submitted more than once.'
        using errcode = '22023';
    end if;

    v_question_ids := array_append(v_question_ids, v_question_id);

    if not exists (
      select 1
      from public.mock_test_questions mtq
      join public.questions q on q.id = mtq.question_id
      where mtq.mock_test_id = v_attempt.mock_test_id
        and mtq.question_id = v_question_id
        and q.is_published = true
        and q.question_format = 'mcq'
        and (
          q.question_type = 'practice'
          or (q.question_type = 'pyq' and q.is_verified = true)
        )
    ) then
      raise exception 'A submitted question does not belong to this test.'
        using errcode = '22023';
    end if;

    v_option_text := v_item ->> 'selected_option_index';

    if v_option_text is not null then
      if v_option_text !~ '^[0-9]+$' then
        raise exception 'An answer contains an invalid option index.'
          using errcode = '22023';
      end if;

      v_option_index := v_option_text::integer;

      select jsonb_array_length(q.options)
        into v_option_count
      from public.questions q
      where q.id = v_question_id;

      if v_option_index < 0 or v_option_index >= v_option_count then
        raise exception 'An answer contains an option outside the question choices.'
          using errcode = '22023';
      end if;
    end if;
  end loop;

  if exists (
    select 1
    from public.mock_test_questions mtq
    where mtq.mock_test_id = v_attempt.mock_test_id
      and not (mtq.question_id = any(v_question_ids))
  ) then
    raise exception 'The submission is missing one or more test questions.'
      using errcode = '22023';
  end if;

  insert into public.test_attempt_answers (
    attempt_id,
    question_id,
    selected_answer,
    is_marked_for_review,
    answered_at
  )
  select
    p_attempt_id,
    (answer.value ->> 'question_id')::uuid,
    case
      when nullif(answer.value ->> 'selected_option_index', '') is null
        then null
      else jsonb_build_object(
        'option_index',
        (answer.value ->> 'selected_option_index')::integer
      )
    end,
    coalesce((answer.value ->> 'is_marked_for_review')::boolean, false),
    case
      when nullif(answer.value ->> 'selected_option_index', '') is null
        then null
      else v_submitted_at
    end
  from jsonb_array_elements(p_answers) as answer(value);

  select count(*) into v_unanswered
  from jsonb_array_elements(p_answers) answer(value)
  where nullif(answer.value ->> 'selected_option_index', '') is null;

  update public.test_attempts
  set
    status = 'submitted',
    submitted_at = v_submitted_at,
    time_taken_seconds = greatest(
      0,
      floor(extract(epoch from (v_submitted_at - v_attempt.started_at)))::integer
    ),
    unanswered = v_unanswered
  where id = p_attempt_id
    and student_id = v_user_id;

  return jsonb_build_object(
    'attempt_id', p_attempt_id,
    'status', 'submitted',
    'grading_status', 'pending',
    'submitted_at', v_submitted_at,
    'answer_count', v_received,
    'unanswered_count', v_unanswered
  );
end;
$$;

revoke all on function public.eduvora_submit_mock_test(uuid, jsonb) from public, anon;
grant execute on function public.eduvora_submit_mock_test(uuid, jsonb) to authenticated;

-- Browser clients cannot write authoritative attempt/answer columns directly.
-- The two RPCs above perform the permitted writes after validating auth.uid().
revoke insert, update, delete on table public.test_attempts from public, anon, authenticated;
revoke insert, update, delete on table public.test_attempt_answers from public, anon, authenticated;

commit;

-- Read-only deployment checks.
select
  'questions.correct_answer' as protected_field,
  has_column_privilege('anon', 'public.questions', 'correct_answer', 'SELECT') as anon_can_read,
  has_column_privilege('authenticated', 'public.questions', 'correct_answer', 'SELECT') as authenticated_can_read;

select
  'mock_test_questions_public' as secure_view,
  to_regclass('public.mock_test_questions_public') is not null as view_exists;

select
  routine_name,
  grantee,
  privilege_type
from information_schema.routine_privileges
where specific_schema = 'public'
  and routine_name in (
    'eduvora_start_mock_test',
    'eduvora_submit_mock_test'
  )
order by routine_name, grantee;
