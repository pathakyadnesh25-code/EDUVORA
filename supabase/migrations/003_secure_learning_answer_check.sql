CREATE OR REPLACE FUNCTION public.eduvora_check_learning_answer(p_question_id uuid,p_selected_option_index integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE q public.questions%ROWTYPE; expected text; selected_text text; expected_index integer:=NULL; correct boolean:=false;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
IF p_selected_option_index IS NULL OR p_selected_option_index<0 THEN RAISE EXCEPTION 'A valid option selection is required'; END IF;
SELECT * INTO q FROM public.questions WHERE id=p_question_id AND is_published=true AND question_type IN ('practice','pyq') AND question_format='mcq';
IF NOT FOUND THEN RAISE EXCEPTION 'Published multiple-choice question not found'; END IF;
IF jsonb_typeof(q.options)<>'array' OR p_selected_option_index>=jsonb_array_length(q.options) THEN RAISE EXCEPTION 'Selected option is out of range'; END IF;
selected_text:=COALESCE(q.options->p_selected_option_index->>'text',q.options->p_selected_option_index->>'label',q.options->>p_selected_option_index);
IF jsonb_typeof(q.correct_answer)='object' THEN expected:=COALESCE(q.correct_answer->>'index',q.correct_answer->>'answer',q.correct_answer->>'option',q.correct_answer->>'value');
ELSIF jsonb_typeof(q.correct_answer)='string' THEN expected:=q.correct_answer#>>'{}'; ELSE expected:=q.correct_answer::text; END IF;
expected:=btrim(COALESCE(expected,''));
IF expected ~ '^[0-9]+$' THEN expected_index:=expected::integer; correct:=expected_index=p_selected_option_index; -- Numeric answers use zero-based option indexes.
ELSIF expected ~* '^[A-Z]$' THEN expected_index:=ascii(upper(expected))-ascii('A'); correct:=expected_index=p_selected_option_index;
ELSE correct:=lower(expected)=lower(COALESCE(selected_text,'')); END IF;
RETURN jsonb_build_object('is_correct',correct,'explanation',COALESCE(q.explanation,''),'correct_option_index',expected_index);
END; $$;
REVOKE ALL ON FUNCTION public.eduvora_check_learning_answer(uuid,integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.eduvora_check_learning_answer(uuid,integer) FROM anon;
GRANT EXECUTE ON FUNCTION public.eduvora_check_learning_answer(uuid,integer) TO authenticated;
SELECT has_column_privilege('anon','public.questions','correct_answer','SELECT') AS anon_can_read, has_column_privilege('authenticated','public.questions','correct_answer','SELECT') AS authenticated_can_read;
