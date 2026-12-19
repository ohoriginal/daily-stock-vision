CREATE TABLE public.ai_actions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, proposal jsonb NOT NULL, result jsonb, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX ai_actions_user_created ON public.ai_actions(user_id, created_at);
GRANT SELECT, INSERT ON public.ai_actions TO authenticated;
GRANT ALL ON public.ai_actions TO service_role;
ALTER TABLE public.ai_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own voice proposals" ON public.ai_actions FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE POLICY "Create own voice proposals" ON public.ai_actions FOR INSERT TO authenticated WITH CHECK (user_id=auth.uid());
CREATE OR REPLACE FUNCTION public.confirm_ai_action(action_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.ai_actions; products jsonb; sales jsonb; restock jsonb; item jsonb; p jsonb; r jsonb; sale jsonb; next_items jsonb := '[]'; subtotal numeric := 0; costs numeric := 0; qty numeric; customer jsonb; result_value jsonb;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta'; END IF;
SELECT * INTO a FROM public.ai_actions WHERE id=action_id AND user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Proposta não encontrada'; END IF;
IF a.result IS NOT NULL THEN RETURN a.result; END IF;
IF a.created_at < now()-interval '15 minutes' THEN RAISE EXCEPTION 'Proposta expirada. Prepare novamente'; END IF;
IF a.proposal->>'action' NOT IN ('venda','pedido') THEN RAISE EXCEPTION 'Ação inválida'; END IF;
IF jsonb_typeof(a.proposal->'items') IS DISTINCT FROM 'array' OR jsonb_array_length(a.proposal->'items')=0 THEN RAISE EXCEPTION 'Adicione produtos'; END IF;
INSERT INTO public.app_state(user_id,key,value) VALUES (auth.uid(),'products','[]'),(auth.uid(),'sales','[]'),(auth.uid(),'restock','[]') ON CONFLICT DO NOTHING;
PERFORM 1 FROM public.app_state WHERE user_id=auth.uid() AND key IN ('products','sales','restock','customers') ORDER BY key FOR UPDATE;
SELECT value INTO products FROM public.app_state WHERE user_id=auth.uid() AND key='products';
SELECT value INTO sales FROM public.app_state WHERE user_id=auth.uid() AND key='sales';
SELECT value INTO restock FROM public.app_state WHERE user_id=auth.uid() AND key='restock';
IF a.proposal->>'action'='venda' AND COALESCE(a.proposal->>'payment','') NOT IN ('dinheiro','pix','credito','debito','outro') THEN RAISE EXCEPTION 'Informe o pagamento'; END IF;
IF COALESCE(a.proposal->>'customerId','')<>'' THEN
SELECT c INTO customer FROM public.app_state s, jsonb_array_elements(s.value) c WHERE s.user_id=auth.uid() AND s.key='customers' AND c->>'id'=a.proposal->>'customerId';
IF customer IS NULL THEN RAISE EXCEPTION 'Cliente não encontrado. Prepare novamente'; END IF;
END IF;
FOR item IN SELECT value FROM jsonb_array_elements(a.proposal->'items') LOOP
qty := (item->>'qty')::numeric;
IF qty IS NULL OR qty<=0 OR qty<>trunc(qty) OR qty>100000 THEN RAISE EXCEPTION 'Quantidade inválida'; END IF;
SELECT value INTO p FROM jsonb_array_elements(products) WHERE value->>'id'=item->>'productId';
IF p IS NULL THEN RAISE EXCEPTION 'Produto não encontrado. Prepare novamente'; END IF;
IF a.proposal->>'action'='venda' THEN
IF (p->>'price')::numeric IS DISTINCT FROM (item->>'price')::numeric THEN RAISE EXCEPTION 'Preço mudou. Prepare novamente'; END IF;
IF (p->>'stock')::numeric < qty THEN RAISE EXCEPTION 'Estoque insuficiente para %', p->>'name'; END IF;
IF (p->>'price')::numeric<0 THEN RAISE EXCEPTION 'Preço inválido'; END IF;
subtotal := subtotal + qty*(p->>'price')::numeric; costs := costs + qty*COALESCE((p->>'cost')::numeric,0);
SELECT jsonb_agg(CASE WHEN value->>'id'=p->>'id' THEN jsonb_set(value,'{stock}',to_jsonb((p->>'stock')::numeric-qty)) ELSE value END) INTO products FROM jsonb_array_elements(products);
END IF;
next_items := next_items || jsonb_build_array(jsonb_build_object('productId',p->>'id','name',p->>'name','qty',qty,'price',(p->>'price')::numeric,'cost',COALESCE((p->>'cost')::numeric,0)));
SELECT value INTO r FROM jsonb_array_elements(restock) WHERE value->>'productId'=p->>'id';
IF r IS NULL THEN restock := restock || jsonb_build_array(jsonb_build_object('id',gen_random_uuid()::text,'productId',p->>'id','name',p->>'name','category',COALESCE(NULLIF(p->>'category',''),'Sem categoria'),'qty',qty,'updatedAt',now()));
ELSE SELECT jsonb_agg(CASE WHEN value->>'productId'=p->>'id' THEN value || jsonb_build_object('qty',COALESCE((value->>'qty')::numeric,0)+qty,'updatedAt',now()) ELSE value END) INTO restock FROM jsonb_array_elements(restock); END IF;
END LOOP;
IF a.proposal->>'action'='venda' THEN
sale := jsonb_build_object('id',a.id::text,'date',now(),'items',next_items,'subtotal',subtotal,'discount',0,'total',subtotal,'cost',costs,'profit',subtotal-costs,'payment',a.proposal->>'payment','warrantyDays',90,'notes','Registrada pelo assistente de voz');
IF customer IS NOT NULL THEN sale := sale || jsonb_build_object('customerId',customer->>'id','customerName',customer->>'name'); END IF;
sales := jsonb_build_array(sale) || sales;
UPDATE public.app_state SET value=products,updated_at=now() WHERE user_id=auth.uid() AND key='products';
UPDATE public.app_state SET value=sales,updated_at=now() WHERE user_id=auth.uid() AND key='sales';
END IF;
UPDATE public.app_state SET value=restock,updated_at=now() WHERE user_id=auth.uid() AND key='restock';
result_value := jsonb_build_object('action',a.proposal->>'action','sale',sale,'products',products,'sales',sales,'restock',restock);
UPDATE public.ai_actions SET result=result_value WHERE id=a.id;
RETURN result_value;
END $$;
REVOKE ALL ON FUNCTION public.confirm_ai_action(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_ai_action(uuid) TO authenticated;
