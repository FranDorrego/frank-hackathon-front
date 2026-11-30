import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ApiError, api, auth } from '../lib/api';
import { useI18n } from '../i18n';

/** Usage statistics of the site. Not linked from anywhere: /estadisticas, behind the panel login. */
interface Row { key: string; views: number; visitors: number }
interface StatsT {
  views: number; visitors: number; views_24h: number; visitors_24h: number; online_5min: number; returning: number;
  by_day: { day: string; views: number; visitors: number }[];
  by_country: Row[]; by_path: Row[]; by_device: Row[]; by_referrer: Row[];
  visitors_list: { id: string; views: number; first: string; last: string; country: string; device: string }[];
  since: string | null;
}

export function Stats() {
  const { lang } = useI18n();
  const L = (pt: string, en: string) => (lang === 'pt' ? pt : en);
  const [d, setD] = useState<StatsT | null>(null);
  const [denied, setDenied] = useState(!auth.access);
  useEffect(() => {
    if (denied) return;
    let alive = true;
    const load = () => api<StatsT>('/api/stats').then((x) => { if (alive) setD(x); }).catch((e) => { if (e instanceof ApiError && e.status === 401) setDenied(true); });
    load();
    const id = setInterval(load, 10000);
    return () => { alive = false; clearInterval(id); };
  }, [denied]);
  if (denied) return <Navigate to="/panel/login?next=/estadisticas" replace />;
  if (!d) return <p className="paper min-h-screen bg-background p-8 text-muted-foreground">…</p>;
  const fmt = (iso: string) => new Date(iso).toLocaleString(lang === 'pt' ? 'pt-PT' : 'en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const region = (code: string) => { try { return code.length === 2 ? new Intl.DisplayNames([lang], { type: 'region' }).of(code) ?? code : code; } catch { return code; } };
  const peak = Math.max(1, ...d.by_day.map((x) => x.views));
  const kpis = [
    [L('Dispositivos únicos', 'Unique devices'), d.visitors], [L('Visualizações', 'Page views'), d.views],
    [L('Dispositivos (24 h)', 'Devices (24 h)'), d.visitors_24h], [L('Visualizações (24 h)', 'Views (24 h)'), d.views_24h],
    [L('A ver agora (5 min)', 'Viewing now (5 min)'), d.online_5min], [L('Voltaram noutro dia', 'Came back another day'), d.returning],
  ] as const;
  const Table = ({ title, rows, label }: { title: string; rows: Row[]; label?: (k: string) => string }) => (
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="mb-2 text-sm font-semibold">{title}</h2>
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-1 font-medium" /><th className="py-1 text-right font-medium">{L('Vistas', 'Views')}</th><th className="py-1 text-right font-medium">{L('Dispositivos', 'Devices')}</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.key} className="border-t"><td className="max-w-[220px] truncate py-1.5">{label ? label(r.key) : r.key}</td><td className="py-1.5 text-right tabular-nums">{r.views}</td><td className="py-1.5 text-right tabular-nums">{r.visitors}</td></tr>)}</tbody>
      </table>
    </section>
  );
  return (
    <div className="paper min-h-screen bg-background p-5 text-foreground sm:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="font-display text-3xl font-semibold">{L('Estatísticas de uso', 'Usage statistics')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{L('Cada dispositivo recebe um identificador aleatório num cookie. Não se guarda o endereço IP: só o país indicado pela rede.', 'Each device gets a random id in a cookie. The IP address is not stored: only the country reported by the network.')}{d.since && ` · ${L('desde', 'since')} ${fmt(d.since)}`}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {kpis.map(([k, v]) => <div key={k} className="rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="mt-1 font-display text-3xl font-semibold tabular-nums">{v}</p></div>)}
        </div>
        <section className="rounded-2xl border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold">{L('Últimos 14 dias', 'Last 14 days')}</h2>
          <div className="flex h-40 items-end gap-2">
            {d.by_day.map((x) => (
              <div key={x.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${x.day}: ${x.views} / ${x.visitors}`}>
                <span className="text-xs tabular-nums text-muted-foreground">{x.views}</span>
                <div className="w-full max-w-[56px] rounded-t-md bg-primary" style={{ height: `${Math.max(3, (x.views / peak) * 100)}%` }} />
                <span className="text-[11px] text-muted-foreground">{x.day.slice(8)}/{x.day.slice(5, 7)}</span>
              </div>
            ))}
          </div>
        </section>
        <div className="grid gap-4 md:grid-cols-2">
          <Table title={L('De onde', 'From where')} rows={d.by_country} label={region} />
          <Table title={L('Páginas', 'Pages')} rows={d.by_path} />
          <Table title={L('Dispositivo', 'Device')} rows={d.by_device} />
          <Table title={L('Origem', 'Referrer')} rows={d.by_referrer} label={(k) => (k === '—' ? L('Direto', 'Direct') : k)} />
        </div>
        <section className="rounded-2xl border bg-card p-4">
          <h2 className="mb-2 text-sm font-semibold">{L('Dispositivos recentes', 'Recent devices')}</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-1 font-medium">ID</th><th className="font-medium">{L('País', 'Country')}</th><th className="font-medium">{L('Dispositivo', 'Device')}</th><th className="text-right font-medium">{L('Vistas', 'Views')}</th><th className="text-right font-medium">{L('Primeira', 'First')}</th><th className="text-right font-medium">{L('Última', 'Last')}</th></tr></thead>
              <tbody>{d.visitors_list.map((v) => <tr key={v.id + v.first} className="border-t"><td className="py-1.5 font-mono text-xs">{v.id}…</td><td>{region(v.country)}</td><td>{v.device}</td><td className="text-right tabular-nums">{v.views}</td><td className="text-right text-xs text-muted-foreground">{fmt(v.first)}</td><td className="text-right text-xs text-muted-foreground">{fmt(v.last)}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
