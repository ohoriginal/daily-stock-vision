import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { catalogProduct, catalogCustomer, intentSchema, resolveIntent } from './assistant';
import type { Json } from '@/integrations/supabase/types';

export const prepareAssistant = createServerFn({ method: 'POST' })
 .middleware([requireSupabaseAuth])
 .inputValidator((data: unknown) => z.object({ command: z.string().trim().min(1).max(3000) }).parse(data))
 .handler(async ({ data, context }) => {
   const { data: rows, error } = await context.supabase.from('app_state').select('key,value').eq('user_id',context.userId).in('key',['products','customers']);
   if (error) throw new Error('Não foi possível consultar os dados da conta. Tente novamente.');
   const products = z.array(catalogProduct).parse(rows?.find(r => r.key === 'products')?.value ?? []);
   const customers = z.array(catalogCustomer).parse(rows?.find(r => r.key === 'customers')?.value ?? []);
   if (products.length + customers.length > 3000) throw new Error('Este catálogo é grande demais para este assistente. Use as telas de produtos e clientes.');
   const { interpretCommand } = await import('./assistant.server');
   const intent = intentSchema.parse(await interpretCommand(data.command, products, customers));
   const prepared = resolveIntent(intent, products, customers);
   if (!prepared.proposal) return prepared;
   const { data: action, error: saveError } = await context.supabase.from('ai_actions').insert({ user_id: context.userId, proposal: prepared.proposal }).select('id').single();
   if (saveError || !action) throw new Error('Não foi possível preparar a confirmação. Nenhuma alteração foi feita.');
   return { ...prepared, id: action.id };
 });

export const confirmAssistant = createServerFn({ method: 'POST' })
 .middleware([requireSupabaseAuth])
 .inputValidator((data: unknown) => z.object({ id: z.string().uuid() }).parse(data))
 .handler(async ({ data, context }): Promise<Json> => {
   const { data: result, error } = await context.supabase.rpc('confirm_ai_action', { action_id: data.id });
   if (error) {
     // Only controlled business-validation messages are shown to the caller.
     if (error.code === 'P0001') throw new Error(error.message);
     console.error('Voice confirmation failed', error.code);
     throw new Error('Não foi possível confirmar. Tente confirmar novamente; a mesma proposta não será duplicada.');
   }
   return result;
 });

export const transcribeAssistant = createServerFn({ method: 'POST' })
 .middleware([requireSupabaseAuth])
 .inputValidator((data: unknown) => {
   if (!(data instanceof FormData)) throw new Error('Gravação inválida');
   const audio = data.get('audio');
   if (!(audio instanceof File) || audio.size < 1024 || audio.size > 10*1024*1024 || !['audio/webm','audio/mp4','audio/ogg'].includes(audio.type.split(';')[0] ?? '')) throw new Error('Grave novamente: use um áudio entre 1 KB e 10 MB.');
   return data;
 })
 .handler(async ({ data }) => {
   const { transcribeRecording } = await import('./assistant.server');
   const audio = data.get('audio');
   if (!(audio instanceof File)) throw new Error('Gravação inválida');
   return transcribeRecording(audio);
 });
