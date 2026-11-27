import { Radio } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type CaseListItem } from '../../lib/api';
import { useI18n } from '../../i18n';
import { StatusBadge, UrgencyText, formatTime } from './Badges';

const FILTERS = ['', 'ready_for_advisor', 'escalated', 'in_progress', 'closed', 'intake'];

export function Cases() {
  const { t, lang } = useI18n();
  const [cases, setCases] = useState<CaseListItem[] | null>(null);
  const [filter, setFilter] = useState('');
  const [fresh, setFresh] = useState<Set<number>>(new Set());
  const known = useRef<Map<number, string>>(new Map());

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const q = new URLSearchParams({ include_intake: '1' });
        if (filter) q.set('status', filter);
        const data = await api<CaseListItem[]>(`/api/cases?${q}`);
        if (!alive) return;
        const isFirst = known.current.size === 0;
        const changed = new Set<number>();
        for (const c of data) {
          const prev = known.current.get(c.id);
          if (!isFirst && prev !== c.updated_at) changed.add(c.id);
          known.current.set(c.id, c.updated_at);
        }
        if (changed.size) setFresh((f) => new Set([...f, ...changed]));
        setCases(data);
      } catch {
        if (alive) setCases((c) => c ?? []);
      }
    };
    load();
    const id = setInterval(load, 4000); // live: poll every 4 s (SSE also available at /api/cases/stream)
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [filter]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          {t('panel.cases')} <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-xs font-medium text-success"><Radio className="h-3 w-3 animate-pulse" />{t('panel.live')}</span>
        </h1>
        <div className="flex flex-wrap gap-1">
          {FILTERS.map((f) => (
            <button key={f || 'all'} type="button" onClick={() => { known.current.clear(); setFilter(f); }} aria-pressed={filter === f}
              className={`rounded-md border px-2.5 py-1 text-xs ${filter === f ? 'border-primary bg-primary text-white' : 'bg-card'}`}>
              {f ? t(`panel.statuses.${f}`) : t('panel.all')}
            </button>
          ))}
        </div>
      </div>
      {!cases ? (
        <p className="text-muted-foreground">{t('panel.loading')}</p>
      ) : cases.length === 0 ? (
        <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">{t('panel.noCases')} <Link to="/#demo" className="text-primary underline">Demo</Link></p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-muted text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">#</th>
                <th className="px-4 py-2.5">{t('panel.status')}</th>
                <th className="px-4 py-2.5">{t('panel.urgency')}</th>
                <th className="px-4 py-2.5">{t('panel.client')}</th>
                <th className="px-4 py-2.5">{t('panel.type')}</th>
                <th className="px-4 py-2.5">{t('panel.missing')}</th>
                <th className="px-4 py-2.5">{t('panel.time')}</th>
              </tr>
            </thead>
            <tbody>
              {cases.map((c) => (
                <tr key={c.id} className={`border-t transition-colors hover:bg-muted/60 ${fresh.has(c.id) ? 'bg-primary/5' : ''}`}>
                  <td className="px-4 py-3 font-mono text-xs">
                    <Link to={`/panel/cases/${c.id}`} className="font-semibold text-primary hover:underline">{c.reference}</Link>
                    {fresh.has(c.id) && <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">{t('panel.new')}</span>}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                  <td className="px-4 py-3"><UrgencyText urgency={c.urgency} /></td>
                  <td className="px-4 py-3">{c.client_name}</td>
                  <td className="px-4 py-3">{t(`panel.types.${c.type}`)}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{c.missing_fields.length || '—'}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{formatTime(c.created_at, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
