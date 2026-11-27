import { Camera, CheckCircle2, FileDown, Search, ShieldCheck } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { ChatItem, Story } from '../../data/story';
import { RichText } from '../RichText';

/** Presentational product mock-ups shared by the landing and the video stage. No live data. */

export function PhoneChat({
  story, items, typing = false, draft, className = '', style, label,
}: {
  story: Story; items: ChatItem[]; typing?: boolean; draft?: string; className?: string; style?: CSSProperties; label: string;
}) {
  return (
    <div className={`flex flex-col overflow-hidden rounded-[28px] border border-ink-line bg-ink-soft shadow-2xl ${className}`} style={style}>
      <div className="flex items-center gap-3 border-b border-ink-line px-4 py-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/20 text-sky-300"><ShieldCheck className="h-5 w-5" /></span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold text-ink-text">{label}</p>
          <p className="truncate text-[11px] text-ink-mute">{story.client} · {story.policy}</p>
        </div>
        <span className="ml-auto h-2 w-2 rounded-full bg-logo-green" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-end gap-2 overflow-hidden px-3 py-3">
        {items.map((it, i) => <Bubble key={i} item={it} />)}
        {typing && (
          <div className="flex justify-start">
            <div className="flex gap-1 rounded-2xl rounded-bl-sm bg-ink px-3 py-2.5">
              {[0, 1, 2].map((d) => <span key={d} className="h-1.5 w-1.5 rounded-full bg-ink-mute" />)}
            </div>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 border-t border-ink-line px-3 py-2.5">
        <Camera className="h-4 w-4 shrink-0 text-ink-mute" />
        <div className="min-h-[34px] flex-1 rounded-full bg-ink px-3 py-2 text-[12.5px] leading-tight text-ink-text">
          {draft || <span className="text-ink-mute">…</span>}
        </div>
      </div>
    </div>
  );
}

function Bubble({ item }: { item: ChatItem }) {
  if (item.role === 'card')
    return (
      <div className="flex items-center gap-2 rounded-xl border border-success/50 bg-success/15 px-3 py-2 text-[12.5px] font-semibold text-ink-text">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-logo-green" /> {item.text}
      </div>
    );
  if (item.role === 'tool')
    return (
      <div className="flex justify-start">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-ink-line px-2 py-1 font-mono text-[10.5px] text-ink-mute">
          <Search className="h-3 w-3" /> {item.text}
        </span>
      </div>
    );
  if (item.role === 'photos')
    return (
      <div className="flex justify-end gap-1.5">
        {[0, 1].map((n) => (
          <div key={n} className="flex h-14 w-20 items-end rounded-xl bg-gradient-to-br from-slate-500 to-slate-700 p-1.5">
            <span className="rounded bg-black/40 px-1 font-mono text-[9px] text-white">IMG_{n + 1}.jpg</span>
          </div>
        ))}
      </div>
    );
  const mine = item.role === 'client';
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[86%] rounded-2xl px-3 py-2 text-[12.5px] leading-snug ${mine ? 'rounded-br-sm bg-primary text-white' : 'rounded-bl-sm bg-ink text-ink-text'}`}>
        <RichText text={item.text} />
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
        {(compact ? story.fields.filter((_, i) => [1, 2, 3, 6, 7, 9].includes(i)) : story.fields).map(([label, value], i) => (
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
