ALTER POLICY "Own voice proposals" ON public.ai_actions USING (user_id=(select auth.uid()));
ALTER POLICY "Create own voice proposals" ON public.ai_actions WITH CHECK (user_id=(select auth.uid()));
ALTER FUNCTION public.confirm_ai_action(uuid) RENAME TO confirm_ai_stock_action;
REVOKE EXECUTE ON FUNCTION public.confirm_ai_stock_action(uuid) FROM authenticated;
CREATE FUNCTION public.confirm_ai_action(action_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.ai_actions; records jsonb; entry jsonb; store_name text; result_value jsonb;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta'; END IF;
SELECT * INTO a FROM public.ai_actions WHERE id=action_id AND user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Proposta não encontrada'; END IF;
IF a.result IS NOT NULL THEN RETURN a.result; END IF;
IF a.created_at<now()-interval '15 minutes' THEN RAISE EXCEPTION 'Proposta expirada. Prepare novamente'; END IF;
IF a.proposal->>'action' IN ('venda','pedido') THEN RETURN public.confirm_ai_stock_action(action_id); END IF;
IF a.proposal->>'action'='cliente' THEN
store_name := 'customers';
IF length(trim(COALESCE(a.proposal->>'name','')))=0 OR length(a.proposal->>'name')>200 THEN RAISE EXCEPTION 'Informe o nome do cliente'; END IF;
entry := jsonb_build_object('id',a.id::text,'name',trim(a.proposal->>'name'),'phone',COALESCE(a.proposal->>'phone',''),'notes',COALESCE(a.proposal->>'notes',''),'createdAt',now());
ELSIF a.proposal->>'action'='servico' THEN
store_name := 'services';
IF length(trim(COALESCE(a.proposal->>'work','')))=0 OR length(trim(COALESCE(a.proposal->>'customerName','')))=0 THEN RAISE EXCEPTION 'Informe o serviço e o cliente'; END IF;
IF (a.proposal->>'price')::numeric IS NULL OR (a.proposal->>'price')::numeric<0 THEN RAISE EXCEPTION 'Informe um valor válido'; END IF;
IF (a.proposal->>'deadline')::date IS NULL OR (a.proposal->>'deadline')::date<current_date THEN RAISE EXCEPTION 'Informe um prazo válido'; END IF;
entry := jsonb_build_object('id',a.id::text,'date',now(),'technician',COALESCE(a.proposal->>'technician',''),'work',a.proposal->>'work','customerName',a.proposal->>'customerName','customerPhone',COALESCE(a.proposal->>'phone',''),'details',COALESCE(a.proposal->>'notes',''),'photos','[]'::jsonb,'deadline',a.proposal->>'deadline','price',(a.proposal->>'price')::numeric,'discount',0,'status','aberta');
ELSE RAISE EXCEPTION 'Ação inválida'; END IF;
INSERT INTO public.app_state(user_id,key,value) VALUES(auth.uid(),store_name,'[]') ON CONFLICT DO NOTHING;
SELECT value INTO records FROM public.app_state WHERE user_id=auth.uid() AND key=store_name FOR UPDATE;
IF store_name='customers' AND EXISTS(SELECT 1 FROM jsonb_array_elements(records) c WHERE lower(trim(c->>'name'))=lower(trim(entry->>'name'))) THEN RAISE EXCEPTION 'Já existe um cliente com esse nome'; END IF;
records := jsonb_build_array(entry)||records;
UPDATE public.app_state SET value=records,updated_at=now() WHERE user_id=auth.uid() AND key=store_name;
result_value := jsonb_build_object('action',a.proposal->>'action',store_name,records);
UPDATE public.ai_actions SET result=result_value WHERE id=a.id;
RETURN result_value;
END $$;
REVOKE ALL ON FUNCTION public.confirm_ai_action(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.confirm_ai_action(uuid) TO authenticated;