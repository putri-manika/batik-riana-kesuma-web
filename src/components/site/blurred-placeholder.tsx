import {useEffect, useRef, useState} from 'react';
import {cn} from '@/lib/glaze/utils';

const SCAN_MS = 500;
const CHAR_SETTLE_MS = 500;
const ROTATION_MS = 3400;
const INCOMING_OFFSET = 10_000;
const JOINED_SCRIPTS = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Nko}\p{Script=Mongolian}\p{Script=Mandaic}\p{M}]/u;

function splitChars(text: string) {
  return JOINED_SCRIPTS.test(text) ? [text] : text.split('');
}

function measureTextWidth(container: HTMLElement, toOffset: (x: number) => number) {
  let maxRight = 0;
  container.querySelectorAll('[data-char-index]').forEach(el => {
    const {left, right} = el.getBoundingClientRect();
    maxRight = Math.max(maxRight, toOffset(left), toOffset(right));
  });
  return maxRight || container.offsetWidth;
}

type CycleState = {
  index: number;
  scanning: boolean;
  flipped: Set<number>;
};

const EMPTY_SET = new Set<number>();

function PlaceholderTrack({
  placeholders,
  focusedLabel,
  open,
  paused,
  className,
}: {
  placeholders: readonly string[];
  focusedLabel: string;
  open: boolean;
  paused: boolean;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<CycleState>({index: 0, scanning: false, flipped: EMPTY_SET});
  const canRotate = placeholders.length >= 2;
  const active = canRotate && !open && !paused;

  useEffect(() => {
    if (!active || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let cancelled = false;
    let waitTimer: ReturnType<typeof setTimeout> | null = null;
    let settleTimer: ReturnType<typeof setTimeout> | null = null;
    let rafId: number | null = null;

    const runScan = (startTime: number) => {
      const tick = () => {
        if (cancelled) return;
        const el = containerRef.current;
        if (!el) return;
        const progress = Math.min((performance.now() - startTime) / SCAN_MS, 1);
        const {left, right} = el.getBoundingClientRect();
        const rtl = getComputedStyle(el).direction === 'rtl';
        const toOffset = (x: number) => (rtl ? right - x : x - left);
        const scanX = progress * measureTextWidth(el, toOffset);

        const hit = new Set<number>();
        el.querySelectorAll('[data-layer="current"] [data-char-index]').forEach(node => {
          const idx = Number(node.getAttribute('data-char-index'));
          const r = node.getBoundingClientRect();
          if (scanX >= toOffset(r.left + r.width / 2)) hit.add(idx);
        });
        el.querySelectorAll('[data-layer="incoming"] [data-char-index]').forEach(node => {
          const idx = Number(node.getAttribute('data-char-index'));
          const r = node.getBoundingClientRect();
          if (scanX >= toOffset(r.left + r.width / 2)) hit.add(idx + INCOMING_OFFSET);
        });

        setState(prev => {
          if (!prev.scanning) return prev;
          if (hit.size <= prev.flipped.size) {
            let same = true;
            for (const k of hit) if (!prev.flipped.has(k)) { same = false; break; }
            if (same) return prev;
          }
          return {...prev, flipped: new Set([...prev.flipped, ...hit])};
        });

        if (progress < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          settleTimer = setTimeout(() => {
            if (cancelled) return;
            setState(prev => ({
              index: (prev.index + 1) % placeholders.length,
              scanning: false,
              flipped: EMPTY_SET,
            }));
            scheduleNext();
          }, CHAR_SETTLE_MS);
        }
      };
      rafId = requestAnimationFrame(tick);
    };

    const scheduleNext = () => {
      waitTimer = setTimeout(() => {
        if (cancelled) return;
        if (document.hidden) {
          scheduleNext();
          return;
        }
        setState(prev => ({...prev, scanning: true, flipped: EMPTY_SET}));
        rafId = requestAnimationFrame(() => {
          if (!cancelled) runScan(performance.now());
        });
      }, ROTATION_MS);
    };

    scheduleNext();

    return () => {
      cancelled = true;
      if (waitTimer !== null) clearTimeout(waitTimer);
      if (settleTimer !== null) clearTimeout(settleTimer);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [active, placeholders.length]);

  const scanning = active && state.scanning;
  const flipped = scanning ? state.flipped : EMPTY_SET;
  const currentText = placeholders[state.index % placeholders.length] ?? '';
  const nextText = scanning ? (placeholders[(state.index + 1) % placeholders.length] ?? null) : null;

  return <span
    aria-hidden
    className={cn('pointer-events-none absolute inset-0 flex items-center overflow-x-clip text-text-3', className)}
  >
    <span
      data-placeholder-layer="closed"
      data-state={open ? 'hidden' : 'visible'}
      className="search-hint-closed absolute inset-0 flex items-center"
    >
      <div ref={containerRef} className="relative size-full">
        <div
          data-layer="current"
          data-scanning={scanning ? '' : undefined}
          className="search-hint-layer absolute inset-0 flex items-center whitespace-nowrap"
        >
          <span dir="auto" className="inline-flex items-center">
            {splitChars(currentText).map((ch, idx) => <span key={`c-${idx}`} data-char-index={idx} className="relative inline-block">
              <span className="search-hint-char" data-flipped={flipped.has(idx) ? '' : undefined}>
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            </span>)}
          </span>
        </div>
        {nextText && <div
          data-layer="incoming"
          data-scanning=""
          className="search-hint-layer absolute inset-0 flex items-center whitespace-nowrap"
        >
          <span dir="auto" className="inline-flex items-center">
            {splitChars(nextText).map((ch, idx) => <span key={`i-${idx}`} data-char-index={idx} className="relative inline-block">
              <span className="search-hint-char" data-flipped={flipped.has(idx + INCOMING_OFFSET) ? '' : undefined}>
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            </span>)}
          </span>
        </div>}
      </div>
    </span>
    <span
      data-placeholder-layer="open"
      data-state={open ? 'visible' : 'hidden'}
      className="search-hint-open truncate"
    >
      {focusedLabel}
    </span>
  </span>;
}

export function BlurredSearchPlaceholder({
  placeholders,
  focusedLabel,
  open,
  paused = false,
  className,
}: {
  placeholders: readonly string[];
  focusedLabel: string;
  open: boolean;
  paused?: boolean;
  className?: string;
}) {
  return <PlaceholderTrack
    key={placeholders.join('\0')}
    placeholders={placeholders}
    focusedLabel={focusedLabel}
    open={open}
    paused={paused}
    className={className}
  />;
}
