import { PlayCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useI18n, type Lang } from '../i18n';

/** Reads public/videos/manifest.json: {"v1-pt": true, ...}. Missing files show "coming soon". */
export function Videos() {
  const { t, lang } = useI18n();
  const [vlang, setVlang] = useState<Lang>(lang);
  const [available, setAvailable] = useState<Record<string, boolean>>({});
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
  return (
    <div>
      <div className="mb-6 inline-flex rounded-lg border p-1" role="group" aria-label="Video language">
        {(['pt', 'en'] as Lang[]).map((l) => (
          <button key={l} type="button" onClick={() => setVlang(l)} aria-pressed={vlang === l}
            className={`rounded-md px-3 py-1 text-sm font-medium ${vlang === l ? 'bg-primary text-white' : 'text-muted-foreground'}`}>
            {l.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        {items.map((v, i) => {
          const key = `${v.id}-${vlang}`;
          return (
            <figure key={key} className="overflow-hidden rounded-xl border bg-card">
              {available[key] ? (
                <video controls preload="none" className="aspect-video w-full bg-black" poster={`/videos/${v.id}-poster.jpg`}>
                  <source src={`/videos/${key}.mp4`} type="video/mp4" />
                </video>
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 bg-ink text-ink-mute">
                  <PlayCircle className="h-10 w-10" />
                  <span className="text-sm">{t('videos.soon')}</span>
                </div>
              )}
              <figcaption className="p-4 text-sm">
                <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span> <span className="font-semibold">{v.title}</span>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
