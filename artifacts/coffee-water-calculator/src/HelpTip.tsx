import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const SCREEN_EDGE_PX = 8;

export function HelpTip({ testId, label, text, align = 'center' }: { testId: string; label: string; text: string; align?: 'center' | 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // Touch and stylus taps also fire focus and mouseenter, which would keep the tip
  // open after a second tap. For those, only the tap toggle decides.
  const [tapMode, setTapMode] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const visible = open || (!tapMode && (hovered || focused));
  const tooltipId = `${testId}-tooltip`;
  const position = align === 'right' ? 'right-0' : align === 'left' ? 'left-0' : 'left-1/2 -translate-x-1/2';

  useEffect(() => {
    if (!open) return;
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePress);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePress);
  }, [open]);

  // Keep the tip inside the screen on narrow phones.
  useLayoutEffect(() => {
    const tooltip = tooltipRef.current;
    if (!visible || !tooltip) return;
    tooltip.style.translate = '';
    const rect = tooltip.getBoundingClientRect();
    const maxRight = document.documentElement.clientWidth - SCREEN_EDGE_PX;
    const shift = rect.left < SCREEN_EDGE_PX
      ? SCREEN_EDGE_PX - rect.left
      : rect.right > maxRight ? maxRight - rect.right : 0;
    if (shift) tooltip.style.translate = `${Math.round(shift)}px 0`;
  }, [visible]);

  return (
    <span ref={wrapperRef} data-testid={testId} className="pointer-events-auto relative z-20 inline-flex" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <button type="button" aria-label={label} aria-expanded={open} aria-describedby={tooltipId}
        onPointerDown={event => setTapMode(event.pointerType !== 'mouse')}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onClick={() => setOpen(value => !value)}
        onKeyDown={event => { if (event.key === 'Escape') { setOpen(false); setFocused(false); } }}
        className="relative grid h-5 w-5 cursor-help place-items-center rounded-full border border-slate-400/50 bg-slate-950/80 text-[11px] font-bold leading-none text-slate-200 outline-none before:absolute before:-inset-1.5 before:content-[''] hover:border-fuchsia-300/70 hover:text-white focus-visible:ring-2 focus-visible:ring-fuchsia-300">
        <span aria-hidden="true">?</span>
      </button>
      <div ref={tooltipRef} id={tooltipId} role="tooltip" aria-label={label}
        className={`${visible ? 'block' : 'hidden'} pointer-events-auto absolute ${position} top-full z-[60] w-72 max-w-[calc(100vw-1rem)] rounded-lg border border-fuchsia-200/25 bg-slate-950 p-3 text-left text-xs font-normal leading-relaxed text-slate-100 shadow-xl`}>
        {text}
      </div>
    </span>
  );
}
