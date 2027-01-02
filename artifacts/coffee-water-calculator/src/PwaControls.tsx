import { useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Download, RefreshCw, WifiOff } from 'lucide-react';
import { applyUpdate, deferUpdate, enabled, getStatus, install, subscribe } from './pwaClient';

export function PwaControls({ save }: { save: () => void }) {
  const info = useRef<HTMLDialogElement>(null);
  const { installed, offline, update, ready, applying, dismissed, problem } = useSyncExternalStore(subscribe, getStatus, getStatus);
  if (!enabled || (installed && !update && !offline)) return null;

  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const showInfo = () => info.current?.showModal();
  const action = update ? 'Update' : offline ? 'Offline' : 'Install';
  const Icon = update ? RefreshCw : offline ? WifiOff : Download;
  return (
    <>
      <button type="button" className="pwa-action inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-lg border border-cyan-300/30 bg-cyan-300/10 px-2 text-xs font-semibold text-cyan-100 lg:min-h-8"
        aria-label={offline && !update ? 'Offline features' : `${action} Watermancer`} disabled={applying}
        onClick={() => {
          if (update) applyUpdate(save);
          else if (offline) showInfo();
          else void install().then(handled => { if (!handled) showInfo(); });
        }}>
        <Icon className="h-4 w-4 max-[359px]:hidden" />{action}
      </button>
      <dialog ref={info} aria-labelledby="pwa-instructions" className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 backdrop:bg-slate-950/75">
        <h2 id="pwa-instructions" className="text-base font-semibold">{offline ? 'Using Watermancer offline' : 'Install Watermancer'}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          {offline
            ? 'Community waters and label scanning need a connection. Your calculator and locally saved recipes work offline.'
            : apple
              ? 'In Safari, tap Share, then Add to Home Screen. Choose Open as Web App if offered, then tap Add.'
              : 'Open your browser menu and choose Install Watermancer or Add to Home screen. If neither appears, open the site in Chrome or Edge.'}
        </p>
        <p className="mt-3 text-xs text-cyan-200" role="status">{ready ? 'Ready for offline use' : 'Stay online until setup finishes.'}</p>
        <button type="button" onClick={() => info.current?.close()} className="mt-4 min-h-11 w-full rounded-lg bg-cyan-300/10 text-sm font-semibold text-cyan-100">Got it</button>
      </dialog>
      <PwaUpdateBanner save={save} />
    </>
  );
}

/**
 * "Update ready": a new release waits until this is tapped. The phone view has no header
 * button and updates by itself (`auto`), saving the open work first; the banner then only
 * shows "Updating…", or Update again if it failed.
 */
export function PwaUpdateBanner({ save, auto = false }: { save: () => void; auto?: boolean }) {
  const { update, applying, dismissed, problem } = useSyncExternalStore(subscribe, getStatus, getStatus);
  const saveRef = useRef(save);
  saveRef.current = save;
  const updateNow = enabled && auto && Boolean(update) && !applying && !problem;
  useEffect(() => {
    if (updateNow) applyUpdate(() => saveRef.current());
  }, [updateNow]);
  if (!enabled || !update || dismissed) return null;
  return createPortal(
    <aside aria-label="Watermancer update" className="fixed inset-x-3 top-[calc(var(--app-bar-height,0px)+env(safe-area-inset-top)+0.75rem)] z-[48] mx-auto flex max-w-md items-center gap-2 rounded-2xl border border-cyan-300/40 bg-slate-900 p-2 pl-4 shadow-2xl shadow-slate-950/70">
      <span role="status" className="mr-auto text-sm font-semibold text-slate-100">{problem || (applying ? 'Updating…' : 'Update ready')}</span>
      <button type="button" disabled={applying} onClick={deferUpdate} className="min-h-11 rounded-xl px-2 text-sm text-slate-300">Later</button>
      <button type="button" disabled={applying} onClick={() => applyUpdate(save)} className="min-h-11 rounded-xl bg-cyan-300 px-4 text-sm font-semibold text-slate-950">Update</button>
    </aside>,
    document.body,
  );
}
