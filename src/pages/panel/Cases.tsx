import { AlertTriangle, CheckCircle2, FlaskConical, Image as ImageIcon, Inbox, MessageCircle, Radio, XCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, type CaseListItem } from '../../lib/api';
import { QRCodeSVG } from 'qrcode.react';
import { useI18n } from '../../i18n';
import { phoneTestUrl } from '../../lib/demo';
import { StatusBadge, UrgencyText, formatTime } from './Badges';

/**
 * The advisor's home: what is happening right now (conversations still open), the cases ready to
 * work on, and the automated test conversations. Everything refreshes on its own.
 */
type Row = CaseListItem;
type Tab = 'cases' | 'tests';
interface LiveEval {
  running: boolean;
  total?: number;
  done?: number;
  passed?: number;
  current?: { id: string; title: string } | null;
  results?: { id: string; title: string; passed: boolean; failed_checks: string[]; case_id: number }[];
}

const FILTERS = ['', 'ready_for_advisor', 'escalated', 'in_progress', 'closed', 'intake'];
const POLL_MS = 2500;
/** a conversation counts as open while the client wrote or was answered in the last 5 minutes */
export const OPEN_MS = 5 * 60 * 1000;
export const isOpen = (c: { status: string; updated_at: string }) => c.status === 'intake' && Date.now() - new Date(c.updated_at).getTime() < OPEN_MS;

function ago(iso: string, lang: string) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 8) return lang === 'pt' ? 'agora mesmo' : 'just now';
  if (s < 60) return lang === 'pt' ? `há ${s} s` : `${s}s ago`;
  if (s < 3600) return lang === 'pt' ? `há ${Math.round(s / 60)} min` : `${Math.round(s / 60)} min ago`;
  return formatTime(iso, lang);
}

