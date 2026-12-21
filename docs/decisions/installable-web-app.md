---
name: Installable web app
description: Install Watermancer from the website, keep the calculator available offline and let each open tab choose when to update.
---

Watermancer is a progressive web app. The owner chose direct installation from the site and a one-tap update prompt on 2026-12-21. There is no separate store release or paid update service.

- The Install button uses the browser's install prompt when available and shows browser instructions otherwise. The installed app opens in its own window.
- The first visit needs a connection. The hosted build saves the interface, calculators, workers, guides and images after page load. Local recipes and preferences use the same device storage as the website. Clearing site data also clears the offline copy.
- Only public site files are cached. Community waters, label scanning and other server requests need a connection. The [picture reader](any-recipe-import.md) stays on demand. A successful first use online caches its files for later offline use.
- Each release gets a cache based on the build contents. Only a fully prepared release can offer Update. Later leaves the current session open. If all old windows close, the browser can activate a waiting release on the next launch.
- Update saves the current calculator session in the tab, activates the new version and reloads that tab. Other open tabs decide when to reload. Keep the session format compatible and include any new unsaved editor fields that should carry over.
- Use HTTPS or a separate localhost preview port to try a built version. Development and Electron builds do not register the worker. Run `pnpm run test:pwa` in the calculator project to check installation, offline use, failed releases and updates.
