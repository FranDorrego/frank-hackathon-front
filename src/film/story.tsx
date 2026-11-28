/**
 * The narrated story film (one video, PT and EN): an accident, what the client sees on WhatsApp,
 * and what the advisor receives. Drawn as a pure function of time `t` (seconds), like the other
 * stage videos. Scene start times match video/narration.json, whose texts are also the subtitles.
 * Original illustrations; clients, policies and the insurer are the fictitious demo data.
 */
import { Bell, CalendarDays, Camera, CheckCircle2, Database, FileText, Lock, MessageSquare, PhoneMissed, Search, ShieldCheck, X } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import narration from '../../video/narration.json';
import { AskMock, CaseSheet, PhoneChat } from '../components/mock/Mocks';
import type { ChatItem, L, Story } from '../data/story';

const cl = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => 1 - Math.pow(1 - cl(x), 3);
const inOut = (x: number) => { const c = cl(x); return c * c * (3 - 2 * c); };
const rise = (t: number, at: number, d = 0.5): CSSProperties => {
  const e = ease((t - at) / d);
  return { opacity: e, transform: `translateY(${(1 - e) * 18}px)` };
};
const pop = (t: number, at: number, d = 0.45): CSSProperties => {
  const e = ease((t - at) / d);
  return { opacity: cl((t - at) / 0.15), transform: `scale(${0.6 + 0.4 * e + 0.12 * Math.sin(Math.PI * cl((t - at) / d))})` };
};
const typed = (text: string, t: number, from: number, to: number) => text.slice(0, Math.round(text.length * cl((t - from) / (to - from))));

export const FILM_DUR = (narration as { film: { duration: number } }).film.duration;
const SEG = (narration as unknown as { film: Record<L, [number, string][]> }).film;
const S = [0, 11, 22, 34, 56, 62, 80, 91.5, FILM_DUR];

const C = { ink: '#16233a', skin: '#f1c7a3', skin2: '#d99f76', blue: '#0a6cff', grey: '#8d99ab', road: '#3b4556', paper: '#f4f8ff', green: '#1f7a66', amber: '#f5a524', red: '#e5484d' };

const TX = {
  pt: {
    tag: 'História ilustrada · dados fictícios', phone: 'Mediação Demo · Sinistros', days: ['Seg', 'Ter', 'Qua', 'Qui'], live: 'Casos · ao vivo', isNew: 'novo', ready: 'Pronto', type: 'Automóvel',
    sheet: { status: 'Pronto para o mediador', pending: 'Em conversa', collected: 'Dados recolhidos', clause: 'Cláusula da apólice citada', summary: 'Resumo', pdf: 'PDF', json: 'JSON', client: 'Cliente' },
    ask: 'Pergunte ao caso', end: 'Experimente ao vivo', note: 'Projeto independente para o FRANK Hackathon. Clientes, apólices e seguradora fictícios.',
    chat: [
      { role: 'client', text: 'Olá, tive um pequeno acidente esta manhã, bati na traseira de outro carro.' },
      { role: 'agent', text: 'Olá Ana, lamento o susto. Está toda a gente bem? Se alguém estiver ferido, ligue já para o 112.' },
      { role: 'client', text: 'Ninguém ficou ferido. Assinámos a declaração amigável.' },
      { role: 'agent', text: 'A cláusula [AUTO-2.2] da sua apólice diz que os danos materiais seguem a convenção IDS. O seu mediador vai ver como se aplica.' },
      { role: 'upload', text: 'Enviar fotografias' },
      { role: 'client', text: 'As fotos envio mais tarde. O carro ainda circula.' },
      { role: 'agent', text: 'Confirme, por favor, se este resumo está correto…' },
      { role: 'client', text: 'Sim, está tudo correto, pode criar o caso.' },
      { role: 'card', text: 'Caso {ref} criado · enviado ao seu mediador' },
    ],
  },
  en: {
    tag: 'Illustrated story · fictitious data', phone: 'Demo Brokers · Claims', days: ['Mon', 'Tue', 'Wed', 'Thu'], live: 'Cases · live', isNew: 'new', ready: 'Ready', type: 'Motor',
    sheet: { status: 'Ready for the advisor', pending: 'In conversation', collected: 'Collected data', clause: 'Policy clause cited', summary: 'Summary', pdf: 'PDF', json: 'JSON', client: 'Client' },
    ask: 'Ask the case', end: 'Try it live', note: 'Independent project for the FRANK Hackathon. Fictitious clients, policies and insurer.',
    chat: [
      { role: 'client', text: 'Hi, I had a small accident this morning, I hit the back of another car.' },
      { role: 'agent', text: 'Hi David, sorry about the scare. Is everyone all right? If anyone is hurt, call 112 right now.' },
      { role: 'client', text: 'Nobody was hurt. We both signed the accident statement.' },
      { role: 'agent', text: 'Clause [AUTO-2.2] of your policy says property damage is settled under the direct settlement convention. Your advisor will see how it applies.' },
      { role: 'upload', text: 'Send photos' },
      { role: 'client', text: "I'll send the photos later. The car still drives." },
      { role: 'agent', text: 'Please confirm that this summary is correct…' },
      { role: 'client', text: 'Yes, all correct, go ahead and create the case.' },
      { role: 'card', text: 'Case {ref} created · sent to your advisor' },
    ],
  },
} as const;

