import { useI18n } from '../i18n';

export function LangSwitch({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useI18n();
  return (
    <div className={`inline-flex rounded-md border p-0.5 text-xs font-semibold ${dark ? 'border-ink-line' : ''}`} role="group" aria-label="Language">
      {(['pt', 'en'] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`rounded px-2 py-1 ${lang === l ? 'bg-primary text-white' : dark ? 'text-ink-mute hover:text-ink-text' : 'text-muted-foreground'}`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
