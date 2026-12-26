import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Draws its children only once they scroll near the screen, so opening a long view stays quick
 * (owner's pick, 2026-12-25: opening Watermancer froze a phone for about 0.7 s).
 * If the person doesn't scroll, the children still arrive after a short quiet pause, so jump
 * links, tours and find-in-page always have them.
 */
export function DeferUntilNear({
  children,
  enabled = true,
  className,
  placeholderHeight = 800,
  idleDelayMs = 1500,
}: {
  children: ReactNode;
  /** When false the children draw at once; each time it turns on, they wait again. */
  enabled?: boolean;
  /** Classes the stand-in needs to sit in the same place (for example a flex `order-*`). */
  className?: string;
  placeholderHeight?: number;
  idleDelayMs?: number;
}) {
  const [shown, setShown] = useState(false);
  const placeholderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!enabled) setShown(false);
  }, [enabled]);

  useEffect(() => {
    if (shown || !enabled) return;
    const placeholder = placeholderRef.current;
    if (!placeholder || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    const reveal = () => setShown(true);
    const observer = new IntersectionObserver(
      entries => { if (entries.some(entry => entry.isIntersecting)) reveal(); },
      { rootMargin: '600px 0px' },
    );
    observer.observe(placeholder);
    let idleHandle: number | null = null;
    const timer = window.setTimeout(() => {
      idleHandle = typeof window.requestIdleCallback === 'function'
        ? window.requestIdleCallback(reveal, { timeout: 2000 })
        : window.setTimeout(reveal, 0);
    }, idleDelayMs);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      if (idleHandle !== null) {
        if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idleHandle);
        else window.clearTimeout(idleHandle);
      }
    };
  }, [shown, enabled, idleDelayMs]);

  if (shown || !enabled) return <>{children}</>;
  return <div ref={placeholderRef} aria-hidden="true" className={className} style={{ minHeight: placeholderHeight }} />;
}
