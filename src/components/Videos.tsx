import { useEffect, useState } from 'react';
import { useI18n, type Lang } from '../i18n';

/** The story film. Reads public/videos/manifest.json: {"film-pt": 100, "film-en": 100} (seconds). */
export function Videos() {
  const { t, lang } = useI18n();
  const [vlang, setVlang] = useState<Lang>(lang);
  const [available, setAvailable] = useState<Record<string, number> | null>(null);
  useEffect(() => setVlang(lang), [lang]);
  useEffect(() => {
    fetch('/videos/manifest.json')
      .then((r) => (r.ok ? r.json() : {}))
      .then(setAvailable)
      .catch(() => setAvailable({}));
  }, []);
  const key = `film-${vlang}`;
  if (!available) return null;
  if (!available[key]) return <p className="text-muted-foreground">{t('videos.soon')}</p>;
  return (
    <div className="mx-auto max-w-5xl">
      <div className="overflow-hidden rounded-2xl border bg-card shadow-xl">
        <video key={key} controls playsInline preload="metadata" className="aspect-video w-full" poster={`/videos/${key}.jpg`}>
          <source src={`/videos/${key}.mp4`} type="video/mp4" />
        </video>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border p-1" role="group" aria-label="Video language">
          {(['pt', 'en'] as Lang[]).map((l) => (
            <button key={l} type="button" onClick={() => setVlang(l)} aria-pressed={vlang === l}
              className={`rounded-md px-3 py-1 text-sm font-medium ${vlang === l ? 'bg-primary text-white' : 'text-muted-foreground'}`}>
              {l === 'pt' ? 'Português' : 'English'}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{t('watch.note')}</p>
      </div>
    </div>
  );
}
