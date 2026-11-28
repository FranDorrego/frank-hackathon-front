import { CheckCircle2, ExternalLink, Loader2, Paperclip, RotateCcw, Send, ShieldAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { API, ApiError, api, postStream, type ChatEvent } from '../lib/api';
import { useI18n } from '../i18n';
import { RichText } from './RichText';

interface DemoClient {
  name: string;
  first_name: string;
  phone: string;
  language: 'pt' | 'en';
  blurb: string;
  policies: { type: string; number: string; insurer: string }[];
}
interface Scenario {
  id: string;
  policy: string;
  pt: string;
  en: string;
  label_pt: string;
  label_en: string;
}
interface Session {
  session_token: string;
  client_first_name: string;
  client_name: string;
  language: string;
  case_id: number;
  case_reference: string;
  policy_type: string | null;
}
interface Bubble {
  id: string;
  role: 'client' | 'agent' | 'card';
  text: string;
  attachments?: string[];
  card?: { kind: 'created' | 'escalated'; reference: string; caseId: number };
}

let seq = 0;
const nid = () => `b${++seq}`;

export function ChatDemo() {
  const { t, lang } = useI18n();
  const [clients, setClients] = useState<DemoClient[] | null>(null);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [phone, setPhone] = useState('');
  const [session, setSession] = useState<Session | null>(null);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [toolStatus, setToolStatus] = useState('');
  const [uploadAsk, setUploadAsk] = useState('');
  const [pending, setPending] = useState<{ id: number; name: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api<{ clients: DemoClient[]; scenarios: Scenario[] }>('/api/demo/scenarios')
      .then((d) => {
        setClients(d.clients);
        setScenarios(d.scenarios);
        const preferred = d.clients.find((c) => c.language === lang) ?? d.clients[0];
        if (preferred) setPhone(preferred.phone);
      })
      .catch(() => setLoadError(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  }, [bubbles, toolStatus]);

  const client = clients?.find((c) => c.phone === phone);
  const policyType = client?.policies[0]?.type;
  const visibleScenarios = scenarios.filter((s) => s.policy === 'any' || s.policy === policyType);

  async function start(firstMessage?: string) {
    if (!client) return;
    setError('');
    setBubbles([]);
    setUploadAsk('');
    setPending([]);
    try {
      const s = await api<Session>('/api/chat/session', { method: 'POST', body: JSON.stringify({ phone: client.phone }) });
      setSession(s);
      if (firstMessage) await send(firstMessage, s);
    } catch (e) {
      setError(e instanceof ApiError && e.status === 429 ? t('demo.errorRate') : t('demo.errorGeneric'));
    }
  }

  async function send(text: string, s: Session | null = session) {
    if (!s || busy) return;
    const attachments = pending;
    if (!text.trim() && attachments.length === 0) return;
    setBusy(true);
    setError('');
    setInput('');
    setPending([]);
    setUploadAsk('');
    const agentId = nid();
    setBubbles((b) => [
      ...b,
      { id: nid(), role: 'client', text, attachments: attachments.map((a) => a.name) },
      { id: agentId, role: 'agent', text: '' },
    ]);
    const patchAgent = (fn: (prev: string) => string) =>
      setBubbles((b) => b.map((x) => (x.id === agentId ? { ...x, text: fn(x.text) } : x)));
    try {
      await postStream('/api/chat/message', { session_token: s.session_token, text, attachments: attachments.map((a) => a.id) }, (e: ChatEvent) => {
        switch (e.type) {
          case 'token':
            setToolStatus('');
            patchAgent((p) => p + e.text);
            break;
          case 'reset':
            patchAgent(() => '');
            break;
          case 'replace':
            patchAgent(() => e.text);
            break;
          case 'tool':
            setToolStatus(e.status === 'running' ? t(`demo.tool_${e.name}`) : '');
            break;
          case 'request_upload':
            setUploadAsk(e.reason);
            break;
          case 'case_created':
          case 'escalated':
            setBubbles((b) => [
              ...b,
              { id: nid(), role: 'card', text: '', card: { kind: e.type === 'case_created' ? 'created' : 'escalated', reference: e.reference, caseId: e.case_id } },
            ]);
            break;
          case 'error':
            setError(t('demo.errorGeneric'));
            break;
          default:
            break;
        }
      });
    } catch (e) {
      setError(e instanceof ApiError && e.status === 429 ? t('demo.errorRate') : t('demo.errorGeneric'));
    } finally {
      setBusy(false);
      setToolStatus('');
      // move a case card below the final agent text
      setBubbles((b) => {
        const cards = b.filter((x) => x.role === 'card');
        const rest = b.filter((x) => x.role !== 'card' && !(x.role === 'agent' && !x.text));
        return [...rest, ...cards.filter((c, i, arr) => arr.findIndex((y) => y.card?.reference === c.card?.reference && y.card?.kind === c.card?.kind) === i)];
      });
    }
  }

  async function upload(file: File) {
    if (!session) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('session_token', session.session_token);
      form.append('file', file);
      const r = await fetch(`${API}/api/chat/upload`, { method: 'POST', body: form });
      if (!r.ok) throw new Error();
      const data = await r.json();
      setPending((p) => [...p, { id: data.id, name: data.name }]);
    } catch {
      setError(t('demo.errorGeneric'));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  if (loadError) return <p className="rounded-lg border border-ink-line bg-ink-soft p-6 text-ink-mute">{t('demo.unavailable')}</p>;
  if (!clients) return <p className="flex items-center gap-2 text-ink-mute"><Loader2 className="h-4 w-4 animate-spin" />{t('demo.loading')}</p>;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      {/* selector */}
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-sm font-semibold text-ink-text">{t('demo.pickClient')}</p>
          <div className="grid gap-2">
            {clients.map((c) => (
              <button
                key={c.phone}
                type="button"
                onClick={() => { setPhone(c.phone); setSession(null); setBubbles([]); }}
                className={`rounded-lg border px-3 py-2.5 text-left transition ${c.phone === phone ? 'border-primary bg-primary/15' : 'border-ink-line bg-ink-soft hover:border-ink-mute'}`}
                aria-pressed={c.phone === phone}
              >
                <span className="flex items-center justify-between gap-2 text-sm font-semibold text-ink-text">
                  {c.name}
                  <span className="rounded bg-ink px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-ink-mute">{c.language}</span>
                </span>
                <span className="block text-xs text-ink-mute">{c.blurb}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold text-ink-text">{t('demo.pickScenario')}</p>
          <div className="flex flex-wrap gap-2">
            {visibleScenarios.map((s) => {
              const text = client?.language === 'en' ? s.en : s.pt;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={busy}
                  onClick={() => (session && bubbles.length === 0 ? send(text) : start(text))}
                  className="rounded-full border border-ink-line bg-ink-soft px-3 py-1.5 text-xs text-ink-text transition hover:border-primary disabled:opacity-50"
                >
                  {lang === 'en' ? s.label_en : s.label_pt}
                </button>
              );
            })}
          </div>
        </div>
        <p className="text-xs leading-relaxed text-ink-mute">{t('demo.limits')}</p>
      </div>

      {/* phone-like chat */}
      <div className="flex h-[600px] max-h-[78vh] flex-col overflow-hidden rounded-[28px] border-[6px] border-slate-900 bg-[#ece5dd] shadow-2xl">
        <div className="flex items-center justify-between gap-2 bg-[#1f7a66] px-4 py-3 text-white [&_p]:!text-white">
          <div className="min-w-0">
            <p className="truncate text-xs text-ink-mute">{t('demo.talkingAs')}</p>
            <p className="truncate text-sm font-semibold text-ink-text">
              {client?.name} · {client?.policies.map((p) => `${t(`panel.types.${p.type}`)} ${p.number}`).join(', ')}
            </p>
          </div>
          {session && (
            <button type="button" onClick={() => start()} className="flex shrink-0 items-center gap-1 rounded-md border border-white/40 px-2 py-1 text-xs text-white hover:bg-white/10">
              <RotateCcw className="h-3 w-3" /> {t('demo.restart')}
            </button>
          )}
        </div>

        <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-4" aria-live="polite">
          {!session && (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <button type="button" onClick={() => start()} className="rounded-lg bg-action px-5 py-2.5 text-sm font-semibold text-action-foreground hover:brightness-110">
                {t('demo.start')}
              </button>
              <p className="max-w-xs text-xs text-slate-600">{t('demo.panelHint')}</p>
            </div>
          )}
          {bubbles.map((b) =>
            b.role === 'card' && b.card ? (
              <div key={b.id} className="animate-fade-up rounded-xl border border-success/50 bg-white p-4 shadow-sm">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink-text">
                  {b.card.kind === 'created' ? <CheckCircle2 className="h-4 w-4 text-success" /> : <ShieldAlert className="h-4 w-4 text-warning" />}
                  {b.card.kind === 'created' ? t('demo.caseCreated') : t('demo.caseEscalated')} · {b.card.reference}
                </p>
                <Link to={`/panel/cases/${b.card.caseId}`} target="_blank" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                  {t('demo.openPanel')} <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <p className="mt-1 text-xs text-ink-mute">{t('demo.panelHint')}</p>
              </div>
            ) : (
              <div key={b.id} className={`flex ${b.role === 'client' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] animate-fade-up rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    b.role === 'client' ? 'rounded-br-sm bg-[#d7f8c8] text-slate-900 shadow-sm' : 'rounded-bl-sm bg-white text-slate-900 shadow-sm'
                  }`}
                >
                  {b.text ? <RichText text={b.text} /> : <TypingDots label={t('demo.typing')} />}
                  {b.attachments && b.attachments.length > 0 && (
                    <p className="mt-1 text-xs opacity-80">📎 {b.attachments.join(', ')}</p>
                  )}
                </div>
              </div>
            ),
          )}
          {toolStatus && <p className="pl-2 text-xs italic text-slate-600">{toolStatus}</p>}
        </div>

        {uploadAsk && (
          <div className="border-t border-ink-line bg-primary/10 px-4 py-2 text-xs text-ink-text">
            {t('demo.uploadAsk')} <span className="text-ink-mute">{uploadAsk}</span>
          </div>
        )}
        {error && <p className="border-t border-ink-line px-4 py-2 text-xs text-logo-red">{error}</p>}
        {pending.length > 0 && <p className="border-t border-ink-line px-4 py-1.5 text-xs text-ink-mute">📎 {pending.map((p) => p.name).join(', ')}</p>}

        <form
          className="flex items-end gap-2 border-t border-black/10 bg-[#f0f0f0] p-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          <button
            type="button"
            disabled={!session || uploading}
            onClick={() => fileRef.current?.click()}
            className={`rounded-lg p-2.5 text-ink-mute hover:text-ink-text disabled:opacity-40 ${uploadAsk ? 'animate-pulse text-primary' : ''}`}
            aria-label={t('demo.attach')}
            title={t('demo.attach')}
          >
            {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Paperclip className="h-5 w-5" />}
          </button>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={1}
            maxLength={2000}
            disabled={!session}
            placeholder={t('demo.placeholder')}
            aria-label={t('demo.placeholder')}
            className="max-h-32 min-h-[42px] flex-1 resize-none rounded-lg border border-ink-line bg-ink-soft px-3 py-2.5 text-sm text-ink-text placeholder:text-ink-mute focus:border-primary focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!session || busy || (!input.trim() && pending.length === 0)}
            className="rounded-lg bg-action p-2.5 text-action-foreground hover:brightness-110 disabled:opacity-40"
            aria-label={t('demo.send')}
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
          </button>
        </form>
      </div>
    </div>
  );
}

function TypingDots({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={label}>
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-1.5 w-1.5 animate-blink rounded-full bg-current" style={{ animationDelay: `${i * 0.2}s` }} />
      ))}
    </span>
  );
}
