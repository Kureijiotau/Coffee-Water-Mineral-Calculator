# Handoff

Read this before starting; update it before stopping or switching between Claude Code and Codex. Keep it short and current: replace old entries, don't pile them up. The rules for switching are in `AGENTS.md`.

**Last updated** 2026-12-23 by Claude Code

## Where things stand

- Shipped mobile navigation and the [installable web app](docs/decisions/installable-web-app.md) to production on main at f7114b1 after [checks passed](https://github.com/Kureijiotau/Coffee-Water-Mineral-Calculator/actions/runs/50715999935). Both Vercel production deployments succeeded.
- A fresh signed-out Chrome profile opened https://www.watermancer.quest/ directly, found the Install button with no manifest or installation errors, and reopened the calculator offline. Physical Android and iOS installation remains untested.
- On dev, not shipped: the DIY single-salt card now shows Each drop adds for sodium and potassium chloride, in mg of salt per drop; ppm per drop is limited to salts that add GH or KH (`docs/decisions/diy-spreadsheet-concentrate.md`). Run pnpm run test:pwa in the calculator with PLAYWRIGHT_CHROMIUM_EXECUTABLE pointing to Chrome to test updates locally.

## Open, waiting on the owner

- Credit name for Daily driver (now "Watermancer signature recipe").
- Daily driver's Evian figures: keep the community numbers (no chloride) or switch to the label.

## Ideas for later

- Taste cup bars as draggable sliders that re-dose the chosen salts, built on the tuned model.
- An app-wide default base water with some minerals instead of zero.

## Known issues

- The Windows desktop build opens to a blank window.
