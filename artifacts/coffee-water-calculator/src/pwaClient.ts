import { cancelUpdate } from './updateSession';

type InstallPrompt = Event & { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> };
type Update = ServiceWorker | 'reload';
interface Status {
  installed: boolean;
  offline: boolean;
  ready: boolean;
  update: Update | null;
  dismissed: boolean;
  applying: boolean;
  problem: string;
}

export const enabled = import.meta.env.PROD && import.meta.env.BASE_URL === '/'
  && typeof window !== 'undefined' && window.isSecureContext && 'serviceWorker' in navigator;

let status: Status = {
  installed: false, offline: false, ready: false, update: null, dismissed: false, applying: false, problem: '',
};
let prompt: InstallPrompt | undefined;
const subscribers = new Set<() => void>();
export function subscribe(callback: () => void) {
  subscribers.add(callback);
  return () => { subscribers.delete(callback); };
}
export const getStatus = () => status;
function setStatus(change: Partial<Status>) {
  status = { ...status, ...change };
  subscribers.forEach(notify => notify());
}

export async function install() {
  const offer = prompt;
  if (!offer) return false;
  prompt = undefined;
  try {
    const result = await offer.prompt();
    if (result?.outcome === 'accepted') setStatus({ installed: true });
    return true;
  } catch {
    return false;
  }
}

export function deferUpdate() {
  setStatus({ dismissed: true });
}

let timeout: number | undefined;
export function applyUpdate(save: () => void) {
  const update = status.update;
  if (!update || status.applying) return;
  try {
    save();
  } catch {
    setStatus({ problem: 'Couldn’t save your work. Update paused.', dismissed: false });
    return;
  }
  setStatus({ applying: true, problem: '', dismissed: false });
  if (update === 'reload' || update.state === 'activated') {
    window.location.reload();
    return;
  }
  const failed = () => {
    cancelUpdate();
    setStatus({ applying: false, problem: 'Update paused. Try again.' });
  };
  try {
    update.postMessage('apply-update');
    timeout = window.setTimeout(failed, 15000);
  } catch {
    failed();
  }
}

function watch(registration: ServiceWorkerRegistration) {
  const checkWaiting = () => {
    if (registration.waiting && registration.active && status.update !== registration.waiting) {
      setStatus({ update: registration.waiting, dismissed: false, problem: '' });
    }
  };
  const watchInstall = () => {
    const worker = registration.installing;
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed') checkWaiting();
    });
  };
  registration.addEventListener('updatefound', watchInstall);
  watchInstall();
  checkWaiting();
}

function start() {
  const workers = navigator.serviceWorker;
  const standalone = window.matchMedia('(display-mode: standalone)');
  const isInstalled = () => standalone.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  setStatus({ installed: isInstalled(), offline: !navigator.onLine, ready: Boolean(workers.controller) });
  standalone.addEventListener('change', () => setStatus({ installed: isInstalled() }));
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    prompt = event as InstallPrompt;
  });
  window.addEventListener('appinstalled', () => {
    prompt = undefined;
    setStatus({ installed: true });
  });

  // Tells the worker this page shows its own update (it reloads older phone pages).
  workers.addEventListener('message', event => {
    if (event.data === 'updates-itself?') event.ports[0]?.postMessage(true);
  });
  workers.startMessages();

  // The first claim enables offline access. Only the tab that chose Update reloads.
  workers.addEventListener('controllerchange', () => {
    if (!workers.controller) return;
    if (status.applying) {
      window.clearTimeout(timeout);
      window.location.reload();
    } else if (status.ready) {
      setStatus({ update: 'reload', dismissed: false });
    } else {
      setStatus({ ready: true });
    }
  });

  let registration: ServiceWorkerRegistration | undefined;
  let checking = false;
  let lastCheck = 0;
  const check = async (force = false) => {
    if (checking || !navigator.onLine || document.hidden) return;
    if (!force && Date.now() - lastCheck < 60_000) return;
    lastCheck = Date.now();
    checking = true;
    try {
      if (!registration) {
        registration = await workers.register('/sw.js', { updateViaCache: 'none' });
        watch(registration);
        if (!registration.installing && registration.active) await registration.update();
      } else {
        await registration.update();
      }
    } catch {
      // A network failure leaves the working version in place.
    } finally {
      checking = false;
    }
  };
  window.addEventListener('offline', () => setStatus({ offline: true }));
  window.addEventListener('online', () => { setStatus({ offline: false }); void check(true); });
  document.addEventListener('visibilitychange', () => void check());
  window.setInterval(() => void check(), 60 * 60_000);
  if (document.readyState === 'complete') void check();
  else window.addEventListener('load', () => void check(), { once: true });
}

if (enabled) start();
