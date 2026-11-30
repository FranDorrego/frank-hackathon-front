import { CheckCircle2, Database, Download, FileText, Loader2, Maximize, MessageCircle, Pause, Play, Radio, Smartphone, UserPlus, Volume2, XCircle } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { QrBadge } from '../../components/LiveQr';
import script from '../../data/tour.json';
import { api, type CaseListItem } from '../../lib/api';
import { useI18n, type Lang } from '../../i18n';

/**
 * The panel presenting itself: everything else leaves the screen and four short steps explain,
 * with voice, how an advisor uses it. Steps 3 and 4 show what is really in the panel right now.
 */
const STEPS = ['panel-1', 'panel-2', 'panel-3', 'panel-4', 'panel-end'] as const;
const LINES = script as unknown as Record<Lang, Record<string, string[]>>;
const plain = (s: string) => s.replace(/\[[^\]]*\]\s*/g, '').trim();
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const MUSIC_VOL = 0.07;
const SPEEDS = [1, 1.25, 1.5, 2];

interface LiveEval { running: boolean; total?: number; done?: number; passed?: number; results?: { id: string; title: string; passed: boolean }[] }

export function PanelTour({ auto, onDone }: { auto: boolean; onDone: () => void }) {
  const { t, lang } = useI18n();
  const [stage, setStage] = useState<'check' | 'run'>(auto ? 'run' : 'check');
  const [full, setFull] = useState(true);
  const [step, setStep] = useState(0);
  const [seg, setSeg] = useState(-1);
  const [caption, setCaption] = useState('');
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
  const finish = useCallback(() => { run.current++; silence(); onDone(); }, [onDone]);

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
    for (let s = 0; s < STEPS.length; s++) {
      if (mine !== run.current) return;
      setStep(s); setSeg(-1); setCaption('');
      await wait(450);
      const lines = LINES[lang][STEPS[s]] ?? [];
      for (let i = 0; i < lines.length; i++) {
        while (hold.current && mine === run.current) await wait(120);
        if (mine !== run.current) return;
        setSeg(i); setCaption(plain(lines[i]));
        await speak(STEPS[s], i, plain(lines[i]));
        await wait(60);
      }
    }
    if (mine === run.current) { await wait(400); finish(); }
  }, [full, lang, speak, finish]);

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
  const show = (at: number) => `transition-all duration-500 ease-out ${seg >= at ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`;
  const bullets = [['s1a', 's1b'], ['s2a', 's2b', 's2c'], ['s3a', 's3b'], ['s4a', 's4b', 's4c']][n];
  return (
    <div className="paper fixed inset-0 z-[50] overflow-hidden bg-background text-foreground">
      <div className="absolute inset-x-0 top-0 h-1 bg-slate-900/10"><div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${((step + (seg + 1) / 4) / STEPS.length) * 100}%` }} /></div>
      <QrBadge />
      <div className="mx-auto flex h-full max-w-[1280px] flex-col px-6 pb-28 pt-8 sm:px-10">
        <ol className="flex flex-wrap gap-2 pr-[19rem]">
          {[1, 2, 3, 4].map((k) => (
            <li key={k} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors duration-300 ${k - 1 === n ? 'border-primary bg-primary text-white' : k - 1 < n ? 'border-emerald-500/50 bg-emerald-50 text-emerald-700' : 'bg-card text-muted-foreground'}`}>
              <span className="font-display">{k}</span><span className="hidden lg:inline">{t(`ptour.s${k}`)}</span>
            </li>
          ))}
        </ol>
        <div className="grid flex-1 items-center gap-10 lg:grid-cols-[1fr_1.15fr]">
          <div key={n} className="tour-caption">
            <p className="text-sm font-medium text-muted-foreground">{t('ptour.step')} {n + 1} {t('ptour.of')} 4</p>
            <h1 className="mt-2 font-display text-[clamp(2rem,3vh+2.2vw,3.8rem)] font-semibold leading-[1.03] tracking-tight">{t(`ptour.s${n + 1}`)}</h1>
            <ul className="mt-6 space-y-3">
              {bullets.map((b, i) => (
                <li key={b} className={`flex items-start gap-3 text-[clamp(1rem,0.7vh+0.75vw,1.25rem)] leading-snug ${show(i + (n === 0 ? 1 : 0))}`}>
                  <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-primary" />{t(`ptour.${b}`)}
                </li>
              ))}
            </ul>
          </div>
          <div key={`v${n}`} className="tour-caption">
            {n === 0 && <StepClient seg={seg} />}
            {n === 1 && <StepPolicy seg={seg} />}
            {n === 2 && <StepTests />}
            {n === 3 && <StepLive seg={seg} />}
          </div>
        </div>
      </div>
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex items-end justify-center gap-3 px-4 pb-4">
        {caption && <p key={caption} className="tour-caption max-w-3xl rounded-2xl bg-slate-900/90 px-5 py-3 text-center text-[clamp(1rem,0.8vh+0.8vw,1.35rem)] font-medium leading-snug text-white shadow-xl" aria-live="polite">{caption}</p>}
        <button type="button" onClick={toggle} className="pointer-events-auto flex shrink-0 items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-xl">{paused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5 fill-current" />}{paused ? t('tour.resume') : t('tour.pause')}</button>
        <button type="button" onClick={cycleRate} aria-label={t('tour.speed')} title={t('tour.speed')} className="pointer-events-auto shrink-0 rounded-full bg-white px-4 py-2.5 font-mono text-sm font-semibold tabular-nums text-slate-900 shadow-xl">{rate.toFixed(rate === 1.25 ? 2 : 1)}×</button>
      </div>
    </div>
  );
}

