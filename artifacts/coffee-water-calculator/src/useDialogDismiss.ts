import { useEffect, useRef } from 'react';

/**
 * Makes a pop-up behave like the app's other dialogs (owner's pick, sweep 2, 2026-12-26): Esc closes it, focus
 * moves into it when it opens, and goes back to whatever had focus when it closes. Put the returned ref on the
 * dialog panel and give the panel tabIndex={-1}.
 */
export function useDialogDismiss<T extends HTMLElement>(open: boolean, onClose: () => void) {
  const ref = useRef<T>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ref.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      closeRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [open]);
  return ref;
}
