import { ChevronDown, ChevronUp, ChevronsUp } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

/**
 * Full-screen slide deck: one section per screen. Moves with the wheel, the arrow keys, space,
 * PageUp/PageDown, Home/End and vertical swipes. A slide whose content is taller than the screen
 * scrolls inside itself first; the deck only moves when that slide is at its edge.
 */
interface DeckCtx { index: number; count: number; active: (id: string) => boolean; go: (target: number | string) => void }
const Ctx = createContext<DeckCtx>({ index: 0, count: 0, active: () => false, go: () => undefined });
export const useDeck = () => useContext(Ctx);

export interface Slide { id: string; node: ReactNode; className?: string }

/** true when `el` (or an ancestor inside the slide) can still scroll in that direction */
function canScroll(el: EventTarget | null, dir: 1 | -1): boolean {
  let n = el as HTMLElement | null;
  while (n && !n.dataset?.slide) {
    if (n.scrollHeight > n.clientHeight + 1) {
      const oy = getComputedStyle(n).overflowY;
      if (oy === 'auto' || oy === 'scroll') {
        if (dir > 0 && n.scrollTop + n.clientHeight < n.scrollHeight - 1) return true;
        if (dir < 0 && n.scrollTop > 0) return true;
      }
    }
    n = n.parentElement;
  }
  if (n && n.scrollHeight > n.clientHeight + 1) {
    if (dir > 0 && n.scrollTop + n.clientHeight < n.scrollHeight - 1) return true;
    if (dir < 0 && n.scrollTop > 0) return true;
  }
  return false;
}

export function Deck({ slides, header, onUserNav }: { slides: Slide[]; header?: ReactNode; onUserNav?: () => void }) {
  const initial = Math.max(0, slides.findIndex((s) => `#${s.id}` === window.location.hash));
  const [index, setIndex] = useState(initial);
  const lock = useRef(0);
  const acc = useRef(0);
  const touch = useRef<{ y: number; target: EventTarget | null } | null>(null);
  const count = slides.length;

  const go = useCallback((target: number | string) => {
    setIndex((cur) => {
      const next = typeof target === 'string' ? slides.findIndex((s) => s.id === target) : target;
      if (next < 0 || next >= slides.length || next === cur) return cur;
      lock.current = Date.now() + 850;
      return next;
    });
  }, [slides]);
  const step = useCallback((dir: 1 | -1) => {
    if (Date.now() < lock.current) return;
    onUserNav?.();
    setIndex((cur) => {
      const next = Math.min(slides.length - 1, Math.max(0, cur + dir));
      if (next !== cur) lock.current = Date.now() + 850;
      return next;
    });
  }, [slides.length, onUserNav]);

  useEffect(() => {
    window.history.replaceState(null, '', index === 0 ? window.location.pathname + window.location.search : `#${slides[index].id}`);
  }, [index, slides]);

  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      if (canScroll(e.target, dir)) { acc.current = 0; return; }
      e.preventDefault();
      acc.current += e.deltaY;
      if (Math.abs(acc.current) > 24) { acc.current = 0; step(dir); }
    };
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable;
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      const control = el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'VIDEO';
      if (e.key === ' ' && control) return;
      const map: Record<string, () => void> = {
        ArrowDown: () => step(1), ArrowRight: () => step(1), PageDown: () => step(1), ' ': () => step(e.shiftKey ? -1 : 1),
        ArrowUp: () => step(-1), ArrowLeft: () => step(-1), PageUp: () => step(-1), Home: () => go(0), End: () => go(count - 1),
      };
      const fn = map[e.key];
      if (fn) { e.preventDefault(); fn(); }
    };
    const onStart = (e: TouchEvent) => { touch.current = { y: e.touches[0].clientY, target: e.target }; };
    const onEnd = (e: TouchEvent) => {
      if (!touch.current) return;
      const dy = touch.current.y - e.changedTouches[0].clientY;
      const dir = dy > 0 ? 1 : -1;
      if (Math.abs(dy) > 60 && !canScroll(touch.current.target, dir)) step(dir);
      touch.current = null;
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchend', onEnd, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchend', onEnd);
    };
  }, [step, go, count]);

  const value = useMemo(() => ({ index, count, active: (id: string) => slides[index]?.id === id, go }), [index, count, slides, go]);
  return (
    <Ctx.Provider value={value}>
      <div className="fixed inset-0 overflow-hidden">
        {header}
        {slides.map((s, i) => (
          <section key={s.id} id={s.id} data-slide="1" aria-hidden={i !== index} {...(i !== index ? { inert: '' } : {})}
            className={`deck-slide absolute inset-0 overflow-y-auto overflow-x-hidden ${s.className ?? ''}`}
            style={{ transform: `translateY(${(i - index) * 100}%)` }}>
            {s.node}
          </section>
        ))}
        <div className="pointer-events-none absolute bottom-4 right-4 z-30 flex items-center gap-1.5">
          <span className="rounded-full bg-white/80 px-2.5 py-1 text-xs font-medium tabular-nums text-slate-600 shadow-sm">{index + 1} / {count}</span>
          <button type="button" aria-label="Previous slide" onClick={() => step(-1)} disabled={index === 0} className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-slate-700 shadow-sm disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
          {index === count - 1 && count > 1 ? (
            <button type="button" aria-label="Back to the first slide" onClick={() => go(0)} className="pointer-events-auto flex h-8 items-center gap-1.5 rounded-full bg-primary px-3.5 text-sm font-semibold text-white shadow-sm"><ChevronsUp className="h-4 w-4" />{document.documentElement.lang === 'en' ? 'Back to top' : 'Voltar ao início'}</button>
          ) : (
  <button type="button" aria-label="Next slide" onClick={() => step(1)} disabled={index === count - 1} className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white shadow-sm disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
          )}
        </div>
      </div>
    </Ctx.Provider>
  );
}
