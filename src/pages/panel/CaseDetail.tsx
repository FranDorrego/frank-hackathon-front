import { ArrowLeft, ChevronDown, Download, FileText, Image as ImageIcon, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { RichText } from '../../components/RichText';
import { API, api, auth, download, type CaseDetail as CaseT, type TraceRun } from '../../lib/api';
import { useI18n } from '../../i18n';
import { AskBox } from './AskBox';
import { StatusBadge, UrgencyText, formatTime } from './Badges';

interface Trace {
  totals: Record<string, number>;
  runs: TraceRun[];
}

export function CaseDetail() {
  const { id } = useParams();
  const { t, lang } = useI18n();
  const [c, setC] = useState<CaseT | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [trace, setTrace] = useState<Trace | null>(null);
  const [showTrace, setShowTrace] = useState(false);

  const load = useCallback(() => {
    api<CaseT>(`/api/cases/${id}`).then(setC).catch(() => setNotFound(true));
  }, [id]);

  useEffect(() => {
    load();
    const iv = setInterval(load, 2500);
    return () => clearInterval(iv);
  }, [load]);

  useEffect(() => {
    if (showTrace) api<Trace>(`/api/cases/${id}/trace`).then(setTrace).catch(() => setTrace(null));
  }, [showTrace, id, c?.updated_at]);

  if (notFound) return <p className="text-muted-foreground">404</p>;
  if (!c) return <p className="text-muted-foreground">{t('panel.loading')}</p>;

  const setStatus = async (status: string) => {
    await api(`/api/cases/${c.id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/panel/cases" className="mb-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3 w-3" />{t('panel.back')}</Link>
          <h1 className="flex flex-wrap items-center gap-3 text-2xl font-semibold">
            {c.reference} <StatusBadge status={c.status} /> <UrgencyText urgency={c.urgency} />
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {c.client_name} · {c.client_phone} · {t(`panel.types.${c.type}`)}
            {c.contract && ` · ${c.contract.policy_number}`} · {formatTime(c.created_at, lang)}
            {c.intake_seconds != null && ` · ${t('panel.intakeTime')}: ${Math.round(c.intake_seconds / 60)} min`}
          </p>
        </div>
        <div data-tour="case-actions" className="flex flex-wrap gap-2">
          <select aria-label={t('panel.setStatus')} value="" onChange={(e) => e.target.value && setStatus(e.target.value)} className="rounded-md border bg-card px-2 py-2 text-sm">
            <option value="">{t('panel.setStatus')}…</option>
            {['ready_for_advisor', 'in_progress', 'closed', 'escalated'].map((s) => <option key={s} value={s}>{t(`panel.statuses.${s}`)}</option>)}
          </select>
          <button type="button" onClick={() => download(`/api/cases/${c.id}/export?format=pdf`, `${c.reference}.pdf`)} className="inline-flex items-center gap-1 rounded-md border bg-card px-3 py-2 text-sm"><Download className="h-4 w-4" />{t('panel.downloadPdf')}</button>
          <button type="button" onClick={() => download(`/api/cases/${c.id}/export?format=json`, `${c.reference}.json`)} className="inline-flex items-center gap-1 rounded-md border bg-card px-3 py-2 text-sm"><Download className="h-4 w-4" />{t('panel.downloadJson')}</button>
        </div>
      </div>

      <div data-tour="case-main" className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)]">
        {/* left: data and summary */}
        <div className="space-y-6">
          <Card title={t('panel.summary')}>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{c.summary || '—'}</p>
            {c.escalation_reason && (
              <p className="mt-3 rounded-md bg-danger/10 p-2 text-xs"><strong>{t('panel.escalation')}:</strong> {c.escalation_reason}</p>
            )}
          </Card>
          <Card title={t('panel.data')}>
            <dl className="space-y-2 text-sm">
              {Object.entries(c.data).map(([k, v]) => (
                <div key={k} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-2 border-b pb-2 last:border-0">
                  <dt className="text-xs text-muted-foreground">{c.field_labels[k] ?? k}</dt>
                  <dd className="break-words">{typeof v === 'boolean' ? (v ? '✔︎' : '✘') : String(v)}</dd>
                </div>
              ))}
              {c.missing_fields.length > 0 && (
                <p className="pt-1 text-xs text-warning">{t('panel.missing')}: {c.missing_fields.map((f) => c.field_labels[f] ?? f).join(', ')}</p>
              )}
            </dl>
          </Card>
          <Card title={t('panel.clauses')}>
            {c.cited_clauses.length ? (
              <ul className="space-y-1 text-sm">
                {c.cited_clauses.map((cl) => (
                  <li key={cl.clause}><span className="rounded bg-primary/15 px-1.5 font-mono text-xs font-semibold text-primary">{cl.clause}</span> <span className="text-xs text-muted-foreground">{cl.source}</span></li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">—</p>}
          </Card>
        </div>

        {/* center: transcript and files */}
        <div className="space-y-6">
          <Card title={t('panel.transcript')}>
            <div className="max-h-[560px] space-y-3 overflow-y-auto pr-1">
              {c.messages.map((m) => (
                <div key={m.id} className={`flex ${m.role === 'client' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[88%] rounded-xl px-3 py-2 text-sm ${m.role === 'client' ? 'bg-primary text-white' : 'bg-muted'}`}>
                    {m.role === 'agent' ? <RichText text={m.content} tone="light" /> : <p className="whitespace-pre-wrap">{m.content}</p>}
                    {m.attachments?.length > 0 && <p className="mt-1 text-xs opacity-80">📎 {m.attachments.map((a) => a.name).join(', ')}</p>}
                    <p className="mt-1 text-[10px] opacity-60">{formatTime(m.created_at, lang)}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card title={t('panel.files')}>
            {c.files.length ? (
              <ul className="space-y-2 text-sm">
                {c.files.map((f) => (
                  <li key={f.id} className="flex items-start gap-2">
                    {f.kind === 'photo' ? <ImageIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> : <FileText className="mt-0.5 h-4 w-4 shrink-0 text-primary" />}
                    <div className="min-w-0">
                      {f.kind === 'photo' && <Thumb url={f.url} alt={f.original_name} />}
                      <button type="button" onClick={() => download(f.url, f.original_name)} className="font-medium text-primary hover:underline">{f.original_name}</button>
                      {f.description && <p className="text-xs text-muted-foreground">{f.description}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">{t('panel.noFiles')}</p>}
            {c.requested_documents.length > 0 && (
              <p className="mt-3 text-xs text-muted-foreground">{t('panel.requestedDocs')}: {c.requested_documents.map((d) => d.motivo).join(' · ')}</p>
            )}
          </Card>
        </div>

        {/* right: case RAG chat */}
        <div className="space-y-3">
          <AskBox path={`/api/cases/${c.id}/ask`} title={`${t('panel.askCase')} · RAG ${c.rag_status}`} disabledText={c.rag_status !== 'ready' ? t('panel.ragNotReady') : undefined} />
          {c.rag_status !== 'ready' && c.status !== 'intake' && (
            <button type="button" onClick={async () => { await api(`/api/cases/${c.id}/rebuild-rag`, { method: 'POST' }); load(); }} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
              <RefreshCw className="h-3 w-3" /> {t('panel.rebuild')}
            </button>
          )}
        </div>
      </div>

      {/* bottom: collapsible agent trace */}
      <div className="rounded-xl border bg-card">
        <button type="button" onClick={() => setShowTrace((s) => !s)} className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold" aria-expanded={showTrace}>
          {t('panel.trace')} <ChevronDown className={`h-4 w-4 transition ${showTrace ? 'rotate-180' : ''}`} />
        </button>
        {showTrace && trace && (
          <div className="border-t p-4">
            <p className="mb-3 font-mono text-xs text-muted-foreground">
              {Object.entries(trace.totals).map(([k, v]) => `${k}=${v}`).join(' · ')}
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left font-mono text-xs">
                <thead className="text-muted-foreground">
                  <tr><th className="py-1 pr-3">turn.step</th><th className="pr-3">kind</th><th className="pr-3">tool / stop</th><th className="pr-3">input</th><th className="pr-3">output</th><th className="pr-3">tok in/out (cache)</th><th>ms</th></tr>
                </thead>
                <tbody>
                  {trace.runs.map((r) => (
                    <tr key={r.id} className={`border-t align-top ${r.kind === 'retry' || r.kind === 'error' ? 'bg-danger/5' : r.kind === 'guardrail' ? 'bg-warning/10' : ''}`}>
                      <td className="py-1.5 pr-3">{r.turn}.{r.step}</td>
                      <td className="pr-3">{r.kind}</td>
                      <td className="pr-3">{r.tool_name || r.stop_reason}</td>
                      <td className="max-w-[260px] truncate pr-3" title={JSON.stringify(r.input)}>{JSON.stringify(r.input)}</td>
                      <td className="max-w-[320px] truncate pr-3" title={JSON.stringify(r.output)}>{JSON.stringify(r.output)}</td>
                      <td className="pr-3">{r.tokens_in}/{r.tokens_out} ({r.cache_read_tokens})</td>
                      <td>{r.latency_ms}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** A case photo. The file endpoint needs the advisor's token, so it is fetched and shown from memory. */
function Thumb({ url, alt }: { url: string; alt: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let made = '';
    fetch(`${API}${url}`, { headers: auth.access ? { Authorization: `Bearer ${auth.access}` } : {} })
      .then((r) => (r.ok ? r.blob() : Promise.reject()))
      .then((b) => { made = URL.createObjectURL(b); setSrc(made); })
      .catch(() => undefined);
    return () => { if (made) URL.revokeObjectURL(made); };
  }, [url]);
  return src ? <img src={src} alt={alt} className="mb-1.5 max-h-52 rounded-lg border object-cover" /> : null;
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-4">
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}
