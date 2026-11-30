import { Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';

/**
 * The story film as a full-screen slide. Language follows the page; it starts when the slide is
 * on screen and pauses when it leaves. Browsers may refuse sound without a click: then it starts
 * muted and offers a button. Reads public/videos/manifest.json: {"film-pt": 100, "v": "..."}.
 */
/** The film plays slightly faster than it was rendered, to keep the story moving. */
const FILM_RATE = 1.15;

export function FilmSlide({ active, tour = false, paused = false, rate = 1, onEnded }: { active: boolean; tour?: boolean; paused?: boolean; rate?: number; onEnded?: () => void }) {
  const { t, lang } = useI18n();
  const [manifest, setManifest] = useState<Record<string, number | string> | null>(null);
  const [muted, setMuted] = useState(false);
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
    <div className="relative flex h-full items-center justify-center px-2 pb-3 pt-16 sm:px-6">
      {ready && (
        <video key={key + q} ref={ref} controls playsInline preload="metadata" poster={`/videos/${key}.jpg${q}`} onEnded={onEnded} onPlay={(e) => { e.currentTarget.playbackRate = FILM_RATE * (tour ? rate : 1); }} className="film-blend h-auto max-h-full w-full max-w-[1920px] object-contain" style={{ aspectRatio: '16 / 9' }}>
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
