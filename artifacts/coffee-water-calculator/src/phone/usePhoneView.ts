import { useSyncExternalStore } from 'react';

// Phones get the phone studio; anyone can still open the full site from it, and that choice is kept on
// the device. `?view=phone` / `?view=full` in the address forces either view (handy on a computer).
const PREFERENCE_KEY = 'watermancer.phone-view.v1';
const PHONE_QUERY = '(max-width: 767px)';

type Snapshot = { phoneScreen: boolean; wantsFull: boolean; forced: 'phone' | 'full' | null };

const listeners = new Set<() => void>();
let snapshot: Snapshot | null = null;

const readForced = (): Snapshot['forced'] => {
  try {
    const view = new URLSearchParams(window.location.search).get('view');
    return view === 'phone' || view === 'full' ? view : null;
  } catch {
    return null;
  }
};

const readWantsFull = () => {
  try {
    return localStorage.getItem(PREFERENCE_KEY) === 'full';
  } catch {
    return false;
  }
};

const SERVER_SNAPSHOT: Snapshot = { phoneScreen: false, wantsFull: false, forced: null };

const read = (): Snapshot => (typeof window === 'undefined' ? SERVER_SNAPSHOT : {
  phoneScreen: typeof window.matchMedia === 'function' && window.matchMedia(PHONE_QUERY).matches,
  wantsFull: readWantsFull(),
  forced: readForced(),
});

const refresh = () => {
  const next = read();
  if (snapshot && next.phoneScreen === snapshot.phoneScreen && next.wantsFull === snapshot.wantsFull && next.forced === snapshot.forced) return;
  snapshot = next;
  listeners.forEach(listener => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  const media = typeof window.matchMedia === 'function' ? window.matchMedia(PHONE_QUERY) : null;
  media?.addEventListener('change', refresh);
  window.addEventListener('storage', refresh);
  return () => {
    listeners.delete(listener);
    media?.removeEventListener('change', refresh);
    window.removeEventListener('storage', refresh);
  };
};

const getSnapshot = () => {
  if (!snapshot) snapshot = read();
  return snapshot;
};

/** Switches between the phone studio and the full site, and remembers the choice on this device. */
export function choosePhoneView(view: 'phone' | 'full') {
  try {
    if (view === 'full') localStorage.setItem(PREFERENCE_KEY, 'full');
    else localStorage.removeItem(PREFERENCE_KEY);
  } catch {
    // Without storage the choice lasts until the page reloads.
  }
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('view')) {
      url.searchParams.delete('view');
      window.history.replaceState(window.history.state, '', url);
    }
  } catch {
    // The address stays as it is.
  }
  snapshot = { ...getSnapshot(), wantsFull: view === 'full', forced: null };
  listeners.forEach(listener => listener());
  window.scrollTo({ top: 0 });
}

export function usePhoneView() {
  const { phoneScreen, wantsFull, forced } = useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT);
  const active = forced ? forced === 'phone' : phoneScreen && !wantsFull;
  return {
    /** The phone studio is showing. */
    active,
    /** A phone-sized screen showing the full site by choice: offer the way back. */
    canReturn: !active && phoneScreen && forced !== 'full',
  };
}
