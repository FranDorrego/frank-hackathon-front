import { Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';

/**
 * The story film as a full-screen slide. Language follows the page; it starts when the slide is
 * on screen and pauses when it leaves. Browsers may refuse sound without a click: then it starts
 * muted and offers a button. Reads public/videos/manifest.json: {"film-pt": 100, "v": "..."}.
 */
/** The film plays slightly faster than it was rendered, to keep the story moving. */
const FILM_RATE = 1.25;

/** Chapters of the film (seconds of film time) and the one idea to keep from each scene. */
const CHAPTERS: { at: number; pt: string; en: string }[] = [
  { at: 0, pt: 'O acidente', en: 'The accident' },
  { at: 22, pt: 'O problema', en: 'The problem' },
  { at: 34, pt: 'A conversa', en: 'The conversation' },
  { at: 62, pt: 'O painel', en: 'The panel' },
  { at: 80, pt: 'Isolamento', en: 'Isolation' },
];
const IDEAS: { at: number; pt: string; en: string }[] = [
  { at: 0, pt: '8h40, Porto. Um toque no trânsito.', en: '8:40, Porto. A bump in traffic.' },
  { at: 11, pt: 'A mediadora está ocupada, com três sinistros em mãos.', en: 'The advisor is busy, with three claims on her hands.' },
  { at: 22, pt: 'Hoje, os dados chegam aos bocados, durante dias.', en: 'Today, the details arrive in pieces, over days.' },
  { at: 34, pt: 'Com o assistente: resposta na hora, com a apólice do próprio cliente.', en: 'With the assistant: an answer right away, from the client\'s own policy.' },
  { at: 56, pt: 'Processo criado em minutos.', en: 'Case created within minutes.' },
  { at: 62, pt: 'A mediadora recebe tudo pronto e é ela quem decide.', en: 'The advisor gets it all ready, and she decides.' },
  { at: 80, pt: 'Um RAG por cliente. Cada passo do agente fica registado.', en: 'One RAG per client. Every step of the agent is logged.' },
  { at: 91.5, pt: 'Menos recolha de dados, mais aconselhamento.', en: 'Less data collecting, more advising.' },
];
const current = <T extends { at: number }>(list: T[], t: number) => list.reduce((best, x, i) => (t >= x.at ? i : best), 0);

export function FilmSlide({ active, tour = false, paused = false, rate = 1, onEnded }: { active: boolean; tour?: boolean; paused?: boolean; rate?: number; onEnded?: () => void }) {
  const { t, lang } = useI18n();
  const [manifest, setManifest] = useState<Record<string, number | string> | null>(null);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    fetch('/videos/manifest.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : {}))
      .then(setManifest)
      .catch(() => setManifest({}));
  }, []);
  const key = `film-${lang}`;
  const ready = !!manifest?.[key];
  const q = manifest?.v ? `?v=${manifest.v}` : '';
  useEffect(() => {
    const v = ref.current;
    if (!v || !ready) return;
    if (!active) { v.pause(); return; }
    if (tour) v.currentTime = 0;
    v.muted = false;
    v.volume = 1;
    v.playbackRate = FILM_RATE * (tour ? rate : 1);
    v.play().then(() => setMuted(false)).catch(() => {
      v.muted = true;
      setMuted(true);
      v.play().catch(() => undefined);
    });
  }, [active, ready, key, tour]);
  useEffect(() => {
    const v = ref.current;
    if (!v || !active || !tour) return;
    if (paused) v.pause(); else if (v.paused && v.currentTime > 0) v.play().catch(() => undefined);
  }, [paused, active, tour]);
  useEffect(() => { const v = ref.current; if (v && tour) v.playbackRate = FILM_RATE * rate; }, [rate, tour]);
  if (manifest && !ready) return <p className="flex h-full items-center justify-center text-muted-foreground">{t('videos.soon')}</p>;
  return (
    <div className="relative flex h-full items-center justify-center px-2 pb-3 pt-[8.5rem] sm:px-6">
      {ready && (
        <div className="pointer-events-none absolute inset-x-0 top-[4.25rem] flex flex-col items-center gap-1.5 px-3">
          <ol className="flex max-w-full flex-wrap justify-center gap-1 rounded-full bg-white/90 p-1 shadow-sm">
            {CHAPTERS.map((c, i) => {
              const on = current(CHAPTERS, time) === i;
              const end = CHAPTERS[i + 1]?.at ?? 100;
              return (
                <li key={c.at} className={`relative overflow-hidden rounded-full px-3 py-1 text-[13px] font-semibold transition-colors duration-300 ${on ? 'bg-primary text-white' : time >= end ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {on && <span className="absolute inset-y-0 left-0 bg-white/25" style={{ width: `${Math.min(100, ((time - c.at) / (end - c.at)) * 100)}%` }} />}
                  <span className="relative">{i + 1} · {lang === 'en' ? c.en : c.pt}</span>
                </li>
              );
            })}
          </ol>
          <p key={current(IDEAS, time)} className="tour-caption max-w-[92vw] text-center font-display text-[clamp(1rem,0.7vh+0.9vw,1.5rem)] font-semibold leading-tight text-slate-900">{lang === 'en' ? IDEAS[current(IDEAS, time)].en : IDEAS[current(IDEAS, time)].pt}</p>
        </div>
      )}
      {ready && (
        <video key={key + q} ref={ref} controls playsInline preload="metadata" poster={`/videos/${key}.jpg${q}`} onEnded={onEnded} onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} onPlay={(e) => { e.currentTarget.playbackRate = FILM_RATE * (tour ? rate : 1); }} className="film-blend h-auto max-h-full w-full max-w-[1920px] object-contain" style={{ aspectRatio: '16 / 9' }}>
          <source src={`/videos/${key}.mp4${q}`} type="video/mp4" />
        </video>
      )}
      {muted && active && (
        <button type="button" onClick={() => { const v = ref.current; if (v) { v.muted = false; setMuted(false); v.play().catch(() => undefined); } }}
          className="absolute left-1/2 top-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-lg">
          <Volume2 className="h-4 w-4" /> {t('watch.sound')}
        </button>
      )}
    </div>
  );
}