const field = 'rounded-xl border bg-background px-4 py-3 text-[17px]';

function StepClient({ seg }: { seg: number }) {
  const { t } = useI18n();
  const typed = seg >= 1;
  return (
    <div className="rounded-3xl border bg-card p-6 shadow-xl">
      <p className="mb-4 flex items-center gap-2 font-semibold"><UserPlus className="h-5 w-5 text-primary" />{t('panel.newClient')}</p>
      <div className="space-y-3">
        <label className="block text-sm text-muted-foreground">{t('ptour.name')}<div className={`mt-1 ${field} ${typed ? '' : 'text-transparent'}`}>Sofia Almeida</div></label>
        <label className="block text-sm text-muted-foreground">{t('ptour.phone')}<div className={`mt-1 font-mono ${field} ${typed ? '' : 'text-transparent'}`}>+351 910 000 123</div></label>
        <div className="flex gap-2">{['Português', 'English'].map((l, i) => <span key={l} className={`rounded-lg border px-3 py-2 text-sm ${i === 0 && typed ? 'border-primary bg-primary/10 font-semibold' : ''}`}>{l}</span>)}</div>
        <div className={`rounded-xl bg-action py-3 text-center font-semibold text-action-foreground ${seg === 1 ? 'tour-hot' : ''}`}>{t('ptour.create')}</div>
      </div>
      <p className={`mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 font-medium text-emerald-700 transition-all duration-500 ${seg >= 2 ? 'opacity-100' : 'opacity-0'}`}><Database className="h-5 w-5" />{t('ptour.created')}</p>
    </div>
  );
}

