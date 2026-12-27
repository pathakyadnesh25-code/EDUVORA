-- EDUVORA migration 005: repair public PYQ archive reads.
-- The archive filters questions by question_type. Column-level SELECT
-- permission is required for filtered columns even when they are not returned.

BEGIN;

GRANT SELECT (question_type, is_verified, is_published)
ON TABLE public.questions
TO anon, authenticated;

-- The archive resolves exam slugs and then maps chapter -> subject.
-- Grant only the metadata columns used by those read-only lookups.
GRANT SELECT (id, slug, name, is_active)
ON TABLE public.exams
TO anon, authenticated;

GRANT SELECT (id, subject_id)
ON TABLE public.chapters
TO anon, authenticated;

GRANT SELECT (id, name, exam_id)
ON TABLE public.subjects
TO anon, authenticated;

-- Preserve existing policies. Add an active-exam read policy only if absent.
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'exams'
      AND policyname = 'Public can view active exams'
  ) THEN
    CREATE POLICY "Public can view active exams"
      ON public.exams
      FOR SELECT
      TO anon, authenticated
      USING (is_active = true);
  END IF;
END
$$;

COMMIT;

-- Verification: the public archive must be able to filter question_type
-- while the answer key remains private.
SELECT jsonb_pretty(
  jsonb_build_object(
    'anon_can_filter_question_type',
      has_column_privilege('anon', 'public.questions', 'question_type', 'SELECT'),
    'anon_can_filter_is_verified',
      has_column_privilege('anon', 'public.questions', 'is_verified', 'SELECT'),
    'anon_can_filter_is_published',
      has_column_privilege('anon', 'public.questions', 'is_published', 'SELECT'),
    'anon_can_read_correct_answer',
      has_column_privilege('anon', 'public.questions', 'correct_answer', 'SELECT'),
    'anon_can_resolve_exam_slug',
      has_column_privilege('anon', 'public.exams', 'slug', 'SELECT'),
    'anon_can_read_chapter_subject_id',
      has_column_privilege('anon', 'public.chapters', 'subject_id', 'SELECT'),
    'anon_can_read_subject_name',
      has_column_privilege('anon', 'public.subjects', 'name', 'SELECT')
  )
) AS copy_paste_result;
