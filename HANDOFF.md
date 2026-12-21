# Handoff

Read this before starting; update it before stopping or switching between Claude Code and Codex. Keep it short and current: replace old entries, don't pile them up. The rules for switching are in `AGENTS.md`.

**Last updated** 2026-12-21 by Codex

## Where things stand

- On `dev`, b378613 adds a pinned phone toolbar, a section and workspace menu, and fixes for narrow recipe and salt controls. 30a93e1 adds [website installation, offline use and one-tap updates](docs/decisions/installable-web-app.md), and fixes two navigation checks. Both changes await the owner's review. Production `main` is still aadc98a.
- Local checks passed for types, unused code, 842 unit tests, the mobile and relevant browser tests and all four built-site PWA cases. The first mobile GitHub run flagged the mode help ID and Asami glyph. Both are corrected and passed locally. Check [latest dev checks](https://github.com/Kureijiotau/Coffee-Water-Mineral-Calculator/actions?query=branch%3Adev) before shipping. Wait for a new "ship" instruction.
- Use `pnpm run test:pwa` inside the calculator with `PLAYWRIGHT_CHROMIUM_EXECUTABLE` set to the installed Chrome executable. For hands-on review use the built site on a separate localhost port or the [dev preview](https://coffee-water-mineral-calculator-git-dev-crazydesu.vercel.app/), which requires Vercel sign-in. No physical Android or iOS installation was tested.

## Open, waiting on the owner

- Credit name for Daily driver (now "Watermancer signature recipe").
- Daily driver's Evian figures: keep the community numbers (no chloride) or switch to the label.

## Ideas for later

- Taste cup bars as draggable sliders that re-dose the chosen salts, built on the tuned model.
- An app-wide default base water with some minerals instead of zero.

## Known issues

- The Windows desktop build opens to a blank window.
