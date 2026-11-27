import { Fragment } from 'react';

/** Renders agent text: paragraphs, **bold**, and policy clause references like [AUTO-2.2] as chips. */
export function RichText({ text }: { text: string }) {
  const paragraphs = text.split(/\n{2,}/);
  return (
    <div className="prose-chat">
      {paragraphs.map((p, i) => (
        <p key={i} className="whitespace-pre-wrap break-words">
          {renderInline(p)}
        </p>
      ))}
    </div>
  );
}

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[A-Z]{2,6}-\d+(?:\.\d+)?\])/g);
  return parts.map((part, i) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (/^\[[A-Z]{2,6}-\d+(?:\.\d+)?\]$/.test(part))
      return (
        <span key={i} className="mx-0.5 inline-block rounded bg-primary/20 px-1.5 py-px font-mono text-[0.78em] font-semibold text-sky-300">
          {part.slice(1, -1)}
        </span>
      );
    return <Fragment key={i}>{part}</Fragment>;
  });
}
