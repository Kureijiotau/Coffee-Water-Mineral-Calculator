# Handoff

Read this before starting; update it before stopping or switching between Claude Code and Codex. Keep it short and current: replace old entries, don't pile them up. The rules for switching are in `AGENTS.md`.

**Last updated** 2026-12-23 by Claude Code

## Where things stand

- Earlier: mobile navigation and the [installable web app](docs/decisions/installable-web-app.md) shipped at f7114b1.
- A fresh signed-out Chrome profile opened https://www.watermancer.quest/ directly, found the Install button with no manifest or installation errors, and reopened the calculator offline. Physical Android and iOS installation remains untested.
- Shipping now (dev → main, 2026-12-24), owner-approved on the local server: Post-brew recipe steps. The recipe steps' Brewing water / Post-brew switch gives the recipe per cup: weigh the brewed coffee, then add the mineral waters (g), salts (mg) or the matching My bottles bottle (g and whole drops). See `docs/decisions/post-brew-recipe-steps.md`. Also: water is a deep blue on the light analysis cards.
  - Idea from testing: salts under one drop (KCl is 0.46 mg in a 220 g Daily driver cup with 1 mg-per-drop bottles) could be flagged with what one drop gives.
- Shipped to production on main at 88fec7a (2026-12-23) after [checks passed](https://github.com/Kureijiotau/Coffee-Water-Mineral-Calculator/actions/runs/51256861315); both Vercel production deployments are ready and www.watermancer.quest serves the new build. Owner-approved on the local server first:
  - Every DIY single salt and form shows the full Each drop adds box. For NaCl and KCl, ppm counts Na or K, since they add no GH or KH.
  - ppm per drop and mg of salt per drop each keep their own number across salts, saved on the device (`diySingleSaltDropTargets`; not in account sync yet). See `docs/decisions/diy-spreadsheet-concentrate.md`.
  - Make steps show bold amounts and the water amount.
  - "water" has its own pale glacier color app-wide (`docs/decisions/water-color.md`).

## Open, waiting on the owner

- Credit name for Daily driver (now "Watermancer signature recipe").
- Daily driver's Evian figures: keep the community numbers (no chloride) or switch to the label.

## Ideas for later

- Taste cup bars as draggable sliders that re-dose the chosen salts, built on the tuned model.
- An app-wide default base water with some minerals instead of zero.

## Known issues

- The Windows desktop build opens to a blank window.
