import { CheckCircle2, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useI18n } from '../i18n';

export interface EvalReport {
  available: boolean;
  file?: string;
  summary?: {
    date: string;
    git: string;
    model: string;
    prompt_version: string;
    cases: number;
    passed: number;
    isolation: { cross_queries: number; leaks: number; errors: number };
    intake_times_s: Record<string, number | null>;
    check_pass_rates: Record<string, { passed: number; total: number }>;
  };
  results?: { id: string; title: string; passed: boolean; failed_checks: string[]; turns: number; status: string; error: string | null }[];
}

export function useEvalReport() {
  const [report, setReport] = useState<EvalReport | null>(null);
  useEffect(() => {
    api<EvalReport>('/api/evals/latest').then(setReport).catch(() => setReport({ available: false }));
  }, []);
  return report;
}

export function EvalResults({ report }: { report: EvalReport | null }) {
  const { t } = useI18n();
  if (!report) return <p className="text-muted-foreground">…</p>;
  if (!report.available || !report.summary || !report.results) return <p className="text-muted-foreground">{t('evals.none')}</p>;
  const s = report.summary;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat value={`${s.passed}/${s.cases}`} label={t('evals.passed')} />
        <Stat value={String(s.isolation.leaks)} label={t('evals.leaks')} />
        <Stat value={String(s.isolation.cross_queries)} label={t('evals.crossQueries')} />
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-2">{t('evals.case')}</th>
              <th className="px-3 py-2">{t('evals.result')}</th>
              <th className="px-3 py-2">{t('evals.failed')}</th>
            </tr>
          </thead>
          <tbody>
            {report.results.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="px-3 py-2">
                  <span className="font-mono text-xs text-muted-foreground">{r.id.slice(0, 2)}</span> {r.title}
                </td>
                <td className="px-3 py-2">
                  {r.passed ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-success"><CheckCircle2 className="h-4 w-4" />{t('evals.pass')}</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-danger"><XCircle className="h-4 w-4" />{t('evals.fail')}</span>
                  )}
                </td>
                <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{[...r.failed_checks, r.error ? 'error' : ''].filter(Boolean).join(', ') || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">{t('evals.meta', { model: s.model, prompt: s.prompt_version, git: s.git, date: s.date })}</p>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <p className="text-3xl font-semibold tracking-tight">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
