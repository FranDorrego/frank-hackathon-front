import { ArrowLeft, Briefcase, LogOut, ShieldCheck, Users } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LangSwitch } from '../../components/LangSwitch';
import { api, auth } from '../../lib/api';
import { useI18n } from '../../i18n';

interface Me {
  name: string;
  username: string;
}

export function PanelLayout() {
  const { t } = useI18n();
  const [me, setMe] = useState<Me | null>(null);
  const [failed, setFailed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!auth.access) {
      setFailed(true);
      return;
    }
    api<Me>('/api/me').then(setMe).catch(() => setFailed(true));
  }, []);

  if (failed) return <Navigate to={`/panel/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (!me) return <p className="p-8 text-muted-foreground">{t('panel.loading')}</p>;

  const item = 'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium';
  return (
    <div className="min-h-screen bg-muted/50 md:grid md:grid-cols-[220px_1fr]">
      <aside className="flex items-center justify-between gap-2 border-b bg-ink px-4 py-3 text-ink-text md:flex-col md:items-stretch md:justify-start md:border-b-0 md:py-6">
        <Link to="/" className="flex items-center gap-2 text-sm font-semibold md:mb-6">
          <ShieldCheck className="h-5 w-5 text-primary" /> <span className="hidden sm:inline">Assistente de Sinistros</span>
        </Link>
        <nav className="flex gap-1 md:flex-col">
          <NavLink to="/panel/cases" className={({ isActive }) => `${item} ${isActive ? 'bg-primary text-white' : 'text-ink-mute hover:text-ink-text'}`}>
            <Briefcase className="h-4 w-4" /> {t('panel.cases')}
          </NavLink>
          <NavLink to="/panel/clients" className={({ isActive }) => `${item} ${isActive ? 'bg-primary text-white' : 'text-ink-mute hover:text-ink-text'}`}>
            <Users className="h-4 w-4" /> {t('panel.clients')}
          </NavLink>
        </nav>
        <div className="flex items-center gap-2 md:mt-auto md:flex-col md:items-start md:gap-3">
          <LangSwitch dark />
          <p className="hidden text-xs text-ink-mute md:block">{me.name}</p>
          <button type="button" onClick={() => { auth.clear(); navigate('/panel/login'); }} className="flex items-center gap-1 text-xs text-ink-mute hover:text-ink-text">
            <LogOut className="h-3.5 w-3.5" /> <span className="hidden sm:inline">{t('panel.logout')}</span>
          </button>
          <Link to="/" className="hidden items-center gap-1 text-xs text-ink-mute hover:text-ink-text md:flex"><ArrowLeft className="h-3.5 w-3.5" />{t('panel.backToSite')}</Link>
        </div>
      </aside>
      <main className="min-w-0 p-4 sm:p-6 lg:p-8">
        <p className="mb-4 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-foreground">{t('footer.disclaimer')}</p>
        <Outlet />
      </main>
    </div>
  );
}

export function Login() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('mediador.demo');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const next = new URLSearchParams(location.search).get('next') || '/panel/cases';

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const r = await api<{ access: string; refresh: string }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
      auth.set(r.access, r.refresh);
      navigate(next.startsWith('/panel') ? next : '/panel/cases');
    } catch {
      setError(t('panel.loginError'));
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border border-ink-line bg-ink-soft p-6 text-ink-text">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">{t('panel.login')}</h1>
          <LangSwitch dark />
        </div>
        <label className="block text-sm">
          {t('panel.username')}
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" className="mt-1 w-full rounded-md border border-ink-line bg-ink px-3 py-2" />
        </label>
        <label className="block text-sm">
          {t('panel.password')}
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className="mt-1 w-full rounded-md border border-ink-line bg-ink px-3 py-2" />
        </label>
        {error && <p className="text-sm text-logo-red">{error}</p>}
        <button type="submit" className="w-full rounded-md bg-action py-2.5 text-sm font-semibold text-action-foreground hover:brightness-110">{t('panel.enter')}</button>
        <p className="text-xs text-ink-mute">{t('panel.demoCreds')}</p>
        <Link to="/" className="block text-xs text-ink-mute hover:text-ink-text">← {t('panel.backToSite')}</Link>
      </form>
    </div>
  );
}
