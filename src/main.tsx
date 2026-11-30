import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { I18nProvider } from './i18n';
import { Landing } from './pages/Landing';
import { Mobile } from './pages/Mobile';
import { CaseDetail } from './pages/panel/CaseDetail';
import { Cases } from './pages/panel/Cases';
import { ClientDetail, Clients } from './pages/panel/Clients';
import { Login, PanelLayout } from './pages/panel/PanelLayout';
import './styles/tokens.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/m" element={<Mobile />} />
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
