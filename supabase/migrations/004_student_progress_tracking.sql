CREATE TABLE IF NOT EXISTS public.student_resource_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  chapter_id uuid NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  resource_type text NOT NULL CHECK (resource_type IN ('note','formula','video')),
  resource_id uuid NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, chapter_id, resource_type, resource_id)
);

ALTER TABLE public.student_resource_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_chapter_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_question_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT * FROM (VALUES
    ('student_resource_progress','Students read own resource progress','SELECT'),
    ('student_resource_progress','Students insert own resource progress','INSERT'),
    ('student_resource_progress','Students update own resource progress','UPDATE'),
    ('student_chapter_progress','Students read own chapter progress','SELECT'),
    ('student_chapter_progress','Students insert own chapter progress','INSERT'),
    ('student_chapter_progress','Students update own chapter progress','UPDATE'),
    ('student_question_performance','Students read own question performance','SELECT'),
    ('student_question_performance','Students insert own question performance','INSERT'),
    ('student_question_performance','Students update own question performance','UPDATE'),
    ('study_sessions','Students read own study sessions','SELECT'),
    ('study_sessions','Students insert own study sessions','INSERT')
  ) AS x(tablename, policyname, command)
  LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename=p.tablename AND policyname=p.policyname) THEN
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR %s TO authenticated %s',
        p.policyname, p.tablename, p.command,
        CASE WHEN p.command='SELECT' THEN 'USING (student_id = auth.uid())'
             WHEN p.command='INSERT' THEN 'WITH CHECK (student_id = auth.uid())'
             ELSE 'USING (student_id = auth.uid()) WITH CHECK (student_id = auth.uid())' END
      );
    END IF;
  END LOOP;
END $$;

GRANT SELECT, INSERT, UPDATE ON public.student_resource_progress TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.student_chapter_progress TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.student_question_performance TO authenticated;
GRANT SELECT, INSERT ON public.study_sessions TO authenticated;

CREATE INDEX IF NOT EXISTS idx_student_resource_progress_student_chapter
  ON public.student_resource_progress(student_id, chapter_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_student_started
  ON public.study_sessions(student_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_student_chapter_progress_student
  ON public.student_chapter_progress(student_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_student_question_performance_student
  ON public.student_question_performance(student_id, updated_at DESC);

SELECT jsonb_build_object(
  'resource_progress_table_ready', to_regclass('public.student_resource_progress') IS NOT NULL,
  'resource_progress_rls_enabled', (SELECT relrowsecurity FROM pg_class WHERE oid='public.student_resource_progress'::regclass),
  'policies', COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'table', tablename,
      'policy', policyname,
      'command', cmd,
      'using', qual,
      'with_check', with_check
    ) ORDER BY tablename, policyname)
    FROM pg_policies
    WHERE schemaname='public'
      AND tablename IN ('student_resource_progress','student_chapter_progress','student_question_performance','study_sessions')
  ), '[]'::jsonb)
) AS copy_this_verification_result;