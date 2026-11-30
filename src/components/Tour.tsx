import { Maximize, Mic, Pause, Play, Volume2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import script from '../data/tour.json';
import { useI18n, type Lang } from '../i18n';

/**
 * Self-presentation: the page walks through its own slides with a voice-over.
 * A short check first (sound, full screen) gives the browser the user gesture it needs, so audio
 * and full screen do not get blocked half way. The narrator uses recorded files from /voice when
 * they exist, the browser's own voice otherwise, and falls back to timed captions.
 */
type Script = Record<Lang, Record<string, string[]>> & { order: string[] };
const SCRIPT = script as unknown as Script;

interface TourCtx {
  running: boolean;
  /** the presentation is on hold: voice, music and film wait */
  paused: boolean;
  toggle: () => void;
  /** playback speed chosen by the viewer: 1, 1.25, 1.5 or 2 */
  rate: number;
  slide: string;
  /** index of the sentence being spoken on `id`, or Infinity when the tour is not on that slide */
  seg: (id: string) => number;
  open: () => void;
  stop: () => void;
  /** after the last slide: the QR takes the whole screen, then shrinks away before the panel opens */
  outro: '' | 'big' | 'leaving';
  /** called by the film slide when the video ends */
  filmEnded: () => void;
  /** set by the deck bridge */
  bind: (go: (id: string) => void) => void;
}
const Ctx = createContext<TourCtx>({ running: false, paused: false, toggle: () => undefined, rate: 1, slide: '', outro: '', seg: () => Infinity, open: () => undefined, stop: () => undefined, filmEnded: () => undefined, bind: () => undefined });
export const useTour = () => useContext(Ctx);

/** delivery directions for the recorded voice, e.g. [cheerful]: never shown, never read by the browser voice */
const plain = (s: string) => s.replace(/\[[^\]]*\]\s*/g, '').trim();
const MUSIC_VOL = 0.07;
export const SPEEDS = [1, 1.25, 1.5, 2];

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function beep() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ac = new AC();
    [880, 1320].forEach((f, i) => {
      const o = ac.createOscillator(); const g = ac.createGain();
      o.frequency.value = f; o.connect(g); g.connect(ac.destination);
      const t0 = ac.currentTime + i * 0.16;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
      o.start(t0); o.stop(t0 + 0.4);
    });
  } catch { /* no Web Audio */ }
}

function pickVoice(lang: Lang): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  const want = lang === 'pt' ? ['pt-PT', 'pt_PT', 'pt'] : ['en-GB', 'en-US', 'en'];
  for (const w of want) { const v = voices.find((x) => x.lang.replace('_', '-').toLowerCase().startsWith(w.toLowerCase().replace('_', '-'))); if (v) return v; }
  return undefined;
}

