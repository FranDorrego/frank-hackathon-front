import { ArrowLeft, Camera, CheckCheck, CheckCircle2, Loader2, Paperclip, Send, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { RichText } from '../components/RichText';
import { API, ApiError, api, postStream, type ChatEvent } from '../lib/api';
import { useI18n } from '../i18n';

/**
 * The phone test: pick a fictitious client, then talk to the assistant in a full-screen
 * messaging view, photos included. It is the same back end as the demo on the landing page,
 * so every conversation shows up live on the advisor's panel.
 */
interface DemoClient { is_new?: boolean; name: string; first_name: string; phone: string; language: 'pt' | 'en'; blurb: string; policies: { type: string; number: string }[] }
interface Session { session_token: string; case_reference: string }
interface Bubble { id: string; role: 'client' | 'agent' | 'card'; text: string; time: string; images?: string[]; files?: string[]; card?: { kind: 'created' | 'escalated'; reference: string } }

let seq = 0;
const nid = () => `m${++seq}`;
const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const COLORS = ['#e0457b', '#f5a524', '#6d4fc4', '#2f855a', '#0a6cff'];

export function Mobile() {
  const { t, lang, setLang } = useI18n();
  const L = (pt: string, en: string) => (lang === 'pt' ? pt : en);
  const [clients, setClients] = useState<DemoClient[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [client, setClient] = useState<DemoClient | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState<{ id: number; name: string; url?: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api<{ clients: DemoClient[] }>('/api/demo/scenarios').then((d) => setClients(d.clients)).catch(() => setFailed(true));
  }, []);
  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' }); }, [bubbles, status, pending]);

  async function open(c: DemoClient) {
    setError('');
    setClient(c);
    setBubbles([]);
    setPending([]);
    try {
      setSession(await api<Session>('/api/chat/session', { method: 'POST', body: JSON.stringify({ phone: c.phone }) }));
    } catch (e) {
      setClient(null);
      setError(e instanceof ApiError && e.status === 429 ? t('demo.errorRate') : t('demo.errorGeneric'));
    }
  }

  async function send(text: string) {
    if (!session || busy) return;
    const sent = pending;
    if (!text.trim() && sent.length === 0) return;
    setBusy(true); setError(''); setInput(''); setPending([]);
    const agentId = nid();
    setBubbles((b) => [...b,
      { id: nid(), role: 'client', text, time: now(), images: sent.filter((a) => a.url).map((a) => a.url!), files: sent.filter((a) => !a.url).map((a) => a.name) },
      { id: agentId, role: 'agent', text: '', time: now() }]);
    const patch = (fn: (p: string) => string) => setBubbles((b) => b.map((x) => (x.id === agentId ? { ...x, text: fn(x.text) } : x)));
    try {
      await postStream('/api/chat/message', { session_token: session.session_token, text, attachments: sent.map((a) => a.id) }, (e: ChatEvent) => {
        if (e.type === 'token') { setStatus(''); patch((p) => p + e.text); }
        else if (e.type === 'reset') patch(() => '');
        else if (e.type === 'replace') patch(() => e.text);
        else if (e.type === 'tool') setStatus(e.status === 'running' ? t(`demo.tool_${e.name}`) : '');
        else if (e.type === 'case_created' || e.type === 'escalated')
          setBubbles((b) => [...b, { id: nid(), role: 'card', text: '', time: now(), card: { kind: e.type === 'case_created' ? 'created' : 'escalated', reference: e.reference } }]);
        else if (e.type === 'error') setError(t('demo.errorGeneric'));
      });
    } catch (e) {
      setError(e instanceof ApiError && e.status === 429 ? t('demo.errorRate') : t('demo.errorGeneric'));
    } finally {
      setBusy(false); setStatus('');
      setBubbles((b) => {
        const cards = b.filter((x) => x.role === 'card');
        return [...b.filter((x) => x.role !== 'card' && !(x.role === 'agent' && !x.text)), ...cards.filter((c, i, a) => a.findIndex((y) => y.card?.reference === c.card?.reference) === i)];
      });
    }
  }

  async function upload(file: File) {
    if (!session) return;
    setUploading(true); setError('');
    try {
      const form = new FormData();
      form.append('session_token', session.session_token);
      form.append('file', file);
      const r = await fetch(`${API}/api/chat/upload`, { method: 'POST', body: form });
      if (!r.ok) throw new Error();
      const d = await r.json();
      setPending((p) => [...p, { id: d.id, name: d.name, url: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined }]);
    } catch {
      setError(L('Não foi possível enviar o ficheiro (JPG, PNG, WebP ou PDF).', 'The file could not be sent (JPG, PNG, WebP or PDF).'));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
      if (camRef.current) camRef.current.value = '';
    }
  }

  // ---------- start screen: who are you?
  if (!client || !session) {
    return (
      <div className="paper flex min-h-[100dvh] flex-col bg-background px-5 pb-8 pt-6 text-foreground">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-5 w-5 text-primary" />Assistente de Sinistros</p>
          <div className="flex overflow-hidden rounded-lg border text-xs font-semibold">
            {(['pt', 'en'] as const).map((l) => <button key={l} type="button" onClick={() => setLang(l)} className={`px-2.5 py-1.5 ${lang === l ? 'bg-primary text-white' : 'bg-card'}`}>{l.toUpperCase()}</button>)}
          </div>
        </div>
        <h1 className="mt-8 font-display text-3xl font-semibold leading-tight">{L('Experimente como se fosse um cliente', 'Try it as if you were a client')}</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{L('Escolha quem quer ser. Depois é só conversar, como no WhatsApp: conte um sinistro, envie fotografias. Tudo aparece em direto no painel do mediador.', 'Pick who you want to be. Then just chat, as on WhatsApp: describe a claim, send photos. Everything shows up live on the advisor\'s panel.')}</p>
        {failed && <p className="mt-6 rounded-xl border bg-card p-4 text-sm text-muted-foreground">{t('demo.unavailable')}</p>}
        {!clients && !failed && <p className="mt-6 flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{t('demo.loading')}</p>}
        <div className="mt-6 space-y-3">
          {clients?.map((c, i) => (
            <button key={c.phone} type="button" onClick={() => open(c)} disabled={!!client}
              className="flex w-full items-center gap-4 rounded-2xl border-2 bg-card p-4 text-left shadow-sm transition active:scale-[0.98] disabled:opacity-60">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-display text-lg font-semibold text-white" style={{ background: COLORS[i % COLORS.length] }}>{c.first_name[0]}</span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block text-[17px] font-semibold">{L('Começar como', 'Start as')} {c.first_name}{c.is_new && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 align-middle text-[11px] font-semibold text-emerald-700">{L('novo', 'new')}</span>}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{c.policies.map((p) => t(`panel.types.${p.type}`)).join(', ')} · {c.language === 'pt' ? 'Português' : 'English'}</span>
              </span>
              {client?.phone === c.phone ? <Loader2 className="h-5 w-5 animate-spin text-primary" /> : <Send className="h-5 w-5 text-primary" />}
            </button>
          ))}
        </div>
        {error && <p className="mt-4 text-sm text-danger">{error}</p>}
        <p className="mt-auto pt-8 text-xs leading-relaxed text-muted-foreground">{t('footer.disclaimer')}</p>
      </div>
    );
  }

  // ---------- the conversation
  const hint = client.language === 'pt' ? 'Mensagem' : 'Message';
  return (
    <div className="flex h-[100dvh] flex-col bg-[#ece5dd] text-slate-900">
      <header className="flex items-center gap-3 bg-[#1f7a66] px-3 py-2.5 text-white">
        <button type="button" onClick={() => { setClient(null); setSession(null); }} aria-label={L('Voltar', 'Back')} className="-ml-1 rounded-full p-1.5"><ArrowLeft className="h-5 w-5" /></button>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20"><ShieldCheck className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate font-semibold">{L('Mediador · Assistente', 'Advisor · Assistant')}</span>
          <span className="block truncate text-xs text-white/80">{busy ? (status || L('a escrever…', 'typing…')) : `${L('a falar como', 'chatting as')} ${client.name}`}</span>
        </span>
      </header>

      <div ref={scroller} className="flex-1 space-y-2 overflow-y-auto px-3 py-3" aria-live="polite">
        <p className="mx-auto w-fit max-w-[90%] rounded-lg bg-[#fff5c4] px-3 py-1.5 text-center text-xs text-slate-700 shadow-sm">{L('Demo com dados fictícios. Escreva o que aconteceu para começar.', 'Demo with fictitious data. Write what happened to begin.')}</p>
        {bubbles.map((b) => b.role === 'card' && b.card ? (
          <div key={b.id} className="mx-auto w-fit max-w-[92%] rounded-xl bg-white px-4 py-3 text-sm shadow-sm">
            <p className="flex items-center gap-2 font-semibold">
              {b.card.kind === 'created' ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <ShieldAlert className="h-4 w-4 text-amber-600" />}
              {b.card.kind === 'created' ? t('demo.caseCreated') : t('demo.caseEscalated')} · {b.card.reference}
            </p>
            <p className="mt-1 text-xs text-slate-600">{L('Já está no painel do mediador.', 'It is already on the advisor\'s panel.')}</p>
          </div>
        ) : (
          <div key={b.id} className={`flex ${b.role === 'client' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[84%] rounded-2xl px-3 py-2 text-[15px] leading-snug shadow-sm ${b.role === 'client' ? 'rounded-tr-sm bg-[#d7f8c8]' : 'rounded-tl-sm bg-white'}`}>
              {b.images?.map((u) => <img key={u} src={u} alt="" className="mb-1.5 max-h-56 w-full rounded-lg object-cover" />)}
              {b.files?.map((f) => <p key={f} className="mb-1 flex items-center gap-1.5 rounded-lg bg-black/5 px-2 py-1.5 text-sm"><Paperclip className="h-4 w-4" />{f}</p>)}
              {b.text ? <RichText text={b.text} /> : b.role === 'agent' ? <span className="inline-flex gap-1 py-1">{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-blink rounded-full bg-slate-400" style={{ animationDelay: `${i * 0.2}s` }} />)}</span> : null}
              <p className="mt-0.5 flex items-center justify-end gap-1 text-[11px] text-slate-500">{b.time}{b.role === 'client' && <CheckCheck className="h-3.5 w-3.5 text-sky-500" />}</p>
            </div>
          </div>
        ))}
      </div>

      {error && <p className="bg-white px-4 py-2 text-xs text-red-600">{error}</p>}
      {pending.length > 0 && (
        <div className="flex gap-2 overflow-x-auto bg-[#f0f0f0] px-3 pt-2">
          {pending.map((p) => p.url ? <img key={p.id} src={p.url} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" /> : <span key={p.id} className="flex h-16 shrink-0 items-center gap-1 rounded-lg bg-white px-3 text-xs"><Paperclip className="h-4 w-4" />{p.name}</span>)}
        </div>
      )}
      <form className="flex items-end gap-2 bg-[#f0f0f0] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        <div className="flex min-h-[44px] flex-1 items-end rounded-3xl bg-white px-2 shadow-sm">
          <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} aria-label={t('demo.attach')} className="p-2.5 text-slate-500">{uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Paperclip className="h-5 w-5" />}</button>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={1} maxLength={2000} placeholder={hint} aria-label={hint}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
            className="max-h-28 min-h-[44px] flex-1 resize-none bg-transparent px-1 py-2.5 text-[16px] focus:outline-none" />
          <button type="button" disabled={uploading} onClick={() => camRef.current?.click()} aria-label={L('Tirar fotografia', 'Take a photo')} className="p-2.5 text-slate-500"><Camera className="h-5 w-5" /></button>
        </div>
        <button type="submit" disabled={busy || (!input.trim() && pending.length === 0)} aria-label={t('demo.send')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1f7a66] text-white disabled:opacity-50">
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
        </button>
      </form>
    </div>
  );
}