/* ---------- illustration pieces ---------- */

function Car({ x, y, color, brake = false, hazard = false, spin = 0, tilt = 0, dent = 0, s = 1 }: { x: number; y: number; color: string; brake?: boolean; hazard?: boolean; spin?: number; tilt?: number; dent?: number; s?: number }) {
  const wheel = (cx: number) => (
    <g transform={`translate(${cx} 86)`}>
      <circle r="20" fill="#1c2431" />
      <circle r="9" fill="#c9d2df" />
      <g transform={`rotate(${spin})`} stroke="#1c2431" strokeWidth="3"><line x1="-9" x2="9" /><line y1="-9" y2="9" /></g>
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${tilt} 110 80)`}>
      <ellipse cx="110" cy="108" rx="112" ry="7" fill="#000" opacity="0.12" />
      <path d="M44 38 Q58 2 96 2 H140 Q170 2 186 38 Z" fill={color} />
      <path d="M58 36 Q68 12 98 12 H112 V36 Z" fill="#d6ebff" />
      <path d="M120 12 H138 Q160 12 172 36 H120 Z" fill="#d6ebff" />
      <rect x="0" y="34" width={220 - dent} height="50" rx="16" fill={color} />
      <rect x="0" y="62" width={220 - dent} height="10" fill="#000" opacity="0.1" />
      <rect x={206 - dent} y="44" width="12" height="12" rx="4" fill={hazard ? C.amber : '#fff3c4'} />
      <rect x="2" y="44" width="10" height="14" rx="4" fill={brake ? '#ff3b30' : hazard ? C.amber : '#b3262d'} />
      {brake && <circle cx="6" cy="51" r="16" fill="#ff3b30" opacity="0.28" />}
      {wheel(52)}
      {wheel(168)}
    </g>
  );
}

function Person({ x, y, s = 1, shirt, hair, long = false, mood = 'neutral', phone, headset = false, flip = false }: {
  x: number; y: number; s?: number; shirt: string; hair: string; long?: boolean; mood?: 'neutral' | 'worried' | 'happy'; phone?: 'ear' | 'hand'; headset?: boolean; flip?: boolean;
}) {
  const mouth = mood === 'happy' ? 'M-9 -16 q9 10 18 0' : mood === 'worried' ? 'M-8 -12 q8 -7 16 0' : 'M-7 -14 h14';
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <rect x="-18" y="74" width="15" height="62" rx="7" fill="#27324a" />
      <rect x="3" y="74" width="15" height="62" rx="7" fill="#27324a" />
      <rect x="-22" y="130" width="20" height="9" rx="4" fill="#111827" />
      <rect x="2" y="130" width="20" height="9" rx="4" fill="#111827" />
      {long && <rect x="-28" y="-40" width="56" height="52" rx="22" fill={hair} />}
      <rect x="-30" y="0" width="60" height="88" rx="24" fill={shirt} />
      <rect x="-7" y="-10" width="14" height="16" rx="6" fill={C.skin2} />
      <circle cx="0" cy="-30" r="26" fill={C.skin} />
      <path d={long ? 'M-27 -30 a27 27 0 0 1 54 0 q-12 -16 -30 -13 q-14 0 -24 13 z' : 'M-26 -34 a26 26 0 0 1 52 0 q-10 -10 -26 -9 q-16 -1 -26 9 z'} fill={hair} />
      <circle cx="-9" cy="-31" r="2.8" fill={C.ink} />
      <circle cx="9" cy="-31" r="2.8" fill={C.ink} />
      {mood === 'worried' && <><path d="M-15 -39 l9 -3" stroke={C.ink} strokeWidth="2.4" strokeLinecap="round" /><path d="M15 -39 l-9 -3" stroke={C.ink} strokeWidth="2.4" strokeLinecap="round" /></>}
      <path d={mouth} fill="none" stroke={C.ink} strokeWidth="2.6" strokeLinecap="round" />
      {phone === 'ear' && <><path d="M26 14 q22 -6 12 -40" fill="none" stroke={shirt} strokeWidth="15" strokeLinecap="round" /><rect x="26" y="-52" width="13" height="30" rx="4" fill={C.ink} /></>}
      {phone === 'hand' && <><path d="M24 16 q26 10 34 -8" fill="none" stroke={shirt} strokeWidth="15" strokeLinecap="round" /><rect x="50" y="-26" width="22" height="38" rx="5" fill={C.ink} /><rect x="53" y="-22" width="16" height="28" rx="2" fill="#d7f8c8" /></>}
      {!phone && <path d="M26 14 q14 30 4 56" fill="none" stroke={shirt} strokeWidth="15" strokeLinecap="round" />}
      <path d="M-26 14 q-14 30 -4 56" fill="none" stroke={shirt} strokeWidth="15" strokeLinecap="round" />
      {headset && <><path d="M-28 -32 a28 28 0 0 1 56 0" fill="none" stroke={C.ink} strokeWidth="4" /><rect x="-33" y="-38" width="9" height="18" rx="4" fill={C.ink} /><path d="M-28 -22 q0 16 16 14" fill="none" stroke={C.ink} strokeWidth="3" /></>}
    </g>
  );
}

function City({ shift = 0 }: { shift?: number }) {
  const b = [[40, 210, 120], [180, 150, 90], [290, 250, 130], [450, 180, 100], [570, 280, 150], [740, 200, 110], [870, 160, 95], [985, 240, 130], [1135, 190, 120]];
  return (
    <g>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfe6ff" /><stop offset="1" stopColor="#f7fbff" /></linearGradient>
      </defs>
      <rect width="1280" height="720" fill="url(#sky)" />
      <circle cx="1090" cy="120" r="52" fill="#ffd76a" />
      <circle cx="1090" cy="120" r="78" fill="#ffd76a" opacity="0.25" />
      <g transform={`translate(${-shift} 0)`}>
        {b.map(([x, h, w], i) => (
          <g key={i}>
            <rect x={x} y={470 - h} width={w} height={h} rx="6" fill={i % 2 ? '#b9cdea' : '#a9c0e2'} />
            {Array.from({ length: Math.floor(h / 46) }).map((_, r) => (
              <g key={r}>{[0, 1, 2].slice(0, Math.floor(w / 40)).map((c) => <rect key={c} x={x + 14 + c * 34} y={470 - h + 16 + r * 42} width="18" height="22" rx="3" fill="#eaf3ff" opacity="0.9" />)}</g>
            ))}
          </g>
        ))}
      </g>
      <rect y="470" width="1280" height="34" fill="#d5deea" />
      <rect y="504" width="1280" height="150" fill={C.road} />
      {Array.from({ length: 10 }).map((_, i) => <rect key={i} x={i * 150 - (shift * 3) % 150} y="574" width="80" height="8" rx="4" fill="#e9eef5" opacity="0.8" />)}
      <rect y="654" width="1280" height="66" fill="#c8d2df" />
    </g>
  );
}

function Burst({ x, y, k }: { x: number; y: number; k: number }) {
  if (k <= 0 || k >= 1) return null;
  const r = 20 + 90 * ease(k);
  const pts = Array.from({ length: 16 }).map((_, i) => { const a = (i / 16) * Math.PI * 2; const rr = i % 2 ? r : r * 0.5; return `${x + Math.cos(a) * rr},${y + Math.sin(a) * rr}`; }).join(' ');
  return <polygon points={pts} fill="#ffb224" stroke="#ff7a00" strokeWidth="5" opacity={1 - k} />;
}

function Desk({ x, y, glow = 0 }: { x: number; y: number; glow?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-40" y="-110" width="170" height="108" rx="10" fill={C.ink} />
      <rect x="-32" y="-102" width="154" height="92" rx="5" fill="#eaf2ff" />
      <rect x="-32" y="-102" width="154" height="92" rx="5" fill={C.blue} opacity={glow * 0.35} />
      <rect x="35" y="-2" width="20" height="18" fill={C.ink} />
      <rect x="-150" y="14" width="400" height="18" rx="8" fill="#8a6a4a" />
      <rect x="-130" y="32" width="14" height="110" fill="#6f553b" />
      <rect x="216" y="32" width="14" height="110" fill="#6f553b" />
    </g>
  );
}

const Stage = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 1280 720" className="absolute inset-0 h-full w-full">{children}</svg>;

/** Scene i is visible between S[i] and S[i+1], cross-fading. */
function Sc({ t, i, children }: { t: number; i: number; children: ReactNode }) {
  const a = S[i], b = S[i + 1];
  if (t < a - 0.05 || t > b + 0.05) return null;
  const o = (i === 0 ? 1 : ease((t - a) / 0.5)) * (i === S.length - 2 ? 1 : 1 - ease((t - b + 0.4) / 0.4));
  return <div className="absolute inset-0" style={{ opacity: o }}>{children}</div>;
}

function Subtitle({ lang, t }: { lang: L; t: number }) {
  const segs = SEG[lang];
  const i = segs.findIndex(([a], k) => t >= a && t < (segs[k + 1]?.[0] ?? FILM_DUR));
  if (i < 0) return null;
  const [a, text] = segs[i];
  const end = (segs[i + 1]?.[0] ?? FILM_DUR) - 0.5;
  const parts = text.match(/[^.?!:]+[.?!:]+/g) ?? [text];
  const total = text.length;
  let acc = 0;
  let line = parts[parts.length - 1];
  const p = cl((t - a - 0.4) / (end - a - 0.4));
  for (const part of parts) {
    if (p * total < acc + part.length) { line = part; break; }
    acc += part.length;
  }
  return (
    <div className="absolute inset-x-0 bottom-[18px] flex justify-center px-40">
      <p className="rounded-xl bg-white/90 px-5 py-2 text-center text-[21px] font-medium leading-snug text-slate-900 shadow-sm">{line.trim()}</p>
    </div>
  );
}

/* ---------- the film ---------- */

export function Film({ lang, st, t }: { lang: L; st: Story; t: number }) {
  const x = TX[lang];
  const chat = x.chat.map((c) => ({ ...c, text: c.text.replace('{ref}', st.caseRef) })) as ChatItem[];
  const shirt = lang === 'pt' ? '#e0457b' : '#2f855a';
  const hair = lang === 'pt' ? '#5a3825' : '#3a2a1c';
  const long = lang === 'pt';
  const hero = (p: Omit<Parameters<typeof Person>[0], 'shirt' | 'hair' | 'long'>) => <Person {...p} shirt={shirt} hair={hair} long={long} />;
  const marta = (p: Omit<Parameters<typeof Person>[0], 'shirt' | 'hair' | 'long'>) => <Person {...p} shirt="#6d4fc4" hair="#1f1a17" long />;

  // scene 1: the crash
  const hit = 5.6;
  const greyX = t < hit ? 500 + 280 * ease(t / 4.6) : 780 + 30 * ease((t - hit) / 0.5);
  const anaX = t < hit ? -380 + 830 * Math.pow(cl(t / hit), 1.25) : 450 - 16 * ease((t - hit) / 0.5);
  const shake = t > hit && t < hit + 0.6 ? Math.sin((t - hit) * 60) * 6 * (1 - (t - hit) / 0.6) : 0;
  const blink = Math.floor(t * 2.2) % 2 === 0;

  // scene 4: the chat
  const times = [35.2, 37.6, 40.6, 44.2, 48.2, 49.6, 51.4, 53.2, 54.6];
  const visible = chat.filter((_, i) => t >= times[i]);
  const next = chat[visible.length];
  const at = times[visible.length];
  const draft = next && next.role === 'client' ? typed(next.text, t, at - 1.5, at - 0.2) : '';
  const typing = !!next && next.role === 'agent' && t >= at - 1.1;

  return (
    <div className="paper relative overflow-hidden bg-ink font-sans text-ink-text" style={{ width: 1280, height: 720 }}>
      {/* 1 — the accident */}
      <Sc t={t} i={0}>
        <Stage>
          <g transform={`translate(${shake} 0)`}>
            <City shift={t < hit ? t * 6 : hit * 6} />
            <g transform="translate(1150 300)">
              <rect x="-6" y="0" width="12" height="206" fill="#5b6678" />
              <rect x="-24" y="-96" width="48" height="104" rx="12" fill="#222b3a" />
              <circle cy="-70" r="13" fill={t > 2.2 ? '#ff3b30' : '#5a2a2a'} />
              <circle cy="-44" r="13" fill={t > 1.4 && t <= 2.2 ? C.amber : '#5a4a22'} />
              <circle cy="-18" r="13" fill={t <= 1.4 ? '#34c759' : '#1f4a2c'} />
            </g>
            <Car x={greyX} y={440} s={1.5} color={C.grey} brake={t > 2.4 && t < hit + 1.5} hazard={t > hit + 1.5 && blink} spin={greyX * 2} tilt={t > hit ? -2 * (1 - ease((t - hit) / 0.6)) : 0} />
            <Car x={anaX} y={440} s={1.5} color={C.blue} hazard={t > hit + 1.5 && blink} spin={anaX * 2} dent={t > hit ? 10 : 0} tilt={t > hit ? 2.5 * (1 - ease((t - hit) / 0.6)) : 0} />
            <Burst x={786} y={525} k={(t - hit) / 0.7} />
            {t > hit + 0.3 && [0, 1, 2].map((i) => { const k = ((t - hit - 0.3) * 0.5 + i / 3) % 1; return <circle key={i} cx={786 + i * 10 - 14} cy={500 - k * 140} r={12 + k * 26} fill="#fff" opacity={0.75 * (1 - k)} />; })}
            {t > hit + 0.9 && <g transform="translate(640 330)"><g style={{ ...pop(t, hit + 0.9), transformBox: 'fill-box', transformOrigin: 'center' }}><rect x="-22" y="-44" width="44" height="60" rx="14" fill="#fff" /><text textAnchor="middle" y="2" fontSize="44" fontWeight="700" fill={C.red}>!</text></g></g>}
          </g>
        </Stage>
        <div className="absolute left-10 top-8 flex items-center gap-3 rounded-2xl bg-white/90 px-5 py-3 shadow-sm" style={rise(t, 0.3)}>
          <span className="font-display text-[34px] font-semibold leading-none">08:4{t < hit ? '0' : '1'}</span><span className="text-[18px] text-ink-mute">Porto</span>
        </div>
      </Sc>

      {/* 2 — and now? the advisor is busy */}
      <Sc t={t} i={1}>
        <Stage>
          <rect width="640" height="720" fill="#e3f0ff" />
          <rect y="520" width="640" height="200" fill="#c8d2df" />
          <Car x={60} y={470} color={C.blue} hazard={blink} dent={10} s={0.8} />
          <Car x={226} y={470} color={C.grey} hazard={blink} s={0.8} />
          {hero({ x: 470, y: 420, s: 1.5, mood: 'worried', phone: 'ear' })}
          {[0, 1, 2].map((i) => { const k = ((t - 11) * 0.9 + i / 3) % 1; return <path key={i} d="M0 -20 a20 20 0 0 1 0 40" transform={`translate(${540 + k * 34} 348) scale(${0.6 + k})`} fill="none" stroke={C.blue} strokeWidth="5" strokeLinecap="round" opacity={1 - k} />; })}
          {t > 13 && <g transform="translate(300 170)"><g style={{ ...pop(t, 13), transformBox: 'fill-box', transformOrigin: 'center' }}><ellipse rx="120" ry="76" fill="#fff" /><circle cx="70" cy="80" r="14" fill="#fff" /><circle cx="96" cy="108" r="8" fill="#fff" /><text textAnchor="middle" y="22" fontSize="76" fontWeight="700" fill={C.ink}>?</text></g></g>}
          <rect x="640" width="640" height="720" fill="#f3efe9" />
          <rect x="640" y="560" width="640" height="160" fill="#e4dccf" />
          <rect x="690" y="90" width="170" height="130" rx="8" fill="#fff" stroke="#d9d0c1" strokeWidth="6" />
          <path d="M700 200 l40 -50 30 30 40 -60 40 80 z" fill="#cfe6ff" />
          <Desk x={900} y={470} />
          {marta({ x: 1110, y: 392, s: 1.45, mood: 'neutral', phone: 'ear', headset: true, flip: true })}
          {[0, 1, 2].map((i) => t > 15.2 + i * 1.1 && (
            <g key={i} transform={`translate(${690 + i * 14} ${432 - i * 30}) scale(1.5)`}><g style={{ ...pop(t, 15.2 + i * 1.1), transformBox: 'fill-box', transformOrigin: 'center' }}>
              <path d="M0 6 h34 l8 -8 h44 v40 h-86 z" fill={['#f5a524', '#f7b955', '#f9cc85'][i]} />
              <circle cx="78" cy="2" r="9" fill={C.red} />
            </g></g>
          ))}
        </Stage>
        {t > 18.6 && (
          <div className="absolute left-[560px] top-[300px] flex h-[120px] w-[120px] items-center justify-center rounded-full bg-white shadow-xl" style={pop(t, 18.6)}>
            <PhoneMissed className="h-14 w-14 text-logo-red" />
          </div>
        )}
      </Sc>

      {/* 3 — the usual week: data in pieces */}
      <Sc t={t} i={2}>
        <Stage>
          <rect width="1280" height="720" fill="#f3efe9" />
          <rect y="560" width="1280" height="160" fill="#e4dccf" />
          <Desk x={1010} y={470} />
          {marta({ x: 880, y: 392, s: 1.45, mood: t > 30 ? 'worried' : 'neutral', phone: 'ear', headset: true })}
        </Stage>
        {x.days.map((d, i) => {
          const a = 22.6 + i * 2.5;
          if (t < a) return null;
          const k = ease((t - a) / 0.5);
          const icons = [<MessageSquare key="m" className="h-12 w-12 text-primary" />, <span key="p" className="rounded-md border-2 border-slate-800 bg-white px-2 py-1 font-mono text-[17px] font-semibold">45-XY-12</span>, <PhoneMissed key="c" className="h-12 w-12 text-logo-red" />, <Camera key="f" className="h-12 w-12 text-slate-700" />];
          return (
            <div key={d} className="absolute flex h-[150px] w-[150px] flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
              style={{ left: 70 + i * 172, top: 150 + (i % 2) * 150, opacity: k, transform: `translateY(${(1 - k) * -60}px) rotate(${[-5, 4, -3, 6][i] * k}deg)` }}>
              <div className="flex items-center justify-center gap-2 bg-logo-red py-1.5 font-display text-[20px] font-semibold text-white"><CalendarDays className="h-5 w-5" />{d}</div>
              <div className="flex flex-1 items-center justify-center">{icons[i]}</div>
            </div>
          );
        })}
        {t > 31.5 && <div className="absolute left-[330px] top-[470px] font-display text-[92px] font-semibold text-logo-red" style={pop(t, 31.5)}>…</div>}
      </Sc>

      {/* 4 — this time: the assistant on WhatsApp */}
      <Sc t={t} i={3}>
        <Stage>
          <rect width="1280" height="720" fill="#e9f3ff" />
          <rect y="560" width="1280" height="160" fill="#d6e3f3" />
          {hero({ x: 150, y: 400, s: 1.55, mood: t > 37.6 ? 'happy' : 'worried', phone: 'hand' })}
        </Stage>
        <PhoneChat story={st} items={visible} draft={draft} typing={typing} label={x.phone} className="absolute left-[330px] top-[36px] h-[590px] w-[400px]" style={rise(t, 34.3, 0.7)} />
        <div className="absolute left-[790px] top-[60px] grid w-[430px] grid-cols-2 gap-5">
          {[
            { at: 37.6, on: t >= 37.6, body: <><ShieldCheck className="h-16 w-16 text-success" /><span className="font-display text-[34px] font-semibold">112</span></> },
            { at: 43.0, on: t >= 43.0, body: (
              <div className="relative h-[120px] w-[96px] rounded-lg bg-white p-2.5 shadow-md">
                {[0, 1, 2, 3, 4, 5].map((r) => <div key={r} className={`mb-2 h-2 rounded ${r === 2 ? 'bg-primary' : 'bg-slate-200'}`} style={{ width: `${[90, 70, 100, 80, 95, 60][r]}%` }} />)}
                <Search className="absolute h-10 w-10 text-slate-800" style={{ left: 30 + 24 * Math.sin(t * 2), top: 22 + 10 * Math.cos(t * 2) }} />
                <span className="absolute -right-9 top-7 rounded bg-primary px-2 py-1 font-mono text-[13px] font-semibold text-white" style={pop(t, 44.2)}>AUTO-2.2</span>
              </div>
            ) },
            { at: 48.2, on: t >= 48.2, body: <><Camera className="h-16 w-16 text-slate-700" /><div className="flex gap-1.5">{[0, 1].map((n) => <div key={n} className="h-9 w-12 rounded-md border-2 border-dashed border-slate-400" />)}</div></> },
            { at: 51.4, on: t >= 51.4, body: <div className="space-y-2">{[0, 1, 2, 3].map((r) => <div key={r} className="flex items-center gap-2.5"><CheckCircle2 className={`h-7 w-7 ${t >= 51.6 + r * 0.6 ? 'text-success' : 'text-slate-300'}`} /><div className="h-2.5 rounded bg-slate-200" style={{ width: [110, 80, 100, 70][r] }} /></div>)}</div> },
          ].map((c, i) => (
            <div key={i} className={`flex h-[250px] flex-col items-center justify-center gap-3 rounded-3xl border-4 bg-white shadow-lg ${c.on ? 'border-primary' : 'border-transparent opacity-40'}`}
              style={{ transform: `scale(${c.on ? 1 + 0.06 * Math.sin(Math.PI * cl((t - c.at) / 0.5)) : 0.96})` }}>
              {c.body}
            </div>
          ))}
        </div>
      </Sc>

      {/* 5 — the case travels to the advisor */}
      <Sc t={t} i={4}>
        <Stage>
          <rect width="1280" height="720" fill="#eef4fb" />
          <rect y="560" width="1280" height="160" fill="#dbe5f1" />
          {hero({ x: 190, y: 400, s: 1.5, mood: 'happy', phone: 'hand' })}
          <Desk x={900} y={470} glow={cl((t - 60) / 0.4)} />
          {marta({ x: 1110, y: 392, s: 1.45, mood: t > 60.2 ? 'happy' : 'neutral', flip: true, headset: true })}
          <path d="M290 330 Q590 60 870 380" fill="none" stroke={C.blue} strokeWidth="5" strokeDasharray="4 16" strokeLinecap="round" opacity="0.6" />
          {(() => {
            const k = inOut((t - 56.6) / 3.4);
            const bx = (1 - k) * (1 - k) * 290 + 2 * (1 - k) * k * 590 + k * k * 870;
            const by = (1 - k) * (1 - k) * 330 + 2 * (1 - k) * k * 60 + k * k * 380;
            return (
              <g transform={`translate(${bx} ${by}) rotate(${-8 + 16 * k}) scale(${1 + 0.25 * Math.sin(Math.PI * k)})`}>
                <path d="M-52 -26 h40 l10 -12 h54 v76 h-104 z" fill={C.amber} />
                <rect x="-44" y="-14" width="88" height="46" rx="4" fill="#fff" />
                {[0, 1, 2].map((r) => <rect key={r} x="-36" y={-6 + r * 13} width={[60, 72, 44][r]} height="6" rx="3" fill="#c5d3e6" />)}
                <circle cx="44" cy="-30" r="15" fill={C.green} /><path d="M37 -30 l5 5 9 -10" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })()}
        </Stage>
        {t > 60 && <div className="absolute left-[960px] top-[250px] flex h-[72px] w-[72px] items-center justify-center rounded-full bg-primary shadow-xl" style={pop(t, 60)}><Bell className="h-9 w-9 text-white" /></div>}
      </Sc>

      {/* 6 — what the advisor sees */}
      <Sc t={t} i={5}>
        <Stage>
          <rect width="1280" height="720" fill="#f3efe9" />
          <rect y="600" width="1280" height="120" fill="#e4dccf" />
          <rect x="250" y="26" width="1000" height="560" rx="22" fill={C.ink} />
          <rect x="700" y="586" width="100" height="40" fill={C.ink} />
          <rect x="600" y="622" width="300" height="16" rx="8" fill={C.ink} />
          {marta({ x: 130, y: 430, s: 1.6, mood: t > 64 ? 'happy' : 'neutral', headset: true })}
        </Stage>
        <div className="absolute left-[266px] top-[42px] h-[528px] w-[968px] overflow-hidden rounded-xl bg-[#f6f8fc] p-4">
          <div className="grid h-full grid-cols-[290px_1fr] gap-4">
            <div className="overflow-hidden rounded-2xl border bg-card text-foreground">
              <p className="flex items-center gap-2 border-b px-4 py-3 font-display text-[17px] font-semibold">{x.live}<span className="h-2 w-2 rounded-full bg-success" /></p>
              {t >= 63.4 && (
                <div className="border-b bg-primary/10 px-4 py-3 text-[14px]" style={rise(t, 63.4)}>
                  <p className="flex items-center gap-2"><span className="font-mono font-semibold">{st.caseRef}</span><span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-white">{x.isNew}</span></p>
                  <p className="mt-0.5 font-medium">{st.client} <span className="font-normal text-muted-foreground">· {x.type}</span></p>
                </div>
              )}
              {['Bruno Costa', 'Emma Clarke', 'Clara Mendes'].map((n, i) => (
                <div key={n} className="border-b px-4 py-3 text-[14px] last:border-0">
                  <p className="font-mono font-semibold text-muted-foreground">FH-0000{3 - i}</p><p className="font-medium">{n}</p>
                </div>
              ))}
            </div>
            <div className="min-w-0 space-y-3">
              {t >= 65 && <div style={{ ...rise(t, 65, 0.6), zoom: 0.86 }}><CaseSheet story={st} labels={x.sheet} footer={false} /></div>}
              {t >= 70.4 && <div style={rise(t, 70.4)}><AskMock title={x.ask} q={typed(st.caseQ.q, t, 71, 72.8)} a={t >= 74 ? st.caseQ.a : undefined} /></div>}
            </div>
          </div>
        </div>
      </Sc>

      {/* 7 — isolation and trace */}
      <Sc t={t} i={6}>
        <Stage><rect width="1280" height="720" fill="#eef4fb" /></Stage>
        <div className="absolute inset-x-0 top-[70px] flex justify-center gap-10">
          {[st.first, st.other.client.split(' ')[0], 'Clara'].map((n, i) => (
            <div key={n} className="flex h-[300px] w-[270px] flex-col items-center justify-center gap-4 rounded-[32px] border-4 border-slate-800 bg-white shadow-xl" style={rise(t, 80.3 + i * 0.4)}>
              <div className="flex items-center gap-3"><span className="flex h-14 w-14 items-center justify-center rounded-full font-display text-[26px] font-semibold text-white" style={{ background: [shirt, '#f5a524', '#6d4fc4'][i] }}>{n[0]}</span><span className="font-display text-[28px] font-semibold">{n}</span></div>
              <div className="flex items-center gap-4"><FileText className="h-14 w-14 text-slate-500" /><Database className="h-16 w-16 text-primary" /></div>
              <Lock className="h-10 w-10 text-slate-800" />
            </div>
          ))}
        </div>
        {t > 83.2 && t < 87.6 && (() => {
          const k = (t - 83.2) / 1.6;
          const px = k < 1 ? 640 - 250 * ease(k) : 390 + 120 * ease(k - 1);
          return (
            <>
              <div className="absolute top-[204px] h-7 w-7 rounded-full bg-logo-red shadow-lg" style={{ left: px }} />
              {k >= 0.95 && <div className="absolute left-[412px] top-[176px] flex h-[84px] w-[84px] items-center justify-center rounded-full border-4 border-logo-red bg-white shadow-xl" style={pop(t, 83.2 + 1.5)}><X className="h-12 w-12 text-logo-red" /></div>}
            </>
          );
        })()}
        <div className="absolute inset-x-0 top-[440px] flex items-center justify-center">
          {[MessageSquare, Search, Database, ShieldCheck, CheckCircle2].map((Icon, i) => {
            const on = t >= 86.6 + i * 0.7;
            return (
              <div key={i} className="flex items-center">
                {i > 0 && <div className={`h-1.5 w-24 ${on ? 'bg-success' : 'bg-slate-300'}`} />}
                <div className={`flex h-[84px] w-[84px] items-center justify-center rounded-full border-4 ${on ? 'border-success bg-white' : 'border-slate-300 bg-slate-100'}`} style={on ? { transform: `scale(${1 + 0.12 * Math.sin(Math.PI * cl((t - 86.6 - i * 0.7) / 0.5))})` } : undefined}>
                  <Icon className={`h-10 w-10 ${on ? 'text-success' : 'text-slate-400'}`} />
                </div>
              </div>
            );
          })}
        </div>
      </Sc>

      {/* 8 — the end */}
      <Sc t={t} i={7}>
        <Stage>
          <City shift={34} />
          <Car x={500} y={452} s={1.3} color={C.blue} spin={0} />
          {hero({ x: 390, y: 400, s: 1.5, mood: 'happy' })}
          {marta({ x: 900, y: 400, s: 1.5, mood: 'happy', flip: true })}
          {[0, 1, 2].map((i) => { const k = ((t - 91.5) * 0.7 + i / 3) % 1; return <path key={i} d="M0 -14 L4 -4 L14 0 L4 4 L0 14 L-4 4 L-14 0 L-4 -4 Z" transform={`translate(${560 + i * 70} ${450 - i * 26}) scale(${0.6 + k})`} fill="#fff" opacity={1 - k} />; })}
        </Stage>
        <div className="absolute left-1/2 top-[44px] w-[860px] -translate-x-1/2 rounded-[32px] bg-white/90 px-8 py-6 text-center shadow-lg">
          <p className="text-[24px] text-ink-mute" style={rise(t, 92.2)}>{x.end}</p>
          <p className="mt-1 font-display text-[64px] font-semibold leading-tight tracking-tight" style={rise(t, 92.6)}>frank.arducloud.com</p>
          <p className="mt-2 text-[15px] text-ink-mute" style={rise(t, 94)}>{x.note}</p>
        </div>
      </Sc>

      <div className="absolute right-8 top-6 rounded-full bg-white/80 px-3 py-1 text-[12px] text-ink-mute">{x.tag}</div>
      <Subtitle lang={lang} t={t} />
    </div>
  );
}
