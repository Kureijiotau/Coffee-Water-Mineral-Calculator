// BUILD is written by the site build. Only known public files can enter this cache.
const prefix = 'watermancer-site-';
const cacheName = prefix + BUILD.version;
const shell = new Set(BUILD.shell);
const reader = new Set(BUILD.reader);

function validAsset(response) {
  // A missing file can be rewritten to the app's HTML with a 200 status.
  return response.ok && !response.redirected && !response.headers.get('content-type')?.includes('text/html');
}

async function installBuild() {
  const existing = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== cacheName);
  const previous = existing.length ? await caches.open(existing.at(-1)) : null;
  const cache = await caches.open(cacheName);
  try {
    await Promise.all(BUILD.shell.map(async path => {
      // Vite's file names change with the content. Keep unchanged photos and
      // chunks local on update, and revalidate the unversioned public files.
      const reused = path.startsWith('/assets/') && previous ? await previous.match(path) : undefined;
      const response = reused ?? await fetch(path, { cache: 'no-cache' });
      const valid = path === '/index.html'
        ? response.ok && !response.redirected && (await response.clone().text()).includes(BUILD.entry)
        : validAsset(response);
      if (!valid) throw new Error('Missing or outdated site file: ' + path);
      await cache.put(path, response);
    }));
    if (previous) {
      // Keep an already-used reader available offline without fetching it on install.
      for (const path of reader) {
        const cached = await previous.match(path);
        if (cached) await cache.put(path, cached).catch(() => {});
      }
    }
  } catch (error) {
    await caches.delete(cacheName);
    throw error;
  }
}

// A new release takes over as soon as it is stored, so reopening or refreshing the site always
// opens it. Open pages keep running until they update (their old files stay cached).
self.addEventListener('install', event => event.waitUntil(installBuild().then(() => self.skipWaiting())));

self.addEventListener('message', event => {
  if (event.data === 'apply-update') event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => event.waitUntil((async () => {
  // A second open tab might still import chunks from the last build.
  const old = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== cacheName);
  if ((await self.clients.matchAll({ includeUncontrolled: true })).length) old.pop();
  await Promise.all(old.map(key => caches.delete(key)));
  await self.clients.claim();
  // After activation: a page's reload is answered only once this worker is active.
  setTimeout(() => { void reloadOldPhonePages(); }, 0);
})()));

// Phone pages from before 2027-01-02 cannot show "Update ready" (their only Update button
// is in the full site's header), so they would keep an old release. Pages that answer
// update themselves; on a phone, reload the ones that don't.
function onPhone() {
  return Boolean(self.navigator.userAgentData?.mobile) || /Mobi|Android|iPhone|iPod/.test(self.navigator.userAgent);
}

function updatesItself(client) {
  return new Promise(resolve => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(false), 1500);
    channel.port1.onmessage = () => { clearTimeout(timer); resolve(true); };
    try {
      client.postMessage('updates-itself?', [channel.port2]);
    } catch {
      clearTimeout(timer);
      resolve(false);
    }
  });
}

async function reloadOldPhonePages() {
  if (!onPhone()) return;
  const pages = await self.clients.matchAll({ type: 'window' });
  await Promise.all(pages.map(async page => {
    if (!(await updatesItself(page))) await page.navigate(page.url).catch(() => {});
  }));
}

async function serve(request, path) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(path);
  if (hit) return hit;
  if (!shell.has(path) && !reader.has(path)) {
    // Only hashed files from this app's previous release can match.
    for (const key of await caches.keys()) {
      if (!key.startsWith(prefix) || key === cacheName) continue;
      const previous = await caches.match(path, { cacheName: key });
      if (previous) return previous;
    }
    return fetch(request);
  }
  const response = await fetch(request);
  if (validAsset(response) && path !== '/index.html') {
    // Storage pressure must not turn a successful network load into a failure.
    await cache.put(path, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html')) {
    // Share links retain their query string in the address bar, never in storage.
    event.respondWith(serve(request, '/index.html'));
  } else if (!url.search && (shell.has(url.pathname) || url.pathname.startsWith('/assets/'))) {
    event.respondWith(serve(request, url.pathname));
  }
});