export function Cases() {
  const { t, lang } = useI18n();
  const L = (pt: string, en: string) => (lang === 'pt' ? pt : en);
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'tests' ? 'tests' : 'cases';
  const setTab = (next: Tab) => setParams(next === 'tests' ? { tab: 'tests' } : {}, { replace: true });
  const [rows, setRows] = useState<Row[] | null>(null);
  const [tests, setTests] = useState<Row[]>([]);
  const [evalLive, setEvalLive] = useState<LiveEval>({ running: false });
  const [filter, setFilter] = useState('');
  const [fresh, setFresh] = useState<Set<number>>(new Set());
  const [, tick] = useState(0);
  const known = useRef<Map<number, string>>(new Map());

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [data, ev, live] = await Promise.all([
          api<Row[]>('/api/cases'),
          api<Row[]>('/api/cases?eval=only').catch(() => [] as Row[]),
          api<LiveEval>('/api/evals/live').catch(() => ({ running: false }) as LiveEval),
        ]);
        if (!alive) return;
        const first = known.current.size === 0;
        const changed = new Set<number>();
        for (const c of data) {
          if (!first && known.current.get(c.id) !== c.updated_at) changed.add(c.id);
          known.current.set(c.id, c.updated_at);
        }
        if (changed.size) setFresh((f) => new Set([...f, ...changed]));
        setRows(data);
        setTests(ev);
        setEvalLive(live);
      } catch {
        if (alive) setRows((c) => c ?? []);
      }
      tick((n) => n + 1);
    };
    load();
    const id = setInterval(load, POLL_MS);
    return () => { alive = false; clearInterval(id); };
  }, []);

  const all = rows ?? [];
  // no useMemo: what is open depends on the clock, and the list is re-read every poll
  const live = all.filter(isOpen);
  const handed = all.filter((c) => !isOpen(c) && (!filter || c.status === filter));
  const today = new Date().toDateString();
  const kpis = [
    { icon: Radio, label: L('Conversas em direto', 'Live conversations'), value: live.length, tone: 'text-emerald-600', pulse: live.length > 0 },
    { icon: Inbox, label: L('Prontos a tratar', 'Ready to work on'), value: all.filter((c) => c.status === 'ready_for_advisor').length, tone: 'text-primary' },
    { icon: AlertTriangle, label: L('Urgentes ou escalados', 'Urgent or escalated'), value: all.filter((c) => c.status !== 'closed' && (c.urgency === 'high' || c.status === 'escalated')).length, tone: 'text-danger' },
    { icon: CheckCircle2, label: L('Abertos hoje', 'Opened today'), value: all.filter((c) => new Date(c.created_at).toDateString() === today).length, tone: 'text-foreground' },
  ];

  if (!rows) return <p className="text-muted-foreground">{t('panel.loading')}</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          {t('panel.cases')}
          <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-xs font-medium text-success"><Radio className="h-3 w-3 animate-pulse" />{t('panel.live')}</span>
        </h1>
        <div className="flex rounded-lg border bg-card p-1 text-sm font-medium">
          <button type="button" onClick={() => setTab('cases')} aria-pressed={tab === 'cases'} className={`rounded-md px-3 py-1.5 ${tab === 'cases' ? 'bg-primary text-white' : 'text-muted-foreground'}`}>{L('Clientes', 'Clients')}</button>
          <button type="button" onClick={() => setTab('tests')} aria-pressed={tab === 'tests'} className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 ${tab === 'tests' ? 'bg-primary text-white' : 'text-muted-foreground'}`}>
            <FlaskConical className="h-4 w-4" />{L('Testes automáticos', 'Automated tests')}
            {evalLive.running && <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />}
          </button>
        </div>
      </div>

      {tab === 'cases' ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {kpis.map((k) => (
              <div key={k.label} className="rounded-2xl border bg-card p-4">
                <p className="flex items-center gap-2 text-sm text-muted-foreground"><k.icon className={`h-4 w-4 ${k.tone} ${k.pulse ? 'animate-pulse' : ''}`} />{k.label}</p>
                <p className={`mt-1 font-display text-4xl font-semibold leading-none ${k.tone}`}>{k.value}</p>
              </div>
            ))}
          </div>

          <a data-tour="qr-card" href={phoneTestUrl()} target="_blank" rel="noreferrer" className="flex flex-wrap items-center gap-5 rounded-2xl border-2 border-primary/40 bg-card p-4 transition hover:border-primary">
            <span className="rounded-xl border bg-white p-2"><QRCodeSVG value={phoneTestUrl()} size={132} marginSize={0} level="M" /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-2xl font-semibold leading-tight">{t('qr.card')}</span>
              <span className="mt-1 block max-w-xl text-[15px] leading-relaxed text-muted-foreground">{t('qr.cardLead')}</span>
              <span className="mt-2 block font-mono text-sm text-primary">{phoneTestUrl().replace(/^https?:\/\//, '')}</span>
            </span>
          </a>

          <section data-tour="live">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Radio className="h-4 w-4 text-emerald-600" />{L('A acontecer agora', 'Happening now')}</h2>
            {live.length === 0 ? (
              <p className="rounded-2xl border border-dashed bg-card/60 p-5 text-sm text-muted-foreground">
                {L('Nenhuma conversa aberta neste momento. Assim que um cliente escrever, aparece aqui, mensagem a mensagem. Passados 5 minutos sem atividade, a conversa passa para o histórico.', 'No open conversation right now. As soon as a client writes, it shows up here, message by message. After 5 minutes without activity, a conversation moves to the history.')}{' '}
                <Link to="/m" target="_blank" className="font-medium text-primary underline">{L('Abrir o teste no telemóvel', 'Open the phone test')}</Link>
              </p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {live.map((c) => <LiveCard key={c.id} c={c} lang={lang} L={L} typeLabel={c.type ? t(`panel.types.${c.type}`) : L('A identificar', 'Identifying')} />)}
              </div>
            )}
          </section>

          <section data-tour="history">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold"><Inbox className="h-4 w-4 text-primary" />{L('Histórico', 'History')}</h2>
              <div className="flex flex-wrap gap-1">
                {FILTERS.map((f) => (
                  <button key={f || 'all'} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f}
                    className={`rounded-md border px-2.5 py-1 text-xs ${filter === f ? 'border-primary bg-primary text-white' : 'bg-card'}`}>
                    {f ? t(`panel.statuses.${f}`) : t('panel.all')}
                  </button>
                ))}
              </div>
            </div>
            {handed.length === 0 ? (
              <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">{t('panel.noCases')} <Link to="/#demo" className="text-primary underline">Demo</Link></p>
            ) : (
              <ul className="space-y-2">
                {handed.map((c) => (
                  <li key={c.id}>
                    <Link to={`/panel/cases/${c.id}`} className={`block rounded-2xl border bg-card p-4 transition hover:border-primary hover:shadow-md ${fresh.has(c.id) ? 'border-primary/60 bg-primary/5' : ''}`}>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-mono text-sm font-semibold text-primary">{c.reference}</span>
                        <StatusBadge status={c.status} />
                        <UrgencyText urgency={c.urgency} />
                        {fresh.has(c.id) && <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-white">{t('panel.new')}</span>}
                        <span className="ml-auto text-xs text-muted-foreground">{ago(c.updated_at, lang)}</span>
                      </div>
                      <p className="mt-1.5 text-[15px] font-semibold">{c.client_name} <span className="font-normal text-muted-foreground">· {c.type ? t(`panel.types.${c.type}`) : '—'}{c.policy_number ? ` · ${c.policy_number}` : ''}</span></p>
                      {c.summary && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{c.summary}</p>}
                      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" />{c.message_count ?? 0} {L('mensagens', 'messages')}</span>
                        <span className="inline-flex items-center gap-1"><ImageIcon className="h-3.5 w-3.5" />{c.files_count ?? 0} {L('ficheiros', 'files')}</span>
                        <span>{c.filled_fields ?? 0} {L('dados recolhidos', 'details collected')}</span>
                        {c.missing_fields.length > 0 && <span className="text-warning">{c.missing_fields.length} {L('em falta', 'missing')}</span>}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : (
        <Tests tests={tests} live={evalLive} lang={lang} L={L} />
      )}
    </div>
  );
}

function LiveCard({ c, lang, L, typeLabel }: { c: Row; lang: string; L: (pt: string, en: string) => string; typeLabel: string }) {
  const m = c.last_message;
  const waiting = m?.role === 'client';
  const total = (c.filled_fields ?? 0) + c.missing_fields.length;
  const pct = total ? Math.round(((c.filled_fields ?? 0) / total) * 100) : 0;
  return (
    <Link to={`/panel/cases/${c.id}`} className="block rounded-2xl border-2 border-emerald-500/40 bg-card p-4 transition hover:border-emerald-500 hover:shadow-md">
      <div className="flex items-center gap-2">
        <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" /></span>
        <span className="font-semibold">{c.client_name}</span>
        <span className="ml-auto text-xs text-muted-foreground">{ago(c.updated_at, lang)}</span>
      </div>
      <p className="mt-0.5 text-xs text-muted-foreground">{c.reference} · {typeLabel}{c.is_eval ? ` · ${L('teste', 'test')}` : ''}</p>
      {m && (
        <p className={`mt-3 line-clamp-3 rounded-xl px-3 py-2 text-sm leading-snug ${m.role === 'client' ? 'bg-[#d7f8c8] text-slate-900' : 'bg-muted'}`}>
          <span className="mb-0.5 block text-[11px] font-semibold opacity-70">{m.role === 'client' ? L('Cliente', 'Client') : L('Assistente', 'Assistant')}</span>
          {m.content}
        </p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">{waiting ? L('O assistente está a responder…', 'The assistant is replying…') : L('À espera do cliente', 'Waiting for the client')}</p>
      <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-emerald-500 transition-[width] duration-700" style={{ width: `${pct}%` }} /></div>
        <span>{c.filled_fields ?? 0}/{total || '—'} {L('dados', 'details')}</span>
        <span className="inline-flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" />{c.message_count ?? 0}</span>
        {(c.files_count ?? 0) > 0 && <span className="inline-flex items-center gap-1"><ImageIcon className="h-3.5 w-3.5" />{c.files_count}</span>}
      </div>
    </Link>
  );
}

function Tests({ tests, live, lang, L }: { tests: Row[]; live: LiveEval; lang: string; L: (pt: string, en: string) => string }) {
  const { t } = useI18n();
  const done = live.done ?? 0;
  const total = live.total ?? 0;
  const running = tests.filter(isOpen).slice(0, 3);
  const verdict = new Map((live.results ?? []).map((r) => [r.case_id, r]));
  return (
    <div className="space-y-5">
      <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
        {L('Cada teste é uma conversa completa entre o agente real e um cliente simulado por outro modelo. Aqui vê-as a decorrer e o resultado de cada uma, incluindo as que falham.',
          'Each test is a full conversation between the real agent and a client simulated by another model. You can watch them run here, with the result of each one, failures included.')}
      </p>
      {total > 0 && (
        <div data-tour="tests-progress" className="rounded-2xl border bg-card p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-semibold">{live.running ? L('Bateria de testes a correr', 'Test run in progress') : L('Última bateria de testes', 'Latest test run')}</p>
            <p className="font-display text-2xl font-semibold">{done}<span className="text-muted-foreground">/{total}</span> <span className="text-sm font-normal text-emerald-600">{live.passed ?? 0} {L('aprovados', 'passed')}</span></p>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${Math.round((done / total) * 100)}%` }} /></div>
          {live.running && live.current && <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><Radio className="h-4 w-4 animate-pulse text-emerald-600" />{live.current.id} · {live.current.title}</p>}
        </div>
      )}
      {running.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {running.map((c) => <LiveCard key={c.id} c={c} lang={lang} L={L} typeLabel={c.type ? t(`panel.types.${c.type}`) : L('A identificar', 'Identifying')} />)}
        </div>
      )}
      {(live.results?.length ?? 0) > 0 && (
        <ul data-tour="tests-results" className="grid gap-2 lg:grid-cols-2">
          {[...(live.results ?? [])].reverse().map((r) => (
            <li key={r.id}>
              <Link to={tests.some((c) => c.id === r.case_id) ? `/panel/cases/${r.case_id}` : '#'} className="flex items-start gap-3 rounded-xl border bg-card px-3 py-2.5 text-sm hover:border-primary">
                {r.passed ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />}
                <span className="min-w-0"><span className="block font-medium">{r.title}</span>{!r.passed && <span className="font-mono text-xs text-muted-foreground">{r.failed_checks.join(', ')}</span>}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div>
        <h2 className="mb-2 text-sm font-semibold">{L('Conversas de teste', 'Test conversations')} ({tests.length})</h2>
        {tests.length === 0 ? (
          <p className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">{L('Ainda não há conversas de teste.', 'No test conversations yet.')}</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border bg-card">
            <table className="w-full min-w-[640px] text-left text-sm">
              <tbody>
                {tests.slice(0, 80).map((c) => {
                  const v = verdict.get(c.id);
                  return (
                    <tr key={c.id} className="border-t first:border-0 hover:bg-muted/60">
                      <td className="px-4 py-2.5 font-mono text-xs"><Link to={`/panel/cases/${c.id}`} className="font-semibold text-primary hover:underline">{c.reference}</Link></td>
                      <td className="px-2 py-2.5">{v ? (v.passed ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <XCircle className="h-4 w-4 text-danger" />) : null}</td>
                      <td className="px-2 py-2.5"><StatusBadge status={c.status} /></td>
                      <td className="px-2 py-2.5">{c.client_name}</td>
                      <td className="max-w-[340px] truncate px-2 py-2.5 text-muted-foreground">{c.last_message?.content ?? '—'}</td>
                      <td className="px-4 py-2.5 text-right text-xs text-muted-foreground">{ago(c.updated_at, lang)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
