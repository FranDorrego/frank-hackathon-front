import { QRCodeSVG } from 'qrcode.react';
import { useI18n } from '../i18n';
import { phoneTestUrl, useDemoLive, type LiveChat } from '../lib/demo';

/** One line per conversation arriving from the phones in the room. */
export function LiveChats({ chats, max = 3, dark = false }: { chats: LiveChat[]; max?: number; dark?: boolean }) {
  const { lang } = useI18n();
  const L = (pt: string, en: string) => (lang === 'pt' ? pt : en);
  if (chats.length === 0) return null;
  return (
    <ul className="space-y-1.5">
      {chats.slice(0, max).map((c) => (
        <li key={c.reference} className={`tour-caption flex items-start gap-2 rounded-xl px-2.5 py-1.5 text-left text-[12px] leading-snug ${dark ? 'bg-white/10 text-white' : 'bg-emerald-50 text-slate-800'}`}>
          <span className="relative mt-1 flex h-2 w-2 shrink-0">{c.status === 'intake' && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />}<span className={`relative inline-flex h-2 w-2 rounded-full ${c.status === 'intake' ? 'bg-emerald-500' : 'bg-sky-500'}`} /></span>
          <span className="min-w-0">
            <strong>{c.first_name}</strong> <span className="opacity-60">· {c.status === 'intake' ? L('a conversar', 'chatting') : c.status === 'escalated' ? L('escalado', 'escalated') : L('caso criado', 'case created')} · {c.reference}</span>
            <span className="block truncate opacity-80">{c.last_role === 'client' ? '' : '↩ '}{c.last_text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The small QR that stays in the corner, with the conversations that come in while it is on screen. */
export function QrBadge({ live = true, corner = 'top' }: { live?: boolean; corner?: 'top' | 'bottom' }) {
  const { t } = useI18n();
  const chats = useDemoLive(live);
  const url = phoneTestUrl();
  return (
    <div data-tour="qr" className={`fixed right-3 z-[58] hidden w-[17.5rem] rounded-2xl border bg-white p-2 shadow-xl sm:block xl:right-6 ${corner === 'top' ? 'top-[4.25rem]' : 'bottom-24'}`}>
      <a href={url} target="_blank" rel="noreferrer" aria-label={t('qr.label')} className="flex items-center justify-end gap-3 pl-1">
        <span className="text-right text-[13px] font-semibold leading-tight text-slate-900">{t('qr.label')}<span className="mt-0.5 block text-[11px] font-normal text-slate-500">{t('qr.hint')}</span></span>
        <QRCodeSVG value={url} size={84} marginSize={0} level="M" />
      </a>
      {chats.length > 0 && <div className="mt-2 border-t pt-2"><LiveChats chats={chats} max={2} /></div>}
    </div>
  );
}

/** The QR across the whole screen: the audience's turn. */
export function QrBig({ leaving = false }: { leaving?: boolean }) {
  const { t } = useI18n();
  const chats = useDemoLive(true);
  const url = phoneTestUrl();
  return (
    <div className={`fixed inset-0 z-[55] flex items-center justify-center bg-white/95 p-6 transition-all duration-700 ease-in-out ${leaving ? 'pointer-events-none origin-top-right translate-x-[38%] -translate-y-[38%] scale-[0.12] opacity-0' : 'opacity-100'}`}>
      <div className="grid max-w-5xl items-center gap-10 md:grid-cols-[auto_1fr]">
        <div className="rounded-3xl border-4 border-slate-900 bg-white p-5 shadow-2xl"><QRCodeSVG value={url} size={Math.min(360, Math.round(window.innerHeight * 0.45))} marginSize={0} level="M" /></div>
        <div className="text-slate-900">
          <h2 className="font-display text-[clamp(2rem,3vh+2.4vw,4rem)] font-semibold leading-[1.02] tracking-tight">{t('qr.bigTitle')}</h2>
          <p className="mt-4 max-w-md text-[clamp(1rem,0.8vh+0.8vw,1.35rem)] leading-relaxed text-slate-600">{t('qr.bigLead')}</p>
          <p className="mt-3 font-mono text-sm text-slate-500">{url.replace(/^https?:\/\//, '')}</p>
          <div className="mt-5 max-w-md"><LiveChats chats={chats} max={3} /></div>
        </div>
      </div>
    </div>
  );
}
