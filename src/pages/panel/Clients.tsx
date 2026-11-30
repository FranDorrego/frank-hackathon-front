import { ArrowLeft, Plus, Upload } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, api, type ClientT } from '../../lib/api';
import { useI18n } from '../../i18n';
import { tourBus } from '../../lib/demo';
import { AskBox } from './AskBox';

const ragColor = (s: string) => (s === 'ready' ? 'text-success' : s === 'error' ? 'text-danger' : 'text-warning');

export function Clients() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientT[] | null>(null);
  const [form, setForm] = useState({ name: '', phone: '+351', language: 'pt' });
  const [error, setError] = useState('');

  useEffect(() => {
    api<ClientT[]>('/api/clients').then(setClients).catch(() => setClients([]));
  }, []);
  // the panel's presentation fills this form in to show the step; nothing is submitted
  useEffect(() => {
    const fill = () => setForm({ name: 'Sofia Almeida', phone: '+351910000123', language: 'pt' });
    const clear = () => setForm({ name: '', phone: '+351', language: 'pt' });
    tourBus.addEventListener('fill-client', fill);
    tourBus.addEventListener('clear', clear);
    return () => { tourBus.removeEventListener('fill-client', fill); tourBus.removeEventListener('clear', clear); };
  }, []);

  async function create(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const c = await api<ClientT>('/api/clients', { method: 'POST', body: JSON.stringify(form) });
      navigate(`/panel/clients/${c.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? JSON.stringify(err.body) : t('panel.error'));
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div>
        <h1 className="mb-5 text-2xl font-semibold">{t('panel.clients')}</h1>
        {!clients ? <p className="text-muted-foreground">{t('panel.loading')}</p> : (
          <div data-tour="clients-table" className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-muted text-xs uppercase tracking-wide text-muted-foreground">
                <tr><th className="px-4 py-2.5">{t('panel.name')}</th><th className="px-4 py-2.5">{t('panel.phone')}</th><th className="px-4 py-2.5">{t('panel.contracts')}</th><th className="px-4 py-2.5">{t('panel.rag')}</th><th className="px-4 py-2.5">{t('panel.cases')}</th></tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.id} className="border-t hover:bg-muted/60">
                    <td className="px-4 py-3">
                      <Link to={`/panel/clients/${c.id}`} className="font-medium text-primary hover:underline">{c.name}</Link>
                      {c.is_demo && <span className="ml-2 rounded bg-muted px-1.5 text-[10px] uppercase text-muted-foreground">{t('panel.demoClient')}</span>}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{c.phone}</td>
                    <td className="px-4 py-3 text-xs">{c.contracts.map((k) => `${t(`panel.types.${k.type}`)} ${k.policy_number}`).join(', ') || '—'}</td>
                    <td className={`px-4 py-3 text-xs ${ragColor(c.rag_status)}`}>{c.rag_status}</td>
                    <td className="px-4 py-3 text-xs">{c.cases_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <form data-tour="new-client" onSubmit={create} className="h-fit space-y-3 rounded-xl border bg-card p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold"><Plus className="h-4 w-4" />{t('panel.newClient')}</h2>
        <label className="block text-xs">{t('panel.name')}<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm" /></label>
        <label className="block text-xs">{t('panel.phone')}<input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full rounded-md border bg-background px-3 py-2 font-mono text-sm" /></label>
        <label className="block text-xs">{t('panel.language')}
          <select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm">
            <option value="pt">Português</option><option value="en">English</option>
          </select>
        </label>
        {error && <p className="break-words text-xs text-danger">{error}</p>}
        <button type="submit" className="w-full rounded-md bg-action py-2 text-sm font-semibold text-action-foreground">{t('panel.create')}</button>
      </form>
    </div>
  );
}

export function ClientDetail() {
  const { id } = useParams();
  const { t } = useI18n();
  const [c, setC] = useState<ClientT | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [form, setForm] = useState({ type: 'auto', policy_number: '', insurer_name: '' });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api<ClientT>(`/api/clients/${id}`).then(setC).catch(() => setNotFound(true));
  }, [id]);

  useEffect(() => {
    load();
    const iv = setInterval(load, 5000);
    return () => clearInterval(iv);
  }, [load]);

  async function upload(e: FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append('file', file);
      await api(`/api/clients/${id}/contracts`, { method: 'POST', body: fd });
      setForm({ type: 'auto', policy_number: '', insurer_name: '' });
      setFile(null);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? JSON.stringify(err.body) : t('panel.error'));
    } finally {
      setBusy(false);
    }
  }

  if (notFound) return <p className="text-muted-foreground">404</p>;
  if (!c) return <p className="text-muted-foreground">{t('panel.loading')}</p>;
  return (
    <div className="space-y-6">
      <div>
        <Link to="/panel/clients" className="mb-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3 w-3" />{t('panel.back')}</Link>
        <h1 className="text-2xl font-semibold">{c.name}</h1>
        <p className="text-sm text-muted-foreground">{c.phone} · {c.language.toUpperCase()} · {t('panel.rag')}: <span className={ragColor(c.rag_status)}>{c.rag_status}</span></p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <section data-tour="contracts" className="rounded-xl border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold">{t('panel.contracts')}</h2>
            {c.contracts.length ? (
              <ul className="space-y-2 text-sm">
                {c.contracts.map((k) => (
                  <li key={k.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 last:border-0">
                    <span><strong>{t(`panel.types.${k.type}`)}</strong> {k.policy_number} · <span className="text-muted-foreground">{k.insurer_name}</span><br /><span className="text-xs text-muted-foreground">{k.file_name}</span></span>
                    <span className={`text-xs ${ragColor(k.ingest_status)}`}>{t('panel.ingest')}: {k.ingest_status}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">—</p>}
          </section>
          <form data-tour="add-contract" onSubmit={upload} className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><Upload className="h-4 w-4" />{t('panel.addContract')}</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block text-xs">{t('panel.type')}
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="mt-1 w-full rounded-md border bg-background px-2 py-2 text-sm">
                  {['auto', 'home', 'health', 'other'].map((x) => <option key={x} value={x}>{t(`panel.types.${x}`)}</option>)}
                </select>
              </label>
              <label className="block text-xs">{t('panel.policyNumber')}<input required value={form.policy_number} onChange={(e) => setForm({ ...form, policy_number: e.target.value })} className="mt-1 w-full rounded-md border bg-background px-2 py-2 text-sm" /></label>
              <label className="block text-xs">{t('panel.insurer')}<input required value={form.insurer_name} onChange={(e) => setForm({ ...form, insurer_name: e.target.value })} className="mt-1 w-full rounded-md border bg-background px-2 py-2 text-sm" /></label>
            </div>
            <label className="block text-xs">{t('panel.file')}<input required type="file" accept=".pdf,.txt,.md,.docx" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm" /></label>
            {error && <p className="break-words text-xs text-danger">{error}</p>}
            <button type="submit" disabled={busy} className="rounded-md bg-action px-4 py-2 text-sm font-semibold text-action-foreground disabled:opacity-50">{t('panel.upload')}</button>
          </form>
        </div>
        <AskBox path={`/api/clients/${c.id}/ask`} title={t('panel.askClient')} />
      </div>
    </div>
  );
}
