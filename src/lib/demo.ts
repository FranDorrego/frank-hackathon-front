import { useEffect, useState } from 'react';
import { api, auth } from './api';

/** The public demo advisor. These credentials are printed on the login page: the panel is a shared demo. */
export const DEMO_USER = 'mediador.demo';
export const DEMO_PASS = 'demo-frank-2026';

export async function ensureDemoLogin(): Promise<boolean> {
  if (auth.access) {
    try { await api('/api/me'); return true; } catch { auth.clear(); }
  }
  try {
    const r = await api<{ access: string; refresh: string }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: DEMO_USER, password: DEMO_PASS }) });
    auth.set(r.access, r.refresh);
    return true;
  } catch {
    return false;
  }
}

export interface LiveChat {
  reference: string;
  first_name: string;
  status: string;
  type: string;
  messages: number;
  last_role: string;
  last_text: string;
  updated_at: string;
}

/** Conversations going on in the public demo right now (first names and a short excerpt), polled while `on`. */
export function useDemoLive(on = true, everyMs = 3000) {
  const [chats, setChats] = useState<LiveChat[]>([]);
  useEffect(() => {
    if (!on) return;
    let alive = true;
    const load = () => fetch('/api/demo/live').then((r) => (r.ok ? r.json() : { chats: [] })).then((d) => { if (alive) setChats(d.chats ?? []); }).catch(() => undefined);
    load();
    const id = setInterval(load, everyMs);
    return () => { alive = false; clearInterval(id); };
  }, [on, everyMs]);
  return chats;
}

export const phoneTestUrl = () => `${window.location.origin}/m`;

/** Lets the panel's presentation ask a real page to show something (e.g. fill the new-client form). */
export const tourBus = new EventTarget();
