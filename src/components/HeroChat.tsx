import { CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { RichText } from './RichText';

/** Decorative, looping intake animation for the hero (not live data). */
export function HeroChat() {
  const { t } = useI18n();
  const steps = [
    { role: 'client', text: t('heroChat.client1') },
    { role: 'agent', text: t('heroChat.agent1') },
    { role: 'client', text: t('heroChat.client2') },
    { role: 'agent', text: t('heroChat.agent2') },
    { role: 'card', text: t('heroChat.created') },
  ];
  const [n, setN] = useState(1);
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setN(steps.length);
      return;
    }
    const id = setInterval(() => setN((v) => (v >= steps.length + 2 ? 1 : v + 1)), 1700);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="w-full max-w-md rounded-2xl border border-ink-line bg-ink-soft/90 p-4 shadow-2xl backdrop-blur" aria-hidden="true">
      <div className="mb-3 flex items-center gap-2 border-b border-ink-line pb-3">
        <span className="h-2.5 w-2.5 rounded-full bg-logo-green" />
        <span className="text-xs text-ink-mute">Assistente de sinistros · online</span>
      </div>
      <div className="flex min-h-[290px] flex-col justify-end gap-2.5">
        {steps.slice(0, Math.min(n, steps.length)).map((s, i) =>
          s.role === 'card' ? (
            <div key={i} className="flex animate-fade-up items-center gap-2 rounded-xl border border-success/50 bg-success/10 px-3 py-2 text-xs font-semibold text-ink-text">
              <CheckCircle2 className="h-4 w-4 text-success" /> {s.text}
            </div>
          ) : (
            <div key={i} className={`flex ${s.role === 'client' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] animate-fade-up rounded-2xl px-3 py-2 text-[13px] leading-snug ${s.role === 'client' ? 'rounded-br-sm bg-primary text-white' : 'rounded-bl-sm bg-ink text-ink-text'}`}>
                <RichText text={s.text} />
              </div>
            </div>
          ),
        )}
      </div>
    </div>
  );
}