function StepPolicy({ seg }: { seg: number }) {
  const { t } = useI18n();
  return (
    <div className="space-y-4">
      <div className="rounded-3xl border bg-card p-6 shadow-xl">
        <p className="mb-4 font-semibold">Sofia Almeida · {t('ptour.policy')}</p>
        <div className="grid grid-cols-2 gap-3">
          <div className={field}>{t('panel.types.auto')}</div>
          <div className={`font-mono ${field}`}>AUT-2026-001234</div>
        </div>
        <div className={`mt-3 flex items-center gap-3 rounded-xl border-2 border-dashed px-4 py-4 ${seg === 0 ? 'tour-hot' : ''}`}><FileText className="h-6 w-6 text-primary" /><span className="font-medium">apolice-sofia.pdf</span></div>
        <p className={`mt-4 flex items-center gap-2 rounded-xl px-4 py-3 font-medium transition-all duration-500 ${seg < 1 ? 'opacity-0' : ''} ${seg === 1 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
          {seg === 1 ? <Loader2 className="h-5 w-5 animate-spin" /> : <Database className="h-5 w-5" />}{seg === 1 ? t('ptour.reading') : t('ptour.ready')}
        </p>
      </div>
      <div className={`flex items-center gap-4 rounded-3xl border-2 border-emerald-500/50 bg-card p-4 shadow-lg transition-all duration-500 ${seg >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`}>
        <Smartphone className="h-8 w-8 shrink-0 text-emerald-600" />
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0a6cff] font-display text-lg font-semibold text-white">S</span>
        <span className="leading-tight"><strong className="block text-lg">Sofia</strong><span className="text-sm text-muted-foreground">{t('ptour.inPhone')}</span></span>
      </div>
    </div>
  );
}

function StepTests() {
  const { t } = useI18n();
  const [live, setLive] = useState<LiveEval>({ running: false });
  useEffect(() => {
    let alive = true;
    const load = () => api<LiveEval>('/api/evals/live').then((d) => { if (alive) setLive(d); }).catch(() => undefined);
    load();
    const id = setInterval(load, 3000);
    return () => { alive = false; clearInterval(id); };
  }, []);
  const results = live.results ?? [];
  if (!live.total) return <p className="rounded-3xl border bg-card p-8 text-center text-muted-foreground">{t('ptour.noTests')}</p>;
  return (
    <div className="rounded-3xl border bg-card p-6 shadow-xl">
      <p className="flex items-baseline justify-between"><span className="flex items-center gap-2 font-semibold">{live.running && <Radio className="h-4 w-4 animate-pulse text-emerald-600" />}{t('panel.cases')}</span><span className="font-display text-3xl font-semibold">{live.done}<span className="text-muted-foreground">/{live.total}</span></span></p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.round(((live.done ?? 0) / (live.total || 1)) * 100)}%` }} /></div>
      <ul className="mt-4 space-y-2">
        {[...results.filter((r) => !r.passed).slice(0, 2), ...results.filter((r) => r.passed).slice(0, 5)].map((r, i) => (
          <li key={r.id} style={{ animationDelay: `${i * 90}ms` }} className="tour-caption flex items-center gap-3 rounded-xl border px-3 py-2.5 text-[15px]">
            {r.passed ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> : <XCircle className="h-5 w-5 shrink-0 text-danger" />}<span className="truncate">{r.title}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StepLive({ seg }: { seg: number }) {
  const { t, lang } = useI18n();
  const [rows, setRows] = useState<CaseListItem[]>([]);
  useEffect(() => {
    let alive = true;
    const load = () => api<CaseListItem[]>('/api/cases').then((d) => { if (alive) setRows(d); }).catch(() => undefined);
    load();
    const id = setInterval(load, 2500);
    return () => { alive = false; clearInterval(id); };
  }, []);
  const open = rows.filter((c) => c.status === 'intake').slice(0, 2);
  const handed = rows.filter((c) => c.status !== 'intake').slice(0, open.length ? 1 : 2);
  const list = [...open, ...handed];
  return (
    <div className="space-y-3">
      {list.length === 0 && <p className="rounded-3xl border border-dashed bg-card p-8 text-center text-muted-foreground">{t('ptour.noLive')}</p>}
      {list.map((c) => (
        <div key={c.id} className={`tour-caption rounded-2xl border-2 bg-card p-4 shadow-md ${c.status === 'intake' ? 'border-emerald-500/50' : 'border-border'}`}>
          <p className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${c.status === 'intake' ? 'animate-pulse bg-emerald-500' : 'bg-sky-500'}`} /><strong>{c.client_name}</strong><span className="font-mono text-xs text-muted-foreground">{c.reference}</span><span className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground"><MessageCircle className="h-3.5 w-3.5" />{c.message_count ?? 0}</span></p>
          <p className="mt-2 line-clamp-2 text-[15px] leading-snug text-muted-foreground">{c.status === 'intake' ? c.last_message?.content : c.summary || c.last_message?.content}</p>
        </div>
      ))}
      <div className={`flex flex-wrap items-center gap-2 rounded-2xl bg-muted p-3 transition-all duration-500 ${seg >= 2 ? 'opacity-100' : 'opacity-0'}`}>
        <span className="rounded-lg border bg-card px-3 py-2 text-sm font-medium">{t('ptour.state')}: {lang === 'pt' ? 'Em tratamento' : 'In progress'} ▾</span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border bg-card px-3 py-2 text-sm font-medium"><Download className="h-4 w-4" />PDF</span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border bg-card px-3 py-2 text-sm font-medium"><MessageCircle className="h-4 w-4" />{t('ptour.ask')}</span>
      </div>
    </div>
  );
}
