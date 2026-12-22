DO $mig$
DECLARE d text; old_note text := $q$'notes','Registrada pelo assistente de voz'$q$;
BEGIN
  SELECT pg_get_functiondef('public.confirm_ai_stock_action(uuid)'::regprocedure) INTO d;
  IF position(old_note in d) = 0 THEN RAISE EXCEPTION 'confirm_ai_stock_action: sale note not found'; END IF;
  d := replace(d, old_note, $q$'notes',CASE WHEN a.proposal->>'source'='celular' THEN 'Registrada pelo aplicativo do celular' ELSE 'Registrada pelo assistente de voz' END$q$);
  EXECUTE d;
END
$mig$;