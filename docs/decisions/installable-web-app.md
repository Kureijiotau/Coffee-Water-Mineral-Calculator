---
name: Installable web app
description: Install Watermancer from the website, keep the calculator available offline and let each open tab choose when to update.
---

Watermancer is a progressive web app. The owner chose direct installation from the site and a one-tap update prompt on 2026-12-21. There is no separate store release or paid update service.

- The Install button uses the browser's install prompt when available and shows browser instructions otherwise. The installed app opens in its own window.
- The first visit needs a connection. The hosted build saves the interface, calculators, workers, guides and images after page load. Local recipes and preferences use the same device storage as the website. Clearing site data also clears the offline copy.
- Only public site files are cached. Community waters, label scanning and other server requests need a connection. The [picture reader](any-recipe-import.md) stays on demand. A successful first use online caches its files for later offline use.
- Each release gets a cache based on the build contents. Only a fully prepared release can offer Update. Later leaves the current session open. A prepared release takes over right away (owner, 2027-01-02), so reopening or refreshing the site opens it; pages already open keep running their release, whose files stay cached, until they update.
- Update saves the current calculator session in the tab, activates the new version and reloads that tab. Other open tabs decide when to reload. Keep the session format compatible and include any new unsaved editor fields that should carry over.
- The phone view updates by itself (owner, 2027-01-02): it has no header button, so it saves the session and reloads as soon as a release is ready, showing "Updating…". Phone pages from before then could not update at all, so on a phone the worker asks each open page whether it updates itself and reloads the ones that don't answer (their unsaved edits are lost once). Remove that part of `pwa/worker.js` once those releases are gone.
- Use HTTPS or a separate localhost preview port to try a built version. Development and Electron builds do not register the worker. Run `pnpm run test:pwa` in the calculator project to check installation, offline use, failed releases and updates.
