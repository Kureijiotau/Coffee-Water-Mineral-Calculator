// A short "What's new" card, shown once after an update to people who used the app before (a first visit is
// all new anyway, so it only marks the notes seen). The phone's More menu can open it again.
import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { WHATS_NEW, WHATS_NEW_SEEN_KEY, whatsNewOnOpen, type WhatsNewRelease } from './whatsNewNotes';
import { isGuidedTourOpen } from './guidedTour';

const OPEN_EVENT = 'watermancer:whats-new';

// Read as the app loads, before it saves anything this visit, so a first visit can be told from a return.
const keysAtStart = (() => {
  try {
    return Object.keys(window.localStorage);
  } catch {
    return [];
  }
})();

function readSeen(): string | null {
  try {
    return window.localStorage.getItem(WHATS_NEW_SEEN_KEY);
  } catch {
    return null;
  }
}

function markSeen(id: string) {
  try {
    window.localStorage.setItem(WHATS_NEW_SEEN_KEY, id);
  } catch {
    // Private browsing can refuse storage; the card may then show again next visit.
  }
}

// The id is the ship date, with -2 for a second ship that day.
const releaseDate = (id: string) =>
  new Date(`${id.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });

/** Opens What's new from anywhere (the phone's More menu). */
export function showWhatsNew() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function WhatsNew() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [releases, setReleases] = useState<WhatsNewRelease[]>([]);

  useEffect(() => {
    const plan = whatsNewOnOpen(readSeen(), keysAtStart);
    if (plan.markSeen) markSeen(plan.markSeen);
    if (plan.show.length === 0) return;
    // Let the opening animation land in the header first, and any tour finish: a tour that opens for this
    // visit goes first, then the card.
    let timer = 0;
    const busy = () => Boolean(document.getElementById('boot-splash')) || isGuidedTourOpen();
    const wait = () => {
      timer = busy()
        ? window.setTimeout(wait, 200)
        : window.setTimeout(() => (busy() ? wait() : setReleases(plan.show.slice(0, 3))), 500);
    };
    wait();
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const open = () => setReleases(WHATS_NEW.slice(0, 3));
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  useEffect(() => {
    if (releases.length > 0 && !dialog.current?.open) dialog.current?.showModal();
  }, [releases]);

  const markAllSeen = () => {
    if (WHATS_NEW[0]) markSeen(WHATS_NEW[0].id);
  };
  const finish = () => {
    markAllSeen();
    setReleases([]);
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="whats-new-title"
      data-testid="whats-new"
      onClose={finish}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl shadow-slate-950/70 backdrop:bg-slate-950/75"
    >
      <h2 id="whats-new-title" className="flex items-center gap-2 text-lg font-semibold text-white">
        <Sparkles className="h-5 w-5 text-amber-300" aria-hidden="true" />
        What&apos;s new
      </h2>
      {releases.map(release => (
        <section key={release.id} className="mt-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{releaseDate(release.id)}</p>
          <ul className="mt-2 space-y-2">
            {release.items.map(item => (
              <li key={item} className="flex gap-2.5 text-[15px] leading-snug text-slate-200">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <button
        type="button"
        onClick={() => {
          // Saved at once: the dialog's close event comes a moment later.
          markAllSeen();
          dialog.current?.close();
        }}
        data-testid="whats-new-close"
        className="mt-5 min-h-12 w-full rounded-2xl bg-emerald-500 text-[15px] font-semibold text-slate-950 transition active:bg-emerald-400"
      >
        Got it
      </button>
    </dialog>
  );
}
