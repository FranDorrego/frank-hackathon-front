import { BatteryMedium, Camera, CheckCheck, CheckCircle2, ChevronLeft, FileDown, Mic, Phone, SendHorizontal, ShieldCheck, Signal, Upload } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { ChatItem, Story } from '../../data/story';
import { RichText } from '../RichText';

/** Presentational product mock-ups shared by the landing and the video stage. No live data. */

/** Colours of the messaging look, shared with the live demo and the landing bubbles. */
export const MSG = {
  wall: 'bg-[#ece5dd]',
  mine: 'rounded-br-sm bg-[#d7f8c8] text-slate-900',
  theirs: 'rounded-bl-sm bg-white text-slate-900',
  bar: 'bg-[#1f7a66] text-white',
};

/** A phone showing the conversation as the client sees it in their messaging app (WhatsApp channel). */
export function PhoneChat({
  story, items, typing = false, draft, className = '', style, label, channel = 'WhatsApp',
}: {
  story: Story; items: ChatItem[]; typing?: boolean; draft?: string; className?: string; style?: CSSProperties; label: string; channel?: string;
}) {
  const shown = items.filter((it) => it.role !== 'tool');
  return (
    <div className={`paper flex flex-col overflow-hidden rounded-[34px] border-[7px] border-slate-900 bg-slate-900 shadow-2xl ${className}`} style={style}>
      <div className={`flex items-center justify-between px-5 pb-1 pt-1.5 text-[10.5px] font-semibold ${MSG.bar}`}>
        <span>08:52</span>
        <span className="rounded-full bg-white/20 px-2 py-px">{channel}</span>
        <span className="flex items-center gap-1"><Signal className="h-3 w-3" /><BatteryMedium className="h-3.5 w-3.5" /></span>
      </div>
      <div className={`flex items-center gap-2.5 px-3 py-2.5 ${MSG.bar}`}>
        <ChevronLeft className="h-5 w-5 shrink-0 opacity-90" />
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20"><ShieldCheck className="h-5 w-5" /></span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[13.5px] font-semibold">{label}</p>
          <p className="truncate text-[11px] opacity-85">online</p>
        </div>
        <Phone className="ml-auto h-4 w-4 shrink-0 opacity-90" />
      </div>
      <div className={`flex min-h-0 flex-1 flex-col justify-end gap-1.5 overflow-hidden px-2.5 py-3 ${MSG.wall}`}>
        {shown.map((it, i) => <Bubble key={i} item={it} />)}
        {typing && (
          <div className="flex justify-start">
            <div className="flex gap-1 rounded-2xl rounded-bl-sm bg-white px-3 py-2.5 shadow-sm">
              {[0, 1, 2].map((d) => <span key={d} className="h-1.5 w-1.5 rounded-full bg-slate-400" />)}
            </div>
          </div>
        )}
      </div>
      <div className={`flex items-center gap-2 px-2.5 py-2 ${MSG.wall}`}>
        <div className="flex min-h-[36px] flex-1 items-center gap-2 rounded-full bg-white px-3 py-2 text-[12.5px] leading-tight text-slate-900 shadow-sm">
          <span className="flex-1">{draft || <span className="text-slate-400">{story.first}…</span>}</span>
          <Camera className="h-4 w-4 shrink-0 text-slate-400" />
        </div>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${MSG.bar}`}>{draft ? <SendHorizontal className="h-4 w-4" /> : <Mic className="h-4 w-4" />}</span>
      </div>
    </div>
  );
}

export function Bubble({ item, small = false }: { item: ChatItem; small?: boolean }) {
  if (item.role === 'tool') return null;
  if (item.role === 'upload')
    return (
      <div className="flex justify-start">
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-[12px] font-semibold text-[#1f7a66] shadow-sm">
          <Upload className="h-3.5 w-3.5" /> {item.text}
        </span>
      </div>
    );
  if (item.role === 'photos')
    return (
      <div className="flex justify-end gap-1.5">
        {[0, 1].map((n) => (
          <div key={n} className="rounded-xl bg-[#d7f8c8] p-1 shadow-sm">
            <div className="flex h-14 w-20 items-end rounded-lg bg-gradient-to-br from-slate-400 to-slate-600 p-1.5">
              <span className="rounded bg-black/40 px-1 font-mono text-[9px] text-white">IMG_{n + 1}.jpg</span>
            </div>
          </div>
        ))}
      </div>
    );
  const mine = item.role === 'client';
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`relative rounded-2xl px-3 py-1.5 text-[12.5px] leading-snug shadow-sm ${small ? 'max-w-[92%]' : 'max-w-[86%]'} ${mine ? MSG.mine : MSG.theirs}`}>
        {item.role === 'card' ? (
          <p className="flex items-start gap-1.5 font-semibold"><CheckCircle2 className="mt-px h-4 w-4 shrink-0 text-emerald-600" />{item.text}</p>
        ) : (
          <RichText text={item.text} />
        )}
        {mine && <CheckCheck className="float-right ml-2 mt-1 h-3.5 w-3.5 text-sky-500" />}
      </div>
    </div>
  );
}

/** The advisor's view of one case. `shown` limits how many collected fields are filled in. */
export function CaseSheet({
  story, shown, labels, ready = true, compact = false, footer = true, className = '', style, children,
}: {
  story: Story; shown?: number; compact?: boolean; footer?: boolean; ready?: boolean; className?: string; style?: CSSProperties; children?: ReactNode;
  labels: { status: string; pending: string; collected: string; clause: string; summary: string; pdf: string; json: string; client: string };
}) {
  const n = shown ?? story.fields.length;
  return (
    <div className={`overflow-hidden rounded-2xl border bg-card text-foreground shadow-xl ${className}`} style={style}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-5 py-3.5">
        <span className="font-mono text-sm font-semibold">{story.caseRef}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ready ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning'}`}>
          {ready ? labels.status : labels.pending}
        </span>
        <span className="ml-auto text-xs text-muted-foreground">{!compact && <>{labels.client}: </>}<strong className="text-foreground">{story.client}</strong>{!compact && <> · {story.policy}</>}</span>
      </div>
      <div className={`grid gap-x-6 gap-y-0 px-5 py-3 ${compact ? '' : 'sm:grid-cols-2'}`}>
        {(compact ? story.fields.filter((_, i) => [1, 2, 3, 4, 6, 11].includes(i)) : story.fields).map(([label, value], i) => (
          <div key={label} className="flex items-baseline justify-between gap-3 border-b border-dashed py-2 text-[13px] last:border-0">
            <span className="shrink-0 text-muted-foreground">{label}</span>
            <span className={`text-right font-medium ${i < n ? '' : 'text-muted-foreground/40'}`}>{i < n ? value : '—'}</span>
          </div>
        ))}
      </div>
      {n >= story.fields.length - 1 && (
        <div className="border-t bg-muted/50 px-5 py-3">
          <p className="mb-1 text-xs font-semibold text-muted-foreground">{labels.clause}</p>
          <p className="text-[13px] leading-snug">
            <span className="mr-1.5 rounded bg-primary/10 px-1.5 py-px font-mono text-[11px] font-semibold text-primary">{story.clause.ref}</span>
            {story.clause.text}
          </p>
        </div>
      )}
      {ready && !compact && footer && (
        <div className="flex items-center gap-3 border-t px-5 py-3">
          <p className="mr-auto max-w-[62ch] text-[13px] leading-snug text-muted-foreground"><strong className="text-foreground">{labels.summary}.</strong> {story.summary}</p>
          <span className="flex shrink-0 gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold"><FileDown className="h-3.5 w-3.5" />{labels.pdf}</span>
            <span className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold"><FileDown className="h-3.5 w-3.5" />{labels.json}</span>
          </span>
        </div>
      )}
      {children}
    </div>
  );
}

/** A question/answer block with a cited source, as shown in the advisor panel. */
export function AskMock({ title, q, a, source, className = '' }: { title: string; q: string; a?: string; source?: string; className?: string }) {
  return (
    <div className={`rounded-xl border bg-card p-4 text-foreground ${className}`}>
      <p className="mb-2 text-xs font-semibold text-muted-foreground">{title}</p>
      <p className="rounded-lg bg-muted px-3 py-2 text-[13px]">{q || ' '}</p>
      {a && (
        <p className="mt-2 text-[13px] leading-snug">
          {a}
          {source && <span className="ml-1.5 rounded bg-primary/10 px-1.5 py-px font-mono text-[11px] font-semibold text-primary">{source}</span>}
        </p>
      )}
    </div>
  );
}
