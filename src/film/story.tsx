/**
 * The narrated story film (one video, PT and EN): the crash, the week it usually costs, what the
 * client sees on WhatsApp and what the advisor receives. Every frame is a pure function of time `t`
 * (seconds). Scene start times match video/narration.json, whose texts are also the subtitles.
 * Original artwork; clients, policies and the insurer are the fictitious demo data.
 */
import { Bell, Camera, Check, CheckCircle2, Database, FileText, Lock, MessageCircle, Phone, PhoneMissed, PhoneOff, Search, ShieldCheck, X } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import narration from '../../video/narration.json';
import { AskMock, CaseSheet, PhoneChat } from '../components/mock/Mocks';
import type { ChatItem, L, Story } from '../data/story';

const cl = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => 1 - Math.pow(1 - cl(x), 3);
const inOut = (x: number) => { const c = cl(x); return c * c * (3 - 2 * c); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rise = (t: number, at: number, d = 0.55, dy = 26): CSSProperties => {
  const e = ease((t - at) / d);
  return { opacity: e, transform: `translateY(${(1 - e) * dy}px)` };
};
const slide = (t: number, at: number, dx: number, d = 0.6): CSSProperties => {
  const e = ease((t - at) / d);
  return { opacity: e, transform: `translateX(${(1 - e) * dx}px)` };
};
const typed = (text: string, t: number, from: number, to: number) => text.slice(0, Math.round(text.length * cl((t - from) / (to - from))));
/** deterministic pseudo-random in [0,1) */
const rnd = (i: number, salt = 1) => { const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return v - Math.floor(v); };

export const FILM_DUR = (narration as { film: { duration: number } }).film.duration;
const SEG = (narration as unknown as { film: Record<L, [number, string][]> }).film;
const S = [0, 11, 22, 34, 56, 62, 80, 91.5, FILM_DUR];

const TX = {
  pt: {
    tag: 'História ilustrada · dados fictícios', phone: 'Mediação Demo · Sinistros', advisor: 'Marta · Mediadora', calling: 'A ligar…', busy: 'Linha ocupada', inCall: 'Em chamada',
    claims: 'Sinistros em curso', working: 'Em tratamento', incoming: 'a ligar…', missed: 'Chamada perdida',
    days: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'], stamps: ['Segunda, 08:52', 'Segunda, 15:10', 'Terça, 10:30', 'Quarta, 17:05', 'Quinta, 09:15'],
    notes: [['Mensagem enviada', 'Tive um acidente. Pode ligar-me?'], ['Chamada perdida', 'Marta · Mediadora'], ['Marta · Mediadora', 'Pode enviar a matrícula do outro carro?'], ['Marta · Mediadora', 'Ainda faltam as fotos dos danos.'], ['Marta · Mediadora', 'E a declaração amigável, tem-na consigo?']],
    file: 'Processo do sinistro', need: ['Data e local', 'Matrícula do terceiro', 'Declaração amigável', 'Fotos dos danos', 'O que diz a apólice'],
    safety: 'Segurança primeiro', policy: 'Apólice', photos: 'Fotografias dos danos', later: 'Pode enviar mais tarde', summary: 'Resumo confirmado', sum: ['Sem feridos', 'Declaração assinada', 'Danos descritos', 'O carro circula'],
    live: 'Casos · ao vivo', isNew: 'novo', type: 'Automóvel', toast: 'Novo caso', ask: 'Pergunte ao caso', server: 'O servidor escolhe a base de cada sessão',
    sheet: { status: 'Pronto para o mediador', pending: 'Em conversa', collected: 'Dados recolhidos', clause: 'Cláusula da apólice citada', summary: 'Resumo', pdf: 'PDF', json: 'JSON', client: 'Cliente' },
    end: 'Experimente ao vivo', note: 'Projeto independente para o FRANK Hackathon. Clientes, apólices e seguradora fictícios.',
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
    tag: 'Illustrated story · fictitious data', phone: 'Demo Brokers · Claims', advisor: 'Marta · Advisor', calling: 'Calling…', busy: 'Line busy', inCall: 'On a call',
    claims: 'Open claims', working: 'In progress', incoming: 'calling…', missed: 'Missed call',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], stamps: ['Monday, 08:52', 'Monday, 15:10', 'Tuesday, 10:30', 'Wednesday, 17:05', 'Thursday, 09:15'],
    notes: [['Message sent', 'I had an accident. Can you call me?'], ['Missed call', 'Marta · Advisor'], ['Marta · Advisor', "Can you send the other car's plate?"], ['Marta · Advisor', 'The photos of the damage are still missing.'], ['Marta · Advisor', 'And the accident statement, do you have it?']],
    file: 'Claim file', need: ['Date and place', "Third party's plate", 'Accident statement', 'Photos of the damage', 'What the policy says'],
    safety: 'Safety first', policy: 'Policy', photos: 'Photos of the damage', later: 'Can be sent later', summary: 'Summary confirmed', sum: ['Nobody hurt', 'Statement signed', 'Damage described', 'The car drives'],
    live: 'Cases · live', isNew: 'new', type: 'Motor', toast: 'New case', ask: 'Ask the case', server: "The server picks each session's knowledge base",
    sheet: { status: 'Ready for the advisor', pending: 'In conversation', collected: 'Collected data', clause: 'Policy clause cited', summary: 'Summary', pdf: 'PDF', json: 'JSON', client: 'Client' },
    end: 'Try it live', note: 'Independent project for the FRANK Hackathon. Fictitious clients, policies and insurer.',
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
type X = (typeof TX)[L];

/* ================= scene 1: the road ================= */

const CAR_W = 362;

function Car({ id, x, y, s = 1, base, dark, light, wheel = 0, brake = 0, hazard = false, pitch = 0, crushFront = 0, crushRear = 0, beam = 0 }: {
  id: string; x: number; y: number; s?: number; base: string; dark: string; light: string; wheel?: number; brake?: number; hazard?: boolean; pitch?: number; crushFront?: number; crushRear?: number; beam?: number;
}) {
  const body = 'M14 78 Q10 60 30 54 L92 44 Q120 14 168 10 L232 10 Q268 12 292 44 L334 52 Q352 56 352 74 L352 90 Q352 98 342 98 L22 98 Q12 98 14 86 Z';
  const W = ({ cx }: { cx: number }) => (
    <g transform={`translate(${cx} 100)`}>
      <circle r="27" fill="#11151c" />
      <circle r="27" fill="none" stroke="#2a313d" strokeWidth="3" />
      <circle r="17" fill={`url(#rim-${id})`} />
      <g transform={`rotate(${wheel})`}>{[0, 72, 144, 216, 288].map((a) => <rect key={a} x="-2.2" y="-16" width="4.4" height="14" rx="2" fill="#6d7786" transform={`rotate(${a})`} />)}</g>
      <circle r="4.5" fill="#3b4350" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <defs>
        <linearGradient id={`body-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={light} /><stop offset="0.45" stopColor={base} /><stop offset="1" stopColor={dark} /></linearGradient>
        <linearGradient id={`glass-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e8f4ff" /><stop offset="1" stopColor="#6f9fd0" /></linearGradient>
        <radialGradient id={`rim-${id}`}><stop offset="0" stopColor="#f3f6fa" /><stop offset="1" stopColor="#9aa5b4" /></radialGradient>
        <linearGradient id={`beam-${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff6c9" stopOpacity="0.75" /><stop offset="1" stopColor="#fff6c9" stopOpacity="0" /></linearGradient>
      </defs>
      <ellipse cx="182" cy="127" rx="190" ry="9" fill="#000" opacity="0.28" />
      <g transform="scale(1 -0.5) translate(0 -382)" opacity="0.1"><path d={body} fill={base} /></g>
      {beam > 0 && <path d="M348 58 L640 30 L640 120 L348 74 Z" fill={`url(#beam-${id})`} opacity={beam} />}
      <g transform={`rotate(${pitch} 182 100)`}>
        <circle cx="82" cy="100" r="33" fill="#0b0e13" />
        <circle cx="280" cy="100" r="33" fill="#0b0e13" />
        <path d={body} fill={`url(#body-${id})`} />
        <path d="M104 46 Q126 22 166 20 L190 20 L190 46 Z" fill={`url(#glass-${id})`} />
        <path d="M198 20 L230 20 Q256 22 276 46 L198 46 Z" fill={`url(#glass-${id})`} />
        <path d="M150 21 L166 20 L140 46 L124 46 Z M222 20 L234 20 L214 46 L202 46 Z" fill="#fff" opacity="0.35" />
        <circle cx="236" cy="36" r="9" fill="#1a2230" opacity="0.8" /><path d="M222 46 q14 -12 28 0 Z" fill="#1a2230" opacity="0.8" />
        <path d="M30 56 L334 54" stroke="#fff" strokeWidth="2" opacity="0.35" />
        <path d="M196 46 L196 92 M110 46 L104 92" stroke={dark} strokeWidth="1.6" opacity="0.7" />
        <rect x="204" y="58" width="16" height="4" rx="2" fill={dark} /><rect x="118" y="58" width="16" height="4" rx="2" fill={dark} />
        <path d="M276 44 l10 -6 h8 v8 z" fill={dark} />
        <rect x="16" y="88" width="334" height="10" rx="5" fill="#141922" opacity="0.85" />
        <path d="M336 56 L352 61 L351 72 L335 67 Z" fill={hazard ? '#ffb020' : '#fff7d6'} />
        <rect x="13" y="58" width="13" height="13" rx="4" fill={brake > 0.1 ? '#ff2d20' : hazard ? '#ffb020' : '#9b1c1c'} />
        {brake > 0.1 && <circle cx="19" cy="64" r={26 * brake} fill="#ff2d20" opacity="0.35" />}
        {hazard && <><circle cx="19" cy="64" r="20" fill="#ffb020" opacity="0.3" /><circle cx="344" cy="64" r="20" fill="#ffb020" opacity="0.3" /></>}
        {crushFront > 0 && <g opacity={crushFront}><path d="M352 56 L330 50 L322 62 L338 74 L326 86 L352 96 Z" fill="#0b0e13" /><path d="M300 46 L322 34 L330 50" fill="none" stroke={dark} strokeWidth="5" strokeLinejoin="round" /><path d="M322 62 l-16 8 M338 74 l-14 2" stroke="#fff" strokeWidth="1.5" opacity="0.6" /></g>}
        {crushRear > 0 && <g opacity={crushRear}><path d="M12 56 L34 52 L42 66 L26 76 L38 88 L12 96 Z" fill="#0b0e13" /><path d="M42 66 l14 6 M26 76 l16 0" stroke="#fff" strokeWidth="1.5" opacity="0.6" /></g>}
        <W cx={82} /><W cx={280} />
      </g>
    </g>
  );
}

function World({ cam, lit = 1 }: { cam: number; lit?: number }) {
  const band = (f: number, w: number) => -((cam * f) % w);
  const far = Array.from({ length: 16 }).map((_, i) => ({ x: i * 170, w: 110 + rnd(i) * 70, h: 150 + rnd(i, 2) * 210 }));
  const mid = Array.from({ length: 12 }).map((_, i) => ({ x: i * 250, w: 190 + rnd(i, 3) * 50, h: 210 + rnd(i, 4) * 150, c: ['#d9c7b4', '#c9d3e0', '#e3d5c2', '#bfcbd9'][i % 4] }));
  return (
    <g>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fb9ee" /><stop offset="0.6" stopColor="#d7e8fb" /><stop offset="1" stopColor="#ffe9cf" /></linearGradient>
        <radialGradient id="sun"><stop offset="0" stopColor="#fff6d8" /><stop offset="0.35" stopColor="#ffe29a" stopOpacity="0.9" /><stop offset="1" stopColor="#ffe29a" stopOpacity="0" /></radialGradient>
        <linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a5261" /><stop offset="1" stopColor="#2b313c" /></linearGradient>
        <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#ffe9cf" stopOpacity="0.55" /></linearGradient>
        <filter id="blur6"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <rect x="-200" y="-200" width="1700" height="900" fill="url(#sky)" />
      <circle cx="1010" cy="250" r="260" fill="url(#sun)" opacity={lit} />
      <g transform={`translate(${band(0.06, 170)} 0)`} fill="#a9bfdf" opacity="0.75">
        {far.map((b, i) => <rect key={i} x={b.x - 170} y={470 - b.h} width={b.w} height={b.h} />)}
      </g>
      <rect x="-200" y="200" width="1700" height="280" fill="url(#haze)" />
      <g transform={`translate(${band(0.28, 3000)} 0)`}>
        {[0, 1].map((rep) => mid.map((b, i) => (
          <g key={`${rep}-${i}`} transform={`translate(${b.x + rep * 3000 - 120} 0)`}>
            <rect x="0" y={486 - b.h} width={b.w} height={b.h} fill={b.c} />
            <rect x="0" y={486 - b.h} width={b.w} height="10" fill="#000" opacity="0.12" />
            <rect x={b.w - 22} y={486 - b.h} width="22" height={b.h} fill="#000" opacity="0.08" />
            {Array.from({ length: Math.floor((b.h - 70) / 48) }).map((_, r) => Array.from({ length: Math.floor((b.w - 30) / 44) }).map((__, c) => (
              <rect key={`${r}-${c}`} x={20 + c * 44} y={486 - b.h + 26 + r * 48} width="26" height="30" rx="2" fill={rnd(i * 31 + r * 7 + c, 6) > 0.72 ? '#ffe6a8' : '#eef5ff'} opacity="0.92" />
            )))}
            <rect x="14" y="430" width={b.w - 28} height="56" fill="#2c3644" opacity="0.85" />
            <rect x="14" y="420" width={b.w - 28} height="14" fill={['#c2410c', '#0f766e', '#1d4ed8', '#9f1239'][i % 4]} />
          </g>
        )))}
      </g>
      <rect x="-200" y="486" width="1700" height="22" fill="#cfd6df" />
      <rect x="-200" y="506" width="1700" height="6" fill="#9aa3af" />
      <g transform={`translate(${band(0.62, 520)} 0)`}>
        {Array.from({ length: 5 }).map((_, i) => (
          <g key={i} transform={`translate(${i * 520 - 200} 0)`}>
            <rect x="120" y="398" width="9" height="96" fill="#6b4f3a" />
            <circle cx="124" cy="372" r="46" fill="#5f9e6e" /><circle cx="96" cy="392" r="30" fill="#6fae7c" /><circle cx="152" cy="390" r="32" fill="#548f63" />
            <rect x="372" y="300" width="7" height="196" fill="#5a6474" /><path d="M375 300 q0 -18 34 -18" fill="none" stroke="#5a6474" strokeWidth="7" /><rect x="404" y="276" width="26" height="9" rx="4" fill="#3b4350" />
          </g>
        ))}
      </g>
      <rect x="-200" y="512" width="1700" height="170" fill="url(#road)" />
      <g transform={`translate(${band(1, 180)} 0)`}>{Array.from({ length: 11 }).map((_, i) => <rect key={i} x={i * 180 - 200} y="664" width="96" height="7" rx="3" fill="#f1f4f8" opacity="0.85" />)}</g>
      <rect x="-200" y="682" width="1700" height="60" fill="#262b35" />
    </g>
  );
}

const HIT = 5.0;

function Crash({ t }: { t: number }) {
  const speed = (u: number) => (u < 3.3 ? 560 : 560 * (1 - inOut((u - 3.3) / 1.7)));
  let cam = 0;
  const steps = 60; const end = Math.min(t, HIT);
  for (let i = 0; i < steps; i++) cam += speed((end * (i + 0.5)) / steps) * (end / steps);
  const v = t < HIT ? speed(t) : 0;
  const after = t - HIT;
  const len = CAR_W * 1.12;
  const anaX = t < HIT ? 150 + 40 * inOut(t / HIT) : 190 - 18 * ease(after / 0.5);
  const gap = t < 3.1 ? 470 : lerp(470, 0, inOut((t - 3.1) / (HIT - 3.1)));
  const greyX = t < HIT ? anaX + len + gap : 190 + len + 34 * ease(after / 0.6);
  const shake = after > 0 && after < 0.7 ? Math.sin(after * 70) * 9 * (1 - after / 0.7) : 0;
  const zoom = 1 + 0.2 * inOut((after - 0.3) / 5);
  const blink = Math.floor(t * 2.4) % 2 === 0;
  const ix = 190 + len - 6; const iy = 516;
  return (
    <>
      <svg viewBox="0 0 1280 720" className="absolute inset-0 h-full w-full">
        <g transform={`translate(${shake} ${shake * 0.4}) translate(${ix} ${iy}) scale(${zoom}) translate(${-ix} ${-iy})`}>
          <World cam={cam} />
          {v > 200 && Array.from({ length: 9 }).map((_, i) => <rect key={i} x={((i * 260 - cam * 1.6) % 1500 + 1500) % 1500 - 100} y={520 + rnd(i, 9) * 150} width={120 + rnd(i, 8) * 160} height="2.5" rx="1" fill="#fff" opacity={0.25 * (v / 560)} />)}
          <Car id="g" x={greyX} y={470} s={1.12} base="#8f9bab" dark="#59636f" light="#cdd5df" wheel={cam * 1.9} brake={t > 2.6 && after < 2 ? 1 : 0} hazard={after > 2 && blink} crushRear={cl(after / 0.2)} pitch={t > 2.6 && t < HIT ? 1.2 : after > 0 ? -1.6 * (1 - ease(after / 0.7)) : 0} />
          <Car id="a" x={anaX} y={470} s={1.12} base="#1166f0" dark="#0a3d99" light="#6aa5ff" wheel={cam * 1.9} brake={t > 3.5 && after < 2 ? 1 : 0} hazard={after > 2 && blink} crushFront={cl(after / 0.2)} pitch={t > 3.5 && t < HIT ? 2.4 * inOut((t - 3.5) / 0.6) : after > 0 ? 2.4 * (1 - ease(after / 0.8)) : 0} beam={0.22} />
          {t > 3.6 && t < HIT && [0, 1, 2, 3].map((i) => { const k = ((t - 3.6) * 1.6 + i / 4) % 1; return <circle key={i} cx={anaX + 80 - k * 90} cy={596 - k * 22} r={8 + k * 26} fill="#fff" opacity={0.4 * (1 - k)} />; })}
          {after > 0 && after < 1.6 && Array.from({ length: 22 }).map((_, i) => {
            const a = -Math.PI * (0.15 + rnd(i) * 0.7); const sp = 180 + rnd(i, 2) * 420;
            const px = ix + Math.cos(a) * sp * after * (rnd(i, 3) > 0.5 ? 1 : -0.6); const py = iy - 30 + Math.sin(a) * sp * after + 520 * after * after;
            return <path key={i} d="M0 -7 L6 5 L-6 4 Z" transform={`translate(${px} ${Math.min(py, 612)}) rotate(${after * 600 * (rnd(i, 4) - 0.5)}) scale(${0.6 + rnd(i, 5)})`} fill={i % 3 ? '#e8f4ff' : '#ffcf5a'} opacity={1 - after / 1.6} />;
          })}
          {after > 0 && after < 0.9 && <circle cx={ix} cy={iy - 20} r={30 + 320 * ease(after / 0.9)} fill="none" stroke="#fff" strokeWidth={10 * (1 - after / 0.9)} opacity={0.8 * (1 - after / 0.9)} />}
          {after > 0.25 && [0, 1, 2, 3, 4].map((i) => { const k = ((after - 0.25) * 0.42 + i / 5) % 1; return <circle key={i} cx={ix + (rnd(i) - 0.5) * 40 + k * 30} cy={iy - 40 - k * 210} r={16 + k * 46} fill="#f3f5f8" opacity={0.5 * (1 - k)} filter="url(#blur6)" />; })}
        </g>
        {after > 0 && after < 0.5 && <rect width="1280" height="720" fill="#fff" opacity={0.85 * (1 - after / 0.5)} />}
        <rect width="1280" height="720" fill="#0b1220" opacity={0.25 * inOut((t - 8.6) / 2)} />
      </svg>
      <div className="absolute left-10 top-8 flex items-baseline gap-3 rounded-2xl border border-white/50 bg-white/70 px-5 py-2.5 shadow-lg backdrop-blur" style={rise(t, 0.4)}>
        <span className="font-display text-[36px] font-semibold leading-none tabular-nums">08:4{t < HIT ? '0' : '1'}</span><span className="text-[17px] text-slate-600">Porto</span>
      </div>
    </>
  );
}

/* ================= devices ================= */

function PhoneFrame({ children, style, className = '' }: { children: ReactNode; style?: CSSProperties; className?: string }) {
  return (
    <div className={`absolute ${className}`} style={{ width: 318, height: 648, ...style }}>
      <div className="absolute inset-0 rounded-[52px] bg-gradient-to-br from-[#3a4150] via-[#141821] to-[#0a0c11] shadow-[0_40px_80px_-20px_rgba(10,20,45,0.55)]" />
      <div className="absolute inset-[9px] overflow-hidden rounded-[44px] bg-black">{children}</div>
      <div className="absolute left-1/2 top-[18px] h-[22px] w-[86px] -translate-x-1/2 rounded-full bg-black" />
      <div className="pointer-events-none absolute inset-[9px] rounded-[44px]" style={{ background: 'linear-gradient(118deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 32%)' }} />
    </div>
  );
}

function Laptop({ children, style, w = 760 }: { children: ReactNode; style?: CSSProperties; w?: number }) {
  return (
    <div className="absolute" style={{ width: w, ...style }}>
      <div className="rounded-t-[20px] bg-gradient-to-b from-[#252a34] to-[#0d1016] p-[11px] pb-[13px] shadow-[0_40px_90px_-30px_rgba(10,20,45,0.6)]">
        <div className="relative overflow-hidden rounded-[9px] bg-[#f6f8fc]" style={{ height: w * 0.585 }}>{children}</div>
      </div>
      <div className="relative -mx-[5%] h-[15px] rounded-b-[16px] bg-gradient-to-b from-[#d9dee6] to-[#9aa3b0]"><div className="absolute left-1/2 top-0 h-[6px] w-[110px] -translate-x-1/2 rounded-b-[8px] bg-[#8b94a1]" /></div>
      <div className="mx-auto h-[14px] w-[86%] rounded-[50%] bg-black/25 blur-md" />
    </div>
  );
}

const tilt = (ry: number, rx = 3, sc = 1) => `perspective(1700px) rotateY(${ry}deg) rotateX(${rx}deg) scale(${sc})`;
/** fade + rise combined with a 3D tilt */
const enter = (t: number, at: number, ry: number, sc = 1): CSSProperties => {
  const e = ease((t - at) / 0.7);
  return { opacity: e, transform: `translateY(${(1 - e) * 60}px) ${tilt(ry, 3, sc)}` };
};

function Backdrop({ tone }: { tone: 'grey' | 'blue' | 'night' }) {
  const bg = tone === 'grey'
    ? 'radial-gradient(900px 600px at 15% 10%, #ffffff 0%, transparent 60%), radial-gradient(700px 500px at 90% 90%, #e7dccb 0%, transparent 60%), linear-gradient(180deg, #f1ece4, #e6dfd3)'
    : tone === 'night'
      ? 'radial-gradient(900px 600px at 20% 0%, #1c3b7a 0%, transparent 60%), radial-gradient(700px 500px at 100% 100%, #0e5c52 0%, transparent 60%), linear-gradient(180deg, #0c1528, #0a1020)'
      : 'radial-gradient(900px 600px at 12% 8%, #ffffff 0%, transparent 60%), radial-gradient(800px 560px at 92% 88%, #cfe3ff 0%, transparent 62%), radial-gradient(600px 420px at 70% 10%, #dcfbef 0%, transparent 60%), linear-gradient(180deg, #f4f8ff, #e8f0fc)';
  return <div className="absolute inset-0" style={{ background: bg }} />;
}

/** Scene i is visible between S[i] and S[i+1], cross-fading. */
function Sc({ t, i, children }: { t: number; i: number; children: ReactNode }) {
  const a = S[i], b = S[i + 1];
  if (t < a - 0.05 || t > b + 0.05) return null;
  const o = (i === 0 ? 1 : ease((t - a) / 0.45)) * (i === S.length - 2 ? 1 : 1 - ease((t - b + 0.35) / 0.35));
  return <div className="absolute inset-0 overflow-hidden" style={{ opacity: o }}>{children}</div>;
}

function Subtitle({ lang, t }: { lang: L; t: number }) {
  const segs = SEG[lang];
  const i = segs.findIndex(([a], k) => t >= a && t < (segs[k + 1]?.[0] ?? FILM_DUR));
  if (i < 0) return null;
  const [a, text] = segs[i];
  const end = (segs[i + 1]?.[0] ?? FILM_DUR) - 0.5;
  const parts = text.match(/[^.?!:]+[.?!:]+/g) ?? [text];
  let acc = 0;
  let line = parts[parts.length - 1];
  const p = cl((t - a - 0.4) / (end - a - 0.4));
  for (const part of parts) {
    if (p * text.length < acc + part.length) { line = part; break; }
    acc += part.length;
  }
  return (
    <div className="absolute inset-x-0 bottom-[16px] flex justify-center px-44">
      <p className="rounded-xl bg-[#0b1220]/80 px-5 py-2 text-center text-[20px] font-medium leading-snug text-white">{line.trim()}</p>
    </div>
  );
}

function Cursor({ x, y, press = false }: { x: number; y: number; press?: boolean }) {
  return (
    <svg className="absolute" style={{ left: x, top: y, width: 30, height: 30, transform: `scale(${press ? 0.86 : 1})` }} viewBox="0 0 24 24">
      <path d="M4 2 L4 19 L8.6 15 L11.6 22 L14.6 20.7 L11.6 13.9 L18 13.9 Z" fill="#111827" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

const SCREEN = 'h-full w-full !rounded-none !border-0 !shadow-none';

/* ================= the film ================= */

export function Film({ lang, st, t }: { lang: L; st: Story; t: number }) {
  const x: X = TX[lang];
  const chat = x.chat.map((c) => ({ ...c, text: c.text.replace('{ref}', st.caseRef) })) as ChatItem[];
  const initial = st.first[0];
  const blink = Math.floor(t * 2.4) % 2 === 0;

  // scene 4 chat schedule
  const times = [35.2, 37.6, 40.6, 44.2, 48.2, 49.6, 51.4, 53.2, 54.6];
  const visible = chat.filter((_, i) => t >= times[i]);
  const next = chat[visible.length];
  const at = times[visible.length];
  const draft = next && next.role === 'client' ? typed(next.text, t, at - 1.5, at - 0.2) : '';
  const typing = !!next && next.role === 'agent' && t >= at - 1.1;

  // scene 3 notifications
  const noteAt = [22.5, 24.8, 27.0, 29.2, 31.4];
  const day = Math.max(noteAt.filter((a) => t >= a).length - 1, 0);
  const dayIdx = [0, 0, 1, 2, 3][day];
  const got = [22.5, 27.6, 99, 99, 99];
  const [stampDay, stampTime] = x.stamps[day].split(', ');

  const page = slide(t, 42.6, 90, 0.8);

  return (
    <div className="paper relative overflow-hidden bg-[#0b1220] font-sans text-ink-text" style={{ width: 1280, height: 720 }}>
      {/* 1 — the crash */}
      <Sc t={t} i={0}><Crash t={t} /></Sc>

      {/* 2 — and now? the advisor is busy */}
      <Sc t={t} i={1}>
        <div className="absolute inset-y-0 left-0 w-[640px] overflow-hidden">
          <svg viewBox="0 0 1280 720" className="absolute left-[-320px] top-0 h-full w-[1280px]" style={{ filter: 'blur(7px) brightness(0.62) saturate(0.9)' }}>
            <World cam={2100} />
            <Car id="g2" x={640} y={470} s={1.12} base="#8f9bab" dark="#59636f" light="#cdd5df" hazard={blink} crushRear={1} />
            <Car id="a2" x={236} y={470} s={1.12} base="#1166f0" dark="#0a3d99" light="#6aa5ff" hazard={blink} crushFront={1} />
          </svg>
        </div>
        <div className="absolute inset-y-0 right-0 w-[640px]"><Backdrop tone="grey" /></div>
        <div className="absolute inset-y-0 left-[638px] w-[4px] bg-white/70" />
        <PhoneFrame className="left-[160px] top-[30px]" style={enter(t, 11.2, 14)}>
          <div className="flex h-full flex-col items-center px-6 pt-20 text-white" style={{ background: 'linear-gradient(170deg, #0f3d39 0%, #0b1f2a 70%)' }}>
            <p className="text-[15px] opacity-80">{t >= 18.6 ? x.busy : x.calling}</p>
            <p className="mt-1 text-center font-display text-[25px] font-semibold leading-tight">{x.advisor}</p>
            <div className="relative mt-12 flex h-[150px] w-[150px] items-center justify-center">
              {t < 18.6 && [0, 1, 2].map((i) => { const k = ((t - 11) * 0.7 + i / 3) % 1; return <span key={i} className="absolute rounded-full border-2 border-emerald-300" style={{ inset: -k * 46, opacity: 0.7 * (1 - k) }} />; })}
              <span className="flex h-[150px] w-[150px] items-center justify-center rounded-full bg-gradient-to-br from-[#8b6cf0] to-[#5b3fc4] font-display text-[64px] font-semibold">M</span>
            </div>
            {t >= 18.6 && <p className="mt-8 flex items-center gap-2 rounded-full bg-red-500/90 px-4 py-2 text-[15px] font-semibold" style={{ transform: `translateX(${Math.sin((t - 18.6) * 40) * 6 * (1 - cl((t - 18.6) / 0.5))}px)` }}><PhoneMissed className="h-4 w-4" />{x.busy}</p>}
            <span className="mb-12 mt-auto flex h-[66px] w-[66px] items-center justify-center rounded-full bg-red-500 shadow-lg"><PhoneOff className="h-7 w-7" /></span>
          </div>
        </PhoneFrame>
        <Laptop w={540} style={{ left: 690, top: 130, ...enter(t, 11.6, -10) }}>
          <div className="flex h-full flex-col p-4 text-foreground">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-[17px] font-semibold">{x.claims}</p>
              <span className="flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-[12px] font-semibold text-white"><Phone className="h-3.5 w-3.5" />{x.inCall} · 12:{String(41 + Math.floor(t - 11)).padStart(2, '0')}</span>
            </div>
            {['FH-00003 · Bruno Costa', 'FH-00002 · Emma Clarke', 'FH-00001 · Clara Mendes'].map((n, i) => (
              <div key={n} className="mb-2 rounded-xl border bg-white px-3.5 py-2.5 shadow-sm" style={rise(t, 12.4 + i * 0.5)}>
                <p className="flex items-center text-[13.5px] font-semibold">{n}<span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">{x.working}</span></p>
                <div className="mt-2 h-1.5 rounded bg-slate-100"><div className="h-full rounded bg-amber-400" style={{ width: `${[45, 30, 70][i]}%` }} /></div>
              </div>
            ))}
          </div>
          {t >= 14.2 && (
            <div className={`absolute right-3 top-12 flex items-center gap-3 rounded-2xl px-4 py-3 text-white shadow-2xl ${t >= 18.6 ? 'bg-red-600' : 'bg-slate-900'}`} style={slide(t, 14.2, 80)}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 font-display text-[18px] font-semibold">{initial}</span>
              <span className="leading-tight"><span className="block text-[14px] font-semibold">{st.client}</span><span className="text-[12px] opacity-85">{t >= 18.6 ? x.missed : x.incoming}</span></span>
              {t >= 18.6 ? <PhoneMissed className="h-5 w-5" /> : <Phone className="h-5 w-5" style={{ transform: `rotate(${Math.sin(t * 30) * 14}deg)` }} />}
            </div>
          )}
        </Laptop>
      </Sc>

      {/* 3 — the usual week: data in pieces */}
      <Sc t={t} i={2}>
        <Backdrop tone="grey" />
        <PhoneFrame className="left-[200px] top-[30px]" style={enter(t, 22.1, 12)}>
          <div className="flex h-full flex-col px-4 pt-14 text-white" style={{ background: 'linear-gradient(160deg, #1b2b55 0%, #3b2a6b 55%, #7a3b6b 100%)' }}>
            <p className="text-center text-[15px] opacity-85">{stampDay}</p>
            <p className="text-center font-display text-[62px] font-semibold leading-none tabular-nums">{stampTime}</p>
            <div className="mt-6 flex flex-col-reverse gap-2.5">
              {x.notes.map(([title, body], i) => t >= noteAt[i] && (
                <div key={i} className="flex gap-3 rounded-2xl bg-white/90 px-3 py-2.5 text-slate-900 shadow-lg" style={rise(t, noteAt[i], 0.45, -30)}>
                  <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white ${i === 1 ? 'bg-red-500' : 'bg-emerald-600'}`}>{i === 1 ? <PhoneMissed className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}</span>
                  <span className="min-w-0 leading-tight"><span className="block text-[13px] font-semibold">{title}</span><span className="text-[12.5px] text-slate-600">{body}</span></span>
                </div>
              ))}
            </div>
          </div>
        </PhoneFrame>
        <div className="absolute left-[650px] top-[70px] w-[500px]">
          <div className="mb-5 flex gap-2.5" style={rise(t, 22.4)}>
            {x.days.map((d, i) => (
              <div key={d} className={`flex h-[78px] flex-1 flex-col items-center justify-center rounded-2xl border-2 font-display text-[22px] font-semibold ${i === dayIdx ? 'border-red-500 bg-red-500 text-white shadow-lg' : i < dayIdx ? 'border-transparent bg-white/70 text-slate-400 line-through' : 'border-transparent bg-white/70 text-slate-500'}`}>{d}</div>
            ))}
          </div>
          <div className="rounded-3xl border bg-white p-6 text-foreground shadow-xl" style={rise(t, 22.8)}>
            <p className="mb-4 flex items-center gap-2 font-display text-[22px] font-semibold"><FileText className="h-6 w-6 text-slate-500" />{x.file}</p>
            {x.need.map((n, i) => {
              const ok = t >= got[i];
              return (
                <div key={n} className="flex items-center gap-3 border-b border-dashed py-3 text-[18px] last:border-0">
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full border-2 ${ok ? 'border-success bg-success text-white' : 'border-slate-300'}`}>{ok && <Check className="h-4 w-4" />}</span>
                  <span className={ok ? '' : 'text-slate-400'}>{n}</span>
                  {!ok && t > 30 && <span className="ml-auto rounded-full bg-red-100 px-2.5 py-0.5 text-[13px] font-semibold text-red-600" style={rise(t, 30 + i * 0.25)}>?</span>}
                </div>
              );
            })}
          </div>
        </div>
      </Sc>

      {/* 4 — this time: the assistant on WhatsApp */}
      <Sc t={t} i={3}>
        <Backdrop tone="blue" />
        <PhoneFrame className="left-[120px] top-[28px]" style={enter(t, 34.2, 8 - 6 * inOut((t - 34) / 4), 1.02)}>
          <PhoneChat story={st} items={visible} draft={draft} typing={typing} label={x.phone} className={SCREEN} />
        </PhoneFrame>
        {t >= 37.6 && (
          <div className={`absolute left-[520px] top-[56px] flex w-[300px] items-center gap-4 rounded-3xl border-2 bg-white p-5 shadow-xl ${t < 43 ? 'border-success' : 'border-transparent'}`} style={slide(t, 37.6, -50)}>
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-success/15"><ShieldCheck className="h-9 w-9 text-success" /></span>
            <span><span className="block font-display text-[34px] font-semibold leading-none">112</span><span className="text-[15px] text-muted-foreground">{x.safety}</span></span>
          </div>
        )}
        {t >= 48.2 && (
          <div className={`absolute left-[520px] top-[214px] w-[300px] rounded-3xl border-2 bg-white p-5 shadow-xl ${t < 51.4 ? 'border-primary' : 'border-transparent'}`} style={slide(t, 48.2, -50)}>
            <p className="mb-3 flex items-center gap-2 text-[16px] font-semibold"><Camera className="h-6 w-6 text-slate-600" />{x.photos}</p>
            <div className="flex gap-2">{[0, 1, 2].map((n) => <div key={n} className="h-14 flex-1 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50" />)}</div>
            <p className="mt-2 text-[13px] text-muted-foreground">{x.later}</p>
          </div>
        )}
        {t >= 51.4 && (
          <div className="absolute left-[520px] top-[420px] w-[300px] rounded-3xl border-2 border-primary bg-white p-5 shadow-xl" style={slide(t, 51.4, -50)}>
            <p className="mb-2 text-[16px] font-semibold">{x.summary}</p>
            {x.sum.map((s, i) => (
              <p key={s} className="flex items-center gap-2.5 py-1 text-[15px]"><CheckCircle2 className={`h-5 w-5 ${t >= 51.8 + i * 0.5 ? 'text-success' : 'text-slate-300'}`} />{s}</p>
            ))}
          </div>
        )}
        {t >= 42.6 && (
          <div className="absolute left-[866px] top-[44px] h-[520px] w-[360px] rounded-[10px] bg-white p-7 text-foreground shadow-[0_30px_60px_-20px_rgba(10,20,45,0.45)]" style={{ opacity: page.opacity, transform: `${page.transform} rotate(${2 - 2 * ease((t - 42.6) / 0.8)}deg)` }}>
            <p className="text-[11px] font-semibold text-muted-foreground">{st.insurer}</p>
            <p className="mt-1 font-display text-[21px] font-semibold leading-tight">{x.policy} {st.policy}</p>
            <div className="my-4 h-px bg-slate-200" />
            {[92, 78, 96, 60].map((w, i) => <div key={i} className="mb-2.5 h-2 rounded bg-slate-200" style={{ width: `${w}%` }} />)}
            <div className="relative my-4 rounded-md px-2 py-2">
              <div className="absolute inset-y-0 left-0 rounded-md bg-[#fff1a8]" style={{ width: `${100 * inOut((t - 43.6) / 1.2)}%` }} />
              <p className="relative text-[13.5px] leading-snug"><span className="mr-1.5 rounded bg-primary px-1.5 py-px font-mono text-[11.5px] font-semibold text-white">{st.clause.ref}</span>{st.clause.text}</p>
            </div>
            {[88, 70, 94, 82, 55, 90, 66].map((w, i) => <div key={i} className="mb-2.5 h-2 rounded bg-slate-200" style={{ width: `${w}%` }} />)}
            <Search className="absolute h-12 w-12 text-slate-800 drop-shadow" style={{ left: lerp(250, 40, inOut((t - 43.2) / 1.4)), top: lerp(60, 196, inOut((t - 43.2) / 1.4)), opacity: 1 - cl((t - 46) / 0.6) }} />
          </div>
        )}
      </Sc>

      {/* 5 — the case travels to the advisor */}
      <Sc t={t} i={4}>
        <Backdrop tone="blue" />
        <PhoneFrame className="left-[90px] top-[40px]" style={{ transform: tilt(16, 3, 0.9) }}>
          <PhoneChat story={st} items={chat} label={x.phone} className={SCREEN} />
        </PhoneFrame>
        <Laptop w={560} style={{ left: 640, top: 150, transform: tilt(-12, 3) }}>
          <div className="h-full p-4 text-foreground">
            <p className="mb-3 flex items-center gap-2 font-display text-[17px] font-semibold">{x.live}<span className="h-2 w-2 rounded-full bg-success" /></p>
            {t >= 60 && <div className="mb-2 flex items-center gap-2 rounded-xl border-2 border-primary bg-primary/10 px-3.5 py-3 text-[14px]" style={rise(t, 60)}><span className="font-mono font-semibold">{st.caseRef}</span><span className="font-medium">{st.client}</span><span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-white">{x.isNew}</span></div>}
            {['FH-00003 · Bruno Costa', 'FH-00002 · Emma Clarke'].map((n) => <div key={n} className="mb-2 rounded-xl border bg-white px-3.5 py-3 text-[14px] font-medium text-slate-500">{n}</div>)}
          </div>
        </Laptop>
        <svg viewBox="0 0 1280 720" className="absolute inset-0 h-full w-full">
          {(() => {
            const k = inOut((t - 56.5) / 3.3);
            const P = (u: number) => [(1 - u) * (1 - u) * 400 + 2 * (1 - u) * u * 620 + u * u * 860, (1 - u) * (1 - u) * 330 + 2 * (1 - u) * u * 20 + u * u * 300];
            const [bx, by] = P(k);
            return (
              <>
                <path d="M400 330 Q620 20 860 300" fill="none" stroke="#0a6cff" strokeWidth="3" strokeDasharray="2 14" strokeLinecap="round" opacity="0.45" />
                {Array.from({ length: 12 }).map((_, i) => { const u = k - i * 0.022; if (u <= 0) return null; const [px, py] = P(u); return <circle key={i} cx={px} cy={py} r={9 - i * 0.6} fill="#0a6cff" opacity={0.35 * (1 - i / 12) * (1 - cl((k - 0.96) / 0.04))} />; })}
                {k < 1 && (
                  <g transform={`translate(${bx} ${by}) rotate(${-10 + 20 * k}) scale(${1 + 0.3 * Math.sin(Math.PI * k)})`}>
                    <rect x="-58" y="-40" width="116" height="80" rx="12" fill="#fff" stroke="#0a6cff" strokeWidth="3" />
                    <rect x="-46" y="-28" width="52" height="9" rx="4" fill="#0a6cff" />
                    {[0, 1, 2].map((r) => <rect key={r} x="-46" y={-10 + r * 13} width={[86, 70, 54][r]} height="6" rx="3" fill="#c5d3e6" />)}
                    <circle cx="46" cy="-34" r="15" fill="#1f7a66" /><path d="M39 -34 l5 5 9 -10" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )}
              </>
            );
          })()}
        </svg>
        {t >= 60 && <div className="absolute left-[1040px] top-[104px] flex items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-white shadow-2xl" style={slide(t, 60, 60)}><Bell className="h-6 w-6 text-amber-300" style={{ transform: `rotate(${Math.sin((t - 60) * 26) * 16 * (1 - cl((t - 60) / 1.2))}deg)` }} /><span className="text-[15px] font-semibold">{x.toast} · {st.caseRef}</span></div>}
      </Sc>

      {/* 6 — what the advisor sees */}
      <Sc t={t} i={5}>
        <Backdrop tone="grey" />
        <Laptop w={1000} style={{ left: 140, top: 14, transform: `scale(${lerp(0.9, 1, ease((t - 62) / 1.4))})`, transformOrigin: '50% 40%' }}>
          <div className="grid h-full grid-cols-[250px_1fr] gap-3 p-3 text-foreground">
            <div className="overflow-hidden rounded-2xl border bg-white">
              <p className="flex items-center gap-2 border-b px-4 py-3 font-display text-[16px] font-semibold">{x.live}<span className="h-2 w-2 rounded-full bg-success" /></p>
              <div className={`border-b px-4 py-3 text-[13.5px] ${t >= 64.6 ? 'bg-primary/15' : 'bg-primary/5'}`}>
                <p className="flex items-center gap-2"><span className="font-mono font-semibold">{st.caseRef}</span><span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-white">{x.isNew}</span></p>
                <p className="mt-0.5 font-medium">{st.client} <span className="font-normal text-muted-foreground">· {x.type}</span></p>
              </div>
              {['Bruno Costa', 'Emma Clarke', 'Clara Mendes'].map((n, i) => (
                <div key={n} className="border-b px-4 py-3 text-[13.5px] last:border-0"><p className="font-mono font-semibold text-muted-foreground">FH-0000{3 - i}</p><p className="font-medium">{n}</p></div>
              ))}
            </div>
            <div className="min-w-0 space-y-3 overflow-hidden">
              {t >= 64.8 && <div style={{ ...rise(t, 64.8, 0.6), zoom: 0.84 }}><CaseSheet story={st} labels={x.sheet} footer={false} /></div>}
              {t >= 70.2 && <div style={rise(t, 70.2)}><AskMock title={x.ask} q={typed(st.caseQ.q, t, 71, 72.8)} a={t >= 74 ? st.caseQ.a : undefined} /></div>}
            </div>
          </div>
        </Laptop>
        {(() => {
          const a = inOut((t - 63) / 1.4); const b = inOut((t - 69) / 1.6);
          return <Cursor x={lerp(lerp(900, 290, a), 640, b)} y={lerp(lerp(560, 118, a), 500, b)} press={(t > 64.5 && t < 64.8) || (t > 70.7 && t < 71)} />;
        })()}
      </Sc>

      {/* 7 — isolation and trace */}
      <Sc t={t} i={6}>
        <Backdrop tone="night" />
        <div className="absolute inset-x-0 top-[52px] flex justify-center gap-9">
          {[st.first, st.other.client.split(' ')[0], 'Clara'].map((n, i) => {
            const active = i === 0 && t >= 82.4 && t < 86.6;
            return (
              <div key={n} className={`relative flex h-[290px] w-[280px] flex-col items-center justify-center gap-4 rounded-[30px] border bg-white/[0.07] text-white ${active ? 'border-emerald-300 shadow-[0_0_60px_rgba(52,211,153,0.45)]' : 'border-white/20'}`} style={rise(t, 80.3 + i * 0.35)}>
                <div className="flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-full font-display text-[22px] font-semibold" style={{ background: ['#e0457b', '#f5a524', '#6d4fc4'][i] }}>{n[0]}</span><span className="font-display text-[26px] font-semibold">{n}</span></div>
                <div className="flex items-center gap-4"><FileText className="h-12 w-12 opacity-70" /><Database className={`h-16 w-16 ${active ? 'text-emerald-300' : 'text-sky-300'}`} /></div>
                <Lock className="h-8 w-8 opacity-80" />
                {i === 1 && t >= 85 && t < 88.6 && <span className="absolute -bottom-[30px] left-1/2 flex h-[64px] w-[64px] -translate-x-1/2 items-center justify-center rounded-full bg-red-500 shadow-2xl" style={{ transform: `translateX(-50%) scale(${0.6 + 0.4 * ease((t - 85) / 0.3)})` }}><X className="h-9 w-9 text-white" /></span>}
              </div>
            );
          })}
        </div>
        <svg viewBox="0 0 1280 720" className="absolute inset-0 h-full w-full">
          <rect x="400" y="398" width="480" height="52" rx="26" fill="#0a6cff" opacity={ease((t - 81.6) / 0.5)} />
          <text x="640" y="431" textAnchor="middle" fontSize="19" fontWeight="600" fill="#fff" opacity={ease((t - 81.6) / 0.5)} fontFamily="IBM Plex Sans, sans-serif">{x.server}</text>
          {t >= 82.4 && <path d="M520 398 Q340 396 324 346" fill="none" stroke="#6ee7b7" strokeWidth="5" strokeLinecap="round" strokeDasharray="300" strokeDashoffset={300 * (1 - inOut((t - 82.4) / 0.9))} />}
          {t >= 84.2 && <path d="M640 398 L640 376" fill="none" stroke="#f87171" strokeWidth="5" strokeLinecap="round" strokeDasharray="5 8" opacity={cl((t - 84.2) / 0.3) * (1 - cl((t - 88.2) / 0.4))} />}
        </svg>
        <div className="absolute inset-x-0 top-[496px] flex items-center justify-center">
          {[MessageCircle, Search, Database, ShieldCheck, CheckCircle2].map((Icon, i) => {
            const on = t >= 87 + i * 0.6;
            return (
              <div key={i} className="flex items-center">
                {i > 0 && <div className={`h-1 w-20 ${on ? 'bg-emerald-300' : 'bg-white/20'}`} />}
                <div className={`flex h-[70px] w-[70px] items-center justify-center rounded-full border-2 ${on ? 'border-emerald-300 bg-emerald-300/15' : 'border-white/25'}`} style={on ? { transform: `scale(${1 + 0.14 * Math.sin(Math.PI * cl((t - 87 - i * 0.6) / 0.5))})` } : undefined}>
                  <Icon className={`h-8 w-8 ${on ? 'text-emerald-300' : 'text-white/40'}`} />
                </div>
              </div>
            );
          })}
        </div>
      </Sc>

      {/* 8 — the end */}
      <Sc t={t} i={7}>
        <Backdrop tone="blue" />
        <div className="absolute inset-x-0 top-[40px] text-center">
          <p className="text-[24px] text-ink-mute" style={rise(t, 91.9)}>{x.end}</p>
          <p className="mt-1 font-display text-[76px] font-semibold leading-tight tracking-tight" style={rise(t, 92.2)}>frank.arducloud.com</p>
          <p className="mt-1 text-[15px] text-ink-mute" style={rise(t, 93.4)}>{x.note}</p>
        </div>
        <PhoneFrame className="left-[230px] top-[268px]" style={{ transform: tilt(14, 4, 0.74), transformOrigin: 'top center', opacity: ease((t - 92.4) / 0.6) }}>
          <PhoneChat story={st} items={chat} label={x.phone} className={SCREEN} />
        </PhoneFrame>
        <Laptop w={560} style={{ left: 560, top: 286, transform: tilt(-10, 4), opacity: ease((t - 92.7) / 0.6) }}>
          <div className="p-3" style={{ zoom: 0.62 }}><CaseSheet story={st} labels={x.sheet} footer={false} /></div>
        </Laptop>
      </Sc>

      {t >= S[1] && <div className="absolute right-7 top-5 rounded-full bg-black/35 px-3 py-1 text-[12px] text-white">{x.tag}</div>}
      <Subtitle lang={lang} t={t} />
    </div>
  );
}
