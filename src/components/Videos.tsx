import { Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useI18n, type Lang } from '../i18n';

/** Reads public/videos/manifest.json: {"v1-pt": 43, ...} (duration in seconds). Missing files are hidden. */
export function Videos() {
  const { t, lang } = useI18n();
  const [vlang, setVlang] = useState<Lang>(lang);
  const [available, setAvailable] = useState<Record<string, number>>({});
  const [current, setCurrent] = useState('v1');
  const [started, setStarted] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  useEffect(() => setVlang(lang), [lang]);
  useEffect(() => {
    fetch('/videos/manifest.json')
      .then((r) => (r.ok ? r.json() : {}))
      .then(setAvailable)
      .catch(() => setAvailable({}));
  }, []);
  const items = [
    { id: 'v1', title: t('videos.v1') },
    { id: 'v2', title: t('videos.v2') },
    { id: 'v3', title: t('videos.v3') },
  ];
  const key = `${current}-${vlang}`;
  const pick = (id: string) => {
    setCurrent(id);
    setStarted(true);
  };
  useEffect(() => {
    if (started) player.current?.play().catch(() => undefined);
  }, [key, started]);
  if (!Object.keys(available).length) return <p className="text-muted-foreground">{t('videos.soon')}</p>;
  return (
    <div className="grid gap-6 lg:grid-cols-[2.1fr_1fr]">
      <div className="overflow-hidden rounded-2xl border bg-ink shadow-xl">
        <video key={key} ref={player} controls playsInline preload="metadata" className="aspect-video w-full bg-ink" poster={`/videos/${key}.jpg`}
          onPlay={() => setStarted(true)}>
          <source src={`/videos/${key}.mp4`} type="video/mp4" />
        </video>
      </div>
      <div>
        <div className="mb-4 inline-flex rounded-lg border p-1" role="group" aria-label="Video language">
          {(['pt', 'en'] as Lang[]).map((l) => (
            <button key={l} type="button" onClick={() => setVlang(l)} aria-pressed={vlang === l}
              className={`rounded-md px-3 py-1 text-sm font-medium ${vlang === l ? 'bg-primary text-white' : 'text-muted-foreground'}`}>
              {l === 'pt' ? 'Português' : 'English'}
            </button>
          ))}
        </div>
        <ol className="space-y-2">
          {items.map((v, i) => {
            const k = `${v.id}-${vlang}`;
            const active = v.id === current;
            return (
              <li key={k}>
                <button type="button" onClick={() => pick(v.id)} aria-current={active}
                  className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${active ? 'border-primary bg-primary/5' : 'bg-card hover:border-primary/50'}`}>
                  <span className="relative block aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-ink">
                    <img src={`/videos/${k}.jpg`} alt="" className="h-full w-full object-cover" loading="lazy" />
                    <span className="absolute inset-0 flex items-center justify-center"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90"><Play className="h-3.5 w-3.5 fill-ink text-ink" /></span></span>
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-snug">{i + 1}. {v.title}</span>
                    {available[k] ? <span className="text-xs text-muted-foreground">{t('watch.duration', { s: available[k] })}</span> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{t('watch.note')}</p>
      </div>
    </div>
  );
}
