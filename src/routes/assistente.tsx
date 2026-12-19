import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Sparkles, Check, X, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell, PageHeader } from '@/components/AppShell';
import { pageHead } from '@/lib/seo';
import { prepareAssistant, confirmAssistant, transcribeAssistant } from '@/lib/assistant.functions';
import type { Prepared } from '@/lib/assistant';
import { setStoreFromRemote, type StoreKey } from '@/lib/storage';
import { useCloud } from '@/lib/cloud';
import { brl } from '@/lib/format';

export const Route = createFileRoute('/assistente')({
 head: () => pageHead('Assistente IA — STOKMASTER', 'Prepare vendas, pedidos, clientes e ordens de serviço falando, com confirmação segura.'),
 component: Assistant,
});

function Assistant() { return <AppShell><AssistantPanel /></AppShell>; }

function AssistantPanel() {
 const [command, setCommand] = useState('');
 const [prepared, setPrepared] = useState<Prepared | null>(null);
 const [message, setMessage] = useState('');
 const [listening, setListening] = useState(false);
 const [starting, setStarting] = useState(false);
 const [supported, setSupported] = useState(false);
 const [online, setOnline] = useState(true);
 const [done, setDone] = useState<string | null>(null);
 const recorder = useRef<MediaRecorder | null>(null);
 const streamRef = useRef<MediaStream | null>(null);
 const active = useRef(true);
 const inputRef = useRef<HTMLTextAreaElement>(null);
 const navigate = useNavigate();
 const { syncing } = useCloud();
 const prepareFn = useServerFn(prepareAssistant);
 const confirmFn = useServerFn(confirmAssistant);
 const transcribeFn = useServerFn(transcribeAssistant);
 const confirmation = useMutation({ mutationFn: confirmFn, retry: false, onSuccess: result => {
   if (!result || typeof result !== 'object' || Array.isArray(result)) { setMessage('Não foi possível verificar o resultado. Confirme novamente a mesma proposta.'); return; }
   for (const key of ['products','sales','restock','customers','services'] satisfies StoreKey[]) if (result[key] !== undefined) setStoreFromRemote(key,result[key]);
   const action = String(result['action']);
   setDone(action); setPrepared(null); setCommand(''); setMessage('Ação confirmada e salva na sua conta.'); toast.success('Ação confirmada'); inputRef.current?.focus();
 }, onError: error => setMessage(error instanceof Error ? error.message : 'Não foi possível confirmar. Tente novamente.') });
 const preparation = useMutation({ mutationFn: prepareFn, retry: false, onSuccess: result => {
   if (!active.current) return;
   setPrepared(result); setMessage(result.message); inputRef.current?.focus();
 }, onError: error => { if(active.current) setMessage(error instanceof Error ? error.message : 'Não foi possível interpretar.'); } });
 const transcription = useMutation({ mutationFn: transcribeFn, retry: false });
 const busy = starting || preparation.isPending || confirmation.isPending || transcription.isPending;

 useEffect(() => {
   active.current = true;
   setSupported(!!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined');
   const update = () => setOnline(navigator.onLine); update();
   window.addEventListener('online',update); window.addEventListener('offline',update);
   inputRef.current?.focus();
   return () => { active.current = false; if(recorder.current?.state === 'recording') recorder.current.stop(); streamRef.current?.getTracks().forEach(t => t.stop()); window.removeEventListener('online',update); window.removeEventListener('offline',update); };
 }, []);

 const cancel = () => { setPrepared(null); setMessage('Proposta descartada. Nenhuma alteração foi feita.'); setDone(null); };
 const handleCommand = (text: string) => {
   const normalized = text.toLowerCase().replace(/[.!?]/g,'').trim();
   if (prepared?.id && ['confirmar','confirmar ação','confirmar venda','pode confirmar'].includes(normalized)) { confirmation.mutate({data:{id:prepared.id}}); return; }
   if (['cancelar','cancelar ação','cancelar venda'].includes(normalized)) { cancel(); return; }
   setPrepared(null); setDone(null); setMessage('A IA está verificando seu comando e os dados da conta…');
   preparation.mutate({data:{command:text}});
 };

 const startRecording = async () => {
   setStarting(true); setMessage('Permita o microfone para falar seu comando.');
   try {
     const stream = await navigator.mediaDevices.getUserMedia({audio:true});
     if (!active.current) { stream.getTracks().forEach(t=>t.stop()); return; }
     streamRef.current = stream;
     const mime = ['audio/webm','audio/mp4','audio/ogg'].find(t=>MediaRecorder.isTypeSupported(t));
     if (!mime) { stream.getTracks().forEach(t=>t.stop()); throw new Error('Este navegador não oferece um formato de áudio compatível. Digite seu comando.'); }
     const recording = new MediaRecorder(stream,{mimeType:mime}); recorder.current = recording;
     const chunks: Blob[] = [];
     recording.ondataavailable = event => { if(event.data.size) chunks.push(event.data); };
     recording.onerror = () => { stream.getTracks().forEach(t=>t.stop()); if(active.current) { setListening(false);setMessage('Falha no microfone. Grave novamente ou digite o comando.'); } };
     recording.onstop = async () => {
       stream.getTracks().forEach(t=>t.stop()); if(!active.current) return;
       setListening(false);
       const audio = new File(chunks,`comando.${mime==='audio/mp4'?'m4a':mime==='audio/ogg'?'ogg':'webm'}`,{type:mime});
       if(audio.size<1024 || audio.size>10*1024*1024) { setMessage('Gravação muito curta ou longa. Grave novamente (máximo 10 MB).'); return; }
       const data = new FormData();data.set('audio',audio);setMessage('Transcrevendo sua fala…');
       try { const text = await transcription.mutateAsync({data}); if(active.current) { setCommand(text); handleCommand(text); } }
       catch(error) { if(active.current) setMessage(error instanceof Error ? error.message : 'Não foi possível ouvir. Grave novamente.'); }
     };
     recording.start(); setListening(true); setMessage(prepared?.id ? 'Ouvindo… Diga “confirmar” ou “cancelar”, ou fale uma correção completa.' : 'Ouvindo… Fale seu comando e depois pressione Parar e interpretar.');
   } catch(error) { setMessage(error instanceof Error && error.name === 'NotAllowedError' ? 'Microfone bloqueado. Permita o acesso nas opções do navegador ou digite seu comando.' : error instanceof Error ? error.message : 'Não foi possível acessar o microfone.'); }
   finally { if(active.current) setStarting(false); }
 };
 const p = prepared?.proposal;
 return <>
   <PageHeader title="Assistente IA" subtitle="Sua loja, no comando da sua voz" />
   <div className="mb-4 rounded-2xl border border-border bg-card p-5">
     <div className="mb-3 flex items-center gap-3"><Sparkles className="text-primary" size={24}/><h2 className="text-lg font-bold">Fale o que você precisa</h2></div>
     <p className="text-sm text-muted-foreground">Vendas, estoque, pedidos, clientes e ordens de serviço. A IA prepara; você confere e confirma.</p>
     <div className="mt-4 grid gap-2 sm:grid-cols-2">
       {['Consultar meu estoque','Vender 2 unidades de [produto] no Pix','Adicionar 3 unidades de [produto] aos pedidos','Cadastrar cliente [nome], telefone [número]','Abrir serviço de [reparo] para [cliente], valor [valor], prazo [data]'].map(example=><div key={example} className="rounded-xl bg-accent p-3 text-xs text-muted-foreground">“{example}”</div>)}
     </div>
   </div>
   <form onSubmit={e=>{e.preventDefault(); if(command.trim() && !busy && !listening && online && !syncing) handleCommand(command.trim());}} className="rounded-2xl border border-border bg-card p-5">
     <label htmlFor="voice-command" className="mb-2 block text-sm font-semibold">Seu comando</label>
     <textarea id="voice-command" ref={inputRef} value={command} disabled={busy || listening} maxLength={3000} onChange={e=>{setCommand(e.target.value);setPrepared(null);setDone(null);}} placeholder="Fale pelo microfone ou escreva o que deseja fazer…" rows={3} className="w-full resize-y rounded-xl border border-border bg-background p-3 text-sm disabled:opacity-60" />
     <div className="mt-3 flex flex-wrap gap-2">
       <button type="button" disabled={busy || !online || (!listening && (!supported || syncing))} onClick={()=>listening ? recorder.current?.stop() : void startRecording()} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground disabled:opacity-50">{listening ? <Square size={18}/> : <Mic size={18}/>} {listening ? 'Parar e interpretar' : 'Ouvir comando'}</button>
       <button type="submit" disabled={!command.trim() || busy || listening || !online || syncing} className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-semibold disabled:opacity-50">{busy ? <Loader2 size={16} className="animate-spin"/> : <Sparkles size={16}/>} Interpretar comando</button>
     </div>
     {!supported && <p className="mt-3 text-xs text-muted-foreground">Microfone indisponível neste navegador. Você pode digitar o comando.</p>}
     {!online && <p role="alert" className="mt-3 text-sm text-destructive">A IA precisa de internet. Conecte-se para continuar; seu comando permanece aqui.</p>}
     {syncing && <p className="mt-3 text-xs text-muted-foreground">Aguarde a sincronização dos dados antes de usar a IA.</p>}
     <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck size={14}/> Ao interpretar, sua fala e os dados necessários da conta são processados pela IA. Requer internet e créditos de IA.</p>
   </form>
   {message && <div role="status" aria-live="polite" className="mt-4 whitespace-pre-wrap rounded-2xl border border-border bg-accent p-4 text-sm">{message}</div>}
   {p && prepared?.id && <section aria-label="Revisar ação" className="mt-4 rounded-2xl border border-primary/40 bg-card p-5">
     <h2 className="mb-3 font-bold">{({venda:'Revisar venda',pedido:'Revisar pedido',cliente:'Revisar cliente',servico:'Revisar ordem de serviço',consulta:'Consulta',ajuda:'Ajuda'})[p.action]}</h2>
     {p.items.map(item=><div key={item.productId} className="mb-2 rounded-xl bg-accent p-3 text-sm"><strong>{item.name}</strong><div className="text-xs text-muted-foreground">{item.category} · {item.qty} unidade(s){p.action==='venda' ? ` · ${brl(item.price)} cada` : ''}</div></div>)}
     {p.action==='venda' && <div className="space-y-1 text-sm"><p>Cliente: {p.customerName || 'Cliente avulso'}</p><p>Pagamento: {p.payment}</p><p>Garantia: 90 dias · Sem desconto</p><p className="font-bold">Total: {brl(p.total)}</p><p className="text-xs text-muted-foreground">A confirmação registra a venda, baixa o estoque e adiciona os itens aos pedidos.</p></div>}
     {p.action==='pedido' && <p className="text-sm text-muted-foreground">Os itens serão adicionados aos pedidos, separados por categoria, sem alterar o estoque.</p>}
     {p.action==='cliente' && <div className="space-y-1 text-sm"><p>Nome: {p.name}</p><p>Telefone: {p.phone || 'Não informado'}</p>{p.notes && <p>Observações: {p.notes}</p>}</div>}
     {p.action==='servico' && <div className="space-y-1 text-sm"><p>Serviço: {p.work}</p><p>Cliente: {p.customerName}</p><p>Telefone: {p.phone || 'Não informado'}</p><p>Prazo: {p.deadline}</p><p>Técnico: {p.technician || 'Não informado'}</p><p>Valor: {brl(p.total)}</p>{p.notes && <p>Detalhes: {p.notes}</p>}<p className="text-xs text-muted-foreground">A ordem será aberta. Fotos podem ser adicionadas depois na aba Serviços.</p></div>}
     <div className="mt-4 flex flex-wrap gap-2"><button disabled={busy || listening || !online || syncing} onClick={()=>confirmation.mutate({data:{id:prepared.id!}})} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground disabled:opacity-50"><Check size={16}/>Confirmar ação</button><button disabled={busy || listening} onClick={cancel} className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-sm"><X size={16}/>Cancelar proposta</button></div>
     <p className="mt-3 text-xs text-muted-foreground">Você também pode abrir o microfone e dizer “confirmar” ou “cancelar”. Para corrigir, fale o comando completo novamente. Proposta válida por 15 minutos.</p>
   </section>}
   {done && <button onClick={()=>void navigate({to:done==='venda'?'/vendas':done==='pedido'?'/pedidos':done==='cliente'?'/clientes':'/servicos'})} className="mt-4 rounded-xl border border-border px-4 py-3 text-sm font-semibold">Ver registro salvo</button>}
 </>;
}
