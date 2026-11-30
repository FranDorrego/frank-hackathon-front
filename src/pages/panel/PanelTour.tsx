import { Maximize, Pause, Play, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QrBadge } from '../../components/LiveQr';
import script from '../../data/tour.json';
import { api, type CaseListItem, type ClientT } from '../../lib/api';
import { useI18n, type Lang } from '../../i18n';
import { tourBus } from '../../lib/demo';

/**
 * The panel presenting itself. Nothing is mocked: the presentation drives the real panel, opens
 * the real pages and lights up the part the narrator is talking about, with whatever data is there.
 */
const STEPS = ['panel-1', 'panel-2', 'panel-3', 'panel-4', 'panel-end'] as const;
const LINES = script as unknown as Record<Lang, Record<string, string[]>>;
const plain = (s: string) => s.replace(/\[[^\]]*\]\s*/g, '').trim();
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const MUSIC_VOL = 0.07;
const SPEEDS = [1, 1.25, 1.5, 2];


export function PanelTour({ auto, onDone }: { auto: boolean; onDone: () => void }) {
  const { t, lang } = useI18n();
  const [stage, setStage] = useState<'check' | 'run'>(auto ? 'run' : 'check');
  const [full, setFull] = useState(true);
  const [step, setStep] = useState(0);
  const [seg, setSeg] = useState(-1);
  const [caption, setCaption] = useState('');
  const [target, setTarget] = useState('');
  const navigate = useNavigate();
  const [paused, setPaused] = useState(false);
  const hold = useRef(false);
  const [rate, setRate] = useState(1);
  const speed = useRef(1);
  const cycleRate = () => { const next = SPEEDS[(SPEEDS.indexOf(speed.current) + 1) % SPEEDS.length]; speed.current = next; setRate(next); if (audio.current) audio.current.playbackRate = next; };
  const run = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const music = useRef<HTMLAudioElement | null>(null);
  const recorded = useRef<{ v?: string } & Partial<Record<Lang, boolean>>>({});

  const silence = () => { audio.current?.pause(); audio.current = null; music.current?.pause(); music.current = null; };
  const finish = useCallback(() => { run.current++; silence(); tourBus.dispatchEvent(new Event('clear')); onDone(); }, [onDone]);

  const toggle = useCallback(() => {
    const next = !hold.current;
    hold.current = next; setPaused(next);
    if (next) { audio.current?.pause(); music.current?.pause(); }
    else { audio.current?.play().catch(() => undefined); music.current?.play().catch(() => undefined); }
  }, []);

  const speak = useCallback((id: string, i: number, text: string) => new Promise<void>((resolve) => {
    const timed = () => setTimeout(resolve, (500 + text.length * 55) / speed.current);
    if (!recorded.current[lang]) { timed(); return; }
    const a = new Audio(`/voice/${lang}/${id}-${String(i).padStart(2, '0')}.mp3${recorded.current.v ? `?v=${recorded.current.v}` : ''}`);
    audio.current = a;
    a.playbackRate = speed.current;
    a.onended = () => resolve();
    a.onerror = () => timed();
    a.play().catch(() => timed());
  }), [lang]);

  const start = useCallback(async () => {
    const mine = ++run.current;
    setStage('run');
    if (full && !document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen().catch(() => undefined);
    recorded.current = await fetch('/voice/manifest.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    const tune = new Audio('/audio/music.mp3');
    tune.loop = true; tune.volume = MUSIC_VOL; music.current = tune;
    tune.play().catch(() => undefined);
    // real ids to open: a client that has a policy, and the latest case handed to the advisor
    const [clients, cases] = await Promise.all([api<ClientT[]>('/api/clients').catch(() => [] as ClientT[]), api<CaseListItem[]>('/api/cases').catch(() => [] as CaseListItem[])]);
    const client = clients.find((c) => c.contracts.length > 0) ?? clients[0];
    const kase = cases.find((c) => c.status !== 'intake') ?? cases[0];
    /** what the panel shows while each sentence is spoken: [route, element to light up, extra] */
    const PLAN: Record<string, [string | null, string, (() => void)?][]> = {
      'panel-1': [['/panel/clients', 'clients-table'], [null, 'new-client', () => tourBus.dispatchEvent(new Event('fill-client'))], [null, 'new-client']],
      'panel-2': [[client ? `/panel/clients/${client.id}` : null, 'add-contract'], [null, 'contracts'], [null, 'qr']],
      'panel-3': [['/panel/cases?tab=tests', 'tests-progress'], [null, 'tests-results']],
      'panel-4': [['/panel/cases', 'live'], [kase ? `/panel/cases/${kase.id}` : null, 'case-main'], [null, 'case-actions']],
      'panel-end': [['/panel/cases', 'qr-card']],
    };
    for (let s = 0; s < STEPS.length; s++) {
      if (mine !== run.current) return;
      setStep(s); setSeg(-1); setCaption('');
      const lines = LINES[lang][STEPS[s]] ?? [];
      for (let i = 0; i < lines.length; i++) {
        while (hold.current && mine === run.current) await wait(120);
        if (mine !== run.current) return;
        const [route, el, extra] = PLAN[STEPS[s]]?.[i] ?? [null, ''];
        if (route) { setTarget(''); navigate(route, { replace: true }); await wait(650); }
        extra?.();
        setTarget(el);
        setSeg(i); setCaption(plain(lines[i]));
        await speak(STEPS[s], i, plain(lines[i]));
        await wait(60);
      }
    }
    if (mine === run.current) { await wait(400); finish(); }
  }, [full, lang, speak, finish, navigate]);

  useEffect(() => { if (auto) start(); return () => { run.current++; silence(); }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
      else if (stage === 'run' && (e.key === ' ' || e.code === 'Space')) { e.preventDefault(); toggle(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [finish, toggle, stage]);

  if (stage === 'check') {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4" role="dialog" aria-modal="true">
        <div className="w-full max-w-md rounded-3xl bg-white p-6 text-slate-900 shadow-2xl sm:p-8">
          <h2 className="font-display text-2xl font-semibold">{t('ptour.title')}</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{t('ptour.lead')}</p>
          <ul className="mt-5 space-y-3">
            <li className="flex items-center gap-3 rounded-2xl border p-3.5"><Volume2 className="h-5 w-5 shrink-0 text-primary" /><span className="flex-1 text-sm leading-snug"><strong className="block">{t('tour.sound')}</strong><span className="text-slate-600">{t('tour.soundHint')}</span></span></li>
            {!!document.documentElement.requestFullscreen && (
              <li className="rounded-2xl border p-3.5">
                <label className="flex cursor-pointer items-center gap-3"><Maximize className="h-5 w-5 shrink-0 text-primary" /><span className="flex-1 text-sm leading-snug"><strong className="block">{t('tour.full')}</strong><span className="text-slate-600">{t('tour.fullHint')}</span></span>
                  <input type="checkbox" checked={full} onChange={(e) => setFull(e.target.checked)} className="h-5 w-5 accent-[hsl(var(--primary))]" /></label>
              </li>
            )}
          </ul>
          <div className="mt-6 flex items-center justify-end gap-3">
            <button type="button" onClick={finish} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-900">{t('tour.cancel')}</button>
            <button type="button" autoFocus onClick={start} className="inline-flex items-center gap-2 rounded-lg bg-action px-5 py-2.5 text-sm font-semibold text-action-foreground shadow-lg shadow-primary/25 hover:brightness-110"><Play className="h-4 w-4" />{t('tour.start')}</button>
          </div>
        </div>
      </div>
    );
  }

  const n = Math.min(step, 3);
  return (
    <>
      <Spotlight target={target} />
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60]">
        <div className="h-1 bg-slate-900/10"><div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${((step + (seg + 1) / 4) / STEPS.length) * 100}%` }} /></div>
        <ol className="mx-auto mt-3 flex w-fit max-w-[92vw] flex-wrap justify-center gap-1.5 rounded-full bg-slate-900/90 p-1.5 shadow-xl">
          {[1, 2, 3, 4].map((k) => (
            <li key={k} className={`flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium transition-colors duration-300 ${k - 1 === n ? 'bg-primary text-white' : k - 1 < n ? 'text-emerald-300' : 'text-white/60'}`}>
              <span className="font-display">{k}</span><span className={k - 1 === n ? '' : 'hidden lg:inline'}>{t(`ptour.s${k}`)}</span>
            </li>
          ))}
        </ol>
      </div>
      <QrBadge corner="bottom" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex items-end justify-center gap-3 px-4 pb-4">
        {caption && <p key={caption} className="tour-caption max-w-3xl rounded-2xl bg-slate-900/95 px-5 py-3 text-center text-[clamp(1rem,0.8vh+0.8vw,1.35rem)] font-medium leading-snug text-white shadow-xl" aria-live="polite">{caption}</p>}
        <button type="button" onClick={toggle} className="pointer-events-auto flex shrink-0 items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-xl">{paused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5 fill-current" />}{paused ? t('tour.resume') : t('tour.pause')}</button>
        <button type="button" onClick={cycleRate} aria-label={t('tour.speed')} title={t('tour.speed')} className="pointer-events-auto shrink-0 rounded-full bg-white px-4 py-2.5 font-mono text-sm font-semibold tabular-nums text-slate-900 shadow-xl">{rate.toFixed(rate === 1.25 ? 2 : 1)}×</button>
      </div>
    </>
  );
}

/** Dims the panel and leaves a lit window over the element the narrator is talking about. */
function Spotlight({ target }: { target: string }) {
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  useEffect(() => {
    let scrolled = '';
    const measure = () => {
      const el = target ? document.querySelector<HTMLElement>(`[data-tour="${target}"]`) : null;
      if (!el) { setBox(null); return; }
      if (scrolled !== target) { scrolled = target; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      const r = el.getBoundingClientRect();
      const top = Math.max(r.top, 56); const bottom = Math.min(r.bottom, window.innerHeight - 96);
      setBox({ x: r.left - 8, y: top - 8, w: r.width + 16, h: Math.max(40, bottom - top) + 16 });
    };
    measure();
    const id = setInterval(measure, 250);
    return () => clearInterval(id);
  }, [target]);
  if (!box) return null;
  return <div aria-hidden="true" className="pointer-events-none fixed z-[55] rounded-2xl ring-4 ring-primary transition-all duration-500 ease-out" style={{ left: box.x, top: box.y, width: box.w, height: box.h, boxShadow: '0 0 0 200vmax rgba(15, 23, 42, 0.55)' }} />;
}
