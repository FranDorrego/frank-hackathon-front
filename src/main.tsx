import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { I18nProvider } from './i18n';
import { Landing } from './pages/Landing';
import { Mobile } from './pages/Mobile';
import { Stats } from './pages/Stats';
import { CaseDetail } from './pages/panel/CaseDetail';
import { Cases } from './pages/panel/Cases';
import { ClientDetail, Clients } from './pages/panel/Clients';
import { Login, PanelLayout } from './pages/panel/PanelLayout';
import './styles/tokens.css';

/** One page view per route, for /estadisticas. The device id lives in a cookie set by the server. */
function Track() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (pathname.startsWith('/estadisticas')) return;
    const path = pathname.replace(/\/\d+/g, '/:id');
    fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
      body: JSON.stringify({ path, referrer: document.referrer, lang: document.documentElement.lang || navigator.language.slice(0, 2) }) }).catch(() => undefined);
  }, [pathname]);
  return null;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <BrowserRouter>
        <Track />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/m" element={<Mobile />} />
          <Route path="/estadisticas" element={<Stats />} />
          <Route path="/panel/login" element={<Login />} />
          <Route path="/panel" element={<PanelLayout />}>
            <Route index element={<Navigate to="cases" replace />} />
            <Route path="cases" element={<Cases />} />
            <Route path="cases/:id" element={<CaseDetail />} />
            <Route path="clients" element={<Clients />} />
            <Route path="clients/:id" element={<ClientDetail />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </I18nProvider>
  </StrictMode>,
);
