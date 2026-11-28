import { Loader2, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { RichText } from '../../components/RichText';
import { ApiError, api, type Answer } from '../../lib/api';
import { useI18n } from '../../i18n';

interface Turn {
  q: string;
  a?: Answer;
  error?: string;
}

/** Chat over a RAG (client or case). The RAG is resolved by the server from the URL's owner. */
export function AskBox({ path, title, disabledText }: { path: string; title: string; disabledText?: string }) {
  const { t } = useI18n();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);

  async function ask(e: FormEvent) {
    e.preventDefault();
    const question = q.trim();
    if (!question || busy) return;
    setQ('');
    setBusy(true);
    setTurns((x) => [...x, { q: question }]);
    try {
      const a = await api<Answer>(path, { method: 'POST', body: JSON.stringify({ question }) });
      setTurns((x) => x.map((tr, i) => (i === x.length - 1 ? { ...tr, a } : tr)));
    } catch (err) {
      const msg = err instanceof ApiError && err.status === 503 ? t('panel.ragNotReady') : t('panel.error');
      setTurns((x) => x.map((tr, i) => (i === x.length - 1 ? { ...tr, error: msg } : tr)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col rounded-xl border bg-card">
      <h3 className="border-b px-4 py-3 text-sm font-semibold">{title}</h3>
      <div className="max-h-[420px] min-h-[120px] flex-1 space-y-4 overflow-y-auto p-4 text-sm">
        {disabledText && <p className="text-xs text-muted-foreground">{disabledText}</p>}
        {turns.map((tr, i) => (
          <div key={i} className="space-y-2">
            <p className="ml-auto w-fit max-w-[90%] rounded-lg bg-primary px-3 py-2 text-white">{tr.q}</p>
            {tr.error && <p className="text-xs text-danger">{tr.error}</p>}
            {!tr.a && !tr.error && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            {tr.a && (
              <div className="rounded-lg bg-muted px-3 py-2">
                <RichText text={tr.a.answer} tone="light" />
                {tr.a.citations.filter((c) => tr.a!.used.includes(c.n)).length > 0 && (
                  <details className="mt-2 text-xs text-muted-foreground">
                    <summary className="cursor-pointer">{t('panel.sources')}</summary>
                    <ul className="mt-1 space-y-1">
                      {tr.a.citations.filter((c) => tr.a!.used.includes(c.n)).map((c) => (
                        <li key={c.n}>
                          <strong>[{c.n}]</strong> {c.source} {c.clauses.length > 0 && <span className="font-mono">({c.clauses.slice(0, 4).join(', ')})</span>} — {c.text.slice(0, 220)}…
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      <form onSubmit={ask} className="flex gap-2 border-t p-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('panel.askPlaceholder')} aria-label={t('panel.askPlaceholder')} className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 text-sm" />
        <button type="submit" disabled={busy} className="rounded-md bg-action px-3 text-action-foreground disabled:opacity-50" aria-label={t('panel.ask')}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
}