export function TourProvider({ children }: { children: ReactNode }) {
  const { t, lang } = useI18n();
  const [dialog, setDialog] = useState(false);
  const [running, setRunning] = useState(false);
  const [slide, setSlide] = useState('');
  const [seg, setSeg] = useState(-1);
  const [caption, setCaption] = useState('');
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [rate, setRate] = useState(1);
  const speed = useRef(1);
  const cycleRate = useCallback(() => {
    const next = SPEEDS[(SPEEDS.indexOf(speed.current) + 1) % SPEEDS.length];
    speed.current = next; setRate(next);
    if (audio.current) audio.current.playbackRate = next;
  }, []);
  const [outro, setOutro] = useState<'' | 'big' | 'leaving'>('');
  const navigate = useNavigate();
  const hold = useRef(false);
  const onFilm = useRef(false);
  const [full, setFull] = useState(true);
  const [recorded, setRecorded] = useState<{ v?: string } & Partial<Record<Lang, boolean>>>({});
  const [browserVoice, setBrowserVoice] = useState(false);
  const run = useRef(0);
  const go = useRef<(id: string) => void>(() => undefined);
  const film = useRef<(() => void) | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const music = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    fetch('/voice/manifest.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).then(setRecorded).catch(() => setRecorded({}));
    const check = () => setBrowserVoice(!!pickVoice(lang));
    check();
    window.speechSynthesis?.addEventListener?.('voiceschanged', check);
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', check);
  }, [lang]);

  const silence = () => {
    audio.current?.pause(); audio.current = null;
    music.current?.pause(); music.current = null;
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
  };
  const stop = useCallback(() => {
    run.current++;
    silence();
    film.current?.(); film.current = null;
    hold.current = false; setPaused(false); setOutro('');
    setRunning(false); setSlide(''); setSeg(-1); setCaption('');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
  }, []);

  const toggle = useCallback(() => {
    const next = !hold.current;
    hold.current = next;
    setPaused(next);
    try {
      if (next) { audio.current?.pause(); music.current?.pause(); window.speechSynthesis?.pause(); }
      else { audio.current?.play().catch(() => undefined); if (!onFilm.current) music.current?.play().catch(() => undefined); window.speechSynthesis?.resume(); }
    } catch { /* ignore */ }
  }, []);
  /** waits here while the presentation is on hold */
  const gate = useCallback(async (mine: number) => { while (hold.current && mine === run.current) await wait(120); }, []);

  const speak = useCallback((id: string, i: number, text: string, mine: number) => new Promise<void>((resolve) => {
    const done = () => resolve();
    const timed = () => setTimeout(done, (500 + text.length * 55) / speed.current);
    const synth = () => {
      const voice = pickVoice(lang);
      if (!voice || !window.speechSynthesis) { timed(); return; }
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice; u.lang = voice.lang; u.rate = Math.min(1.15 * speed.current, 2); u.pitch = 1.05; u.volume = 1;
      const guard = setTimeout(done, 4000 + text.length * 110);
      u.onend = () => { clearTimeout(guard); done(); };
      u.onerror = () => { clearTimeout(guard); if (mine === run.current) timed(); else done(); };
      window.speechSynthesis.speak(u);
    };
    if (recorded[lang]) {
      const a = new Audio(`/voice/${lang}/${id}-${String(i).padStart(2, '0')}.mp3${recorded.v ? `?v=${recorded.v}` : ''}`);
      audio.current = a;
      a.volume = 1;
      a.playbackRate = speed.current;
      a.onended = done;
      a.onerror = () => synth();
      a.play().catch(() => synth());
    } else synth();
  }), [lang, recorded]);

  const start = useCallback(async () => {
    setDialog(false);
    const mine = ++run.current;
    beep();
    if (full && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen().catch(() => undefined);
    try { await (navigator as unknown as { wakeLock?: { request: (k: string) => Promise<unknown> } }).wakeLock?.request('screen'); } catch { /* optional */ }
    try { window.speechSynthesis?.resume(); } catch { /* ignore */ }
    const tune = new Audio('/audio/music.mp3');
    tune.loop = true; tune.volume = MUSIC_VOL;
    music.current = tune;
    tune.play().catch(() => undefined);
    setRunning(true);
    const total = SCRIPT.order.reduce((n, id) => n + (id === 'video' ? 6 : (SCRIPT[lang][id]?.length ?? 0)), 0);
    let told = 0;
    setProgress(0);
    for (const id of SCRIPT.order) {
      if (mine !== run.current) return;
      setSlide(id); setSeg(-1); setCaption('');
      go.current(id);
      await wait(id === SCRIPT.order[0] ? 700 : 520);
      await gate(mine);
      if (id === 'video') {
        onFilm.current = true;
        tune.pause();  // the film brings its own mix of the same tune
        await new Promise<void>((r) => { film.current = r; });
        film.current = null;
        onFilm.current = false;
        if (mine === run.current) { tune.currentTime = 0; tune.play().catch(() => undefined); }
        told += 6; setProgress(told / total);
        continue;
      }
      const lines = SCRIPT[lang][id] ?? [];
      for (let i = 0; i < lines.length; i++) {
        if (mine !== run.current) return;
        await gate(mine);
        setSeg(i); setCaption(plain(lines[i]));
        await speak(id, i, plain(lines[i]), mine);
        if (mine !== run.current) return;
        told += 1; setProgress(told / total);
        await wait(id === SCRIPT.order[0] ? 220 : 50);
      }
    }
    if (mine !== run.current) return;
    // the audience's turn: the QR fills the screen, then the page moves on to the advisor's panel
    setSlide(''); setSeg(-1); setOutro('big');
    const last = SCRIPT[lang].outro ?? [];
    for (let i = 0; i < last.length; i++) {
      await gate(mine);
      if (mine !== run.current) return;
      setCaption(plain(last[i]));
      await speak('outro', i, plain(last[i]), mine);
      if (mine !== run.current) return;
      if (i === 0) await wait(3500);
    }
    setCaption(''); setOutro('leaving');
    await wait(750);
    if (mine !== run.current) return;
    run.current++;
    tune.pause(); music.current = null;
    setRunning(false); setOutro('');
    navigate('/panel/cases?tour=1');
  }, [full, lang, speak, gate, navigate]);

  useEffect(() => {
    if (!running) return;
    // space pauses and resumes; it must not reach the deck, where it would change slide
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') stop();
      else if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); toggle(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [running, stop, toggle]);
  useEffect(() => () => { run.current++; silence(); }, []);

  const value = useMemo<TourCtx>(() => ({
    running, paused, toggle, rate, slide, outro,
    seg: (id) => (running && slide === id ? seg : Infinity),
    open: () => setDialog(true), stop,
    filmEnded: () => { film.current?.(); },
    bind: (fn) => { go.current = fn; },
  }), [running, paused, toggle, rate, slide, outro, seg, stop]);

  const narrator = recorded[lang] ? t('tour.voiceRecorded') : browserVoice ? t('tour.voiceBrowser') : t('tour.voiceNone');
  return (
    <Ctx.Provider value={value}>
      {children}
      {dialog && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4" role="dialog" aria-modal="true" aria-labelledby="tour-title">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-slate-900 shadow-2xl sm:p-8">
            <h2 id="tour-title" className="font-display text-2xl font-semibold">{t('tour.title')}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{t('tour.lead')}</p>
            <ul className="mt-5 space-y-3">
              <li className="flex items-center gap-3 rounded-2xl border p-3.5">
                <Volume2 className="h-5 w-5 shrink-0 text-primary" />
                <span className="min-w-0 flex-1 text-sm leading-snug"><strong className="block">{t('tour.sound')}</strong><span className="text-slate-600">{t('tour.soundHint')}</span></span>
                <button type="button" onClick={beep} className="shrink-0 rounded-lg border px-3 py-1.5 text-sm font-semibold hover:border-primary">{t('tour.test')}</button>
              </li>
              {!!document.documentElement.requestFullscreen && (
                <li className="rounded-2xl border p-3.5">
                  <label className="flex cursor-pointer items-center gap-3">
                    <Maximize className="h-5 w-5 shrink-0 text-primary" />
                    <span className="flex-1 text-sm leading-snug"><strong className="block">{t('tour.full')}</strong><span className="text-slate-600">{t('tour.fullHint')}</span></span>
                    <input type="checkbox" checked={full} onChange={(e) => setFull(e.target.checked)} className="h-5 w-5 accent-[hsl(var(--primary))]" />
                  </label>
                </li>
              )}
              <li className="flex items-center gap-3 rounded-2xl border p-3.5">
                <Mic className="h-5 w-5 shrink-0 text-primary" />
                <span className="text-sm leading-snug"><strong className="block">{t('tour.narrator')}</strong><span className="text-slate-600">{narrator}</span></span>
              </li>
            </ul>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button type="button" onClick={() => setDialog(false)} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-900">{t('tour.cancel')}</button>
              <button type="button" autoFocus onClick={start} className="inline-flex items-center gap-2 rounded-lg bg-action px-5 py-2.5 text-sm font-semibold text-action-foreground shadow-lg shadow-primary/25 hover:brightness-110"><Play className="h-4 w-4" />{t('tour.start')}</button>
            </div>
          </div>
        </div>
      )}
      {running && <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-1 bg-slate-900/10"><div className="h-full bg-primary transition-[width] duration-500 ease-out" style={{ width: `${Math.round(progress * 100)}%` }} /></div>}
      {running && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex items-end justify-center gap-3 px-4 pb-4">
          {caption && <p key={caption} className="tour-caption max-w-3xl rounded-2xl bg-slate-900/90 px-5 py-3 text-center text-[clamp(1rem,0.8vh+0.8vw,1.35rem)] font-medium leading-snug text-white shadow-xl" aria-live="polite">{caption}</p>}
          <button type="button" onClick={toggle} className="pointer-events-auto flex shrink-0 items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-xl">
            {paused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5 fill-current" />}{paused ? t('tour.resume') : t('tour.pause')}
          </button>
<button type="button" onClick={cycleRate} aria-label={t('tour.speed')} title={t('tour.speed')} className="pointer-events-auto shrink-0 rounded-full bg-white px-4 py-2.5 font-mono text-sm font-semibold tabular-nums text-slate-900 shadow-xl">{rate.toFixed(rate === 1.25 ? 2 : 1)}×</button>
        </div>
      )}
    </Ctx.Provider>
  );
}
