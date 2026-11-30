// API client. Same origin: nginx serves the SPA and proxies /api to Django.
export const API = (import.meta.env.VITE_API_BASE as string | undefined) ?? '';

const ACCESS = 'fh-access';
const REFRESH = 'fh-refresh';

function store(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const auth = {
  get access() {
    return store()?.getItem(ACCESS) ?? '';
  },
  set(access: string, refresh?: string) {
    store()?.setItem(ACCESS, access);
    if (refresh) store()?.setItem(REFRESH, refresh);
  },
  clear() {
    store()?.removeItem(ACCESS);
    store()?.removeItem(REFRESH);
  },
  get refresh() {
    return store()?.getItem(REFRESH) ?? '';
  },
};

export class ApiError extends Error {
  constructor(public status: number, public body: unknown) {
    super(`HTTP ${status}`);
  }
}

async function refreshToken(): Promise<boolean> {
  if (!auth.refresh) return false;
  const r = await fetch(`${API}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: auth.refresh }),
  });
  if (!r.ok) return false;
  const data = await r.json();
  auth.set(data.access, data.refresh);
  return true;
}

export async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (auth.access) headers.set('Authorization', `Bearer ${auth.access}`);
  const r = await fetch(`${API}${path}`, { ...init, headers });
  if (r.status === 401 && retry && auth.refresh && (await refreshToken())) return api<T>(path, init, false);
  const text = await r.text();
  const body = text ? safeJson(text) : null;
  if (!r.ok) throw new ApiError(r.status, body);
  return body as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function download(path: string, filename: string) {
  const r = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${auth.access}` } });
  if (!r.ok) throw new ApiError(r.status, null);
  const url = URL.createObjectURL(await r.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export type ChatEvent =
  | { type: 'token'; text: string }
  | { type: 'tool'; name: string; status: string }
  | { type: 'reset' }
  | { type: 'replace'; text: string }
  | { type: 'request_upload'; kind: string; reason: string }
  | { type: 'case_created'; case_id: number; reference: string }
  | { type: 'escalated'; case_id: number; reference: string; urgency: string }
  | { type: 'done'; message_id: number; case_status: string; reference: string }
  | { type: 'error'; message: string };

/** POST that answers with Server-Sent Events (EventSource only does GET). */
export async function postStream(path: string, body: unknown, onEvent: (e: ChatEvent) => void): Promise<void> {
  const r = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
    body: JSON.stringify(body),
  });
  if (!r.ok || !r.body) throw new ApiError(r.status, safeJson(await r.text()));
  const reader = r.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf('\n\n')) >= 0) {
      const chunk = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const data = chunk
        .split('\n')
        .filter((l) => l.startsWith('data:'))
        .map((l) => l.slice(5).trimStart())
        .join('\n');
      if (data) {
        try {
          onEvent(JSON.parse(data) as ChatEvent);
        } catch {
          /* ignore malformed chunk */
        }
      }
    }
  }
}

// --- types used by the panel ---------------------------------------------------------------
export interface Contract {
  id: number;
  type: string;
  policy_number: string;
  insurer_name: string;
  file_name: string;
  ingest_status: string;
  ingest_error: string;
  created_at: string;
}
export interface ClientT {
  id: number;
  name: string;
  phone: string;
  language: string;
  is_demo: boolean;
  rag_status: string;
  rag_error: string;
  contracts: Contract[];
  cases_count: number;
  created_at: string;
}
export interface CaseListItem {
  id: number;
  reference: string;
  client: number;
  client_name: string;
  type: string;
  status: string;
  urgency: string;
  summary: string;
  missing_fields: string[];
  intake_started_at: string;
  intake_finished_at: string | null;
  created_at: string;
  updated_at: string;
  is_eval?: boolean;
  policy_number?: string;
  last_message?: { role: 'client' | 'agent' | 'system'; content: string; created_at: string } | null;
  message_count?: number;
  files_count?: number;
  filled_fields?: number;
}
export interface Msg {
  id: number;
  role: 'client' | 'agent' | 'system';
  content: string;
  attachments: { id: number; name: string; kind: string; description?: string }[];
  created_at: string;
}
export interface CaseDetail extends CaseListItem {
  data: Record<string, unknown>;
  cited_clauses: { clause: string; source: string; question?: string }[];
  requested_documents: { tipo: string; motivo: string }[];
  escalation_reason: string;
  rag_status: string;
  notified_at: string | null;
  messages: Msg[];
  files: { id: number; kind: string; original_name: string; description: string; url: string }[];
  field_labels: Record<string, string>;
  contract: { type: string; policy_number: string; insurer_name: string } | null;
  client_phone: string;
  intake_seconds: number | null;
}
export interface Answer {
  answer: string;
  citations: { n: number; source: string; clauses: string[]; text: string }[];
  used: number[];
}
export interface TraceRun {
  id: number;
  turn: number;
  step: number;
  kind: string;
  tool_name: string;
  model: string;
  stop_reason: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  tokens_in: number;
  tokens_out: number;
  cache_read_tokens: number;
  latency_ms: number;
}
