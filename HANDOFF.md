# Handoff

Read this before starting; update it before stopping or switching between Claude Code and Codex. Keep it short and current: replace old entries, don't pile them up. The rules for switching are in `AGENTS.md`.

**Last updated:** 2026-12-19 by Codex

## Where things stand

- Shipped `dev` to `main` at 9604b76 on 2026-12-19 after [GitHub checks passed](https://github.com/Kureijiotau/Coffee-Water-Mineral-Calculator/actions/runs/50444679512). Both Vercel production deployments succeeded.
- Live at [watermancer.quest](https://www.watermancer.quest/). This release includes Daily driver styling, taste cup tuning, dose locks and [automatic batch scaling](docs/decisions/watermancer-batch-volume.md).
- Both Daily driver batch tests passed on production as a guest, including 1 L to 20 L, fractional doses, water edits, locks, zeros and unit switches. Local Chrome works with `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.
- No unshipped app changes. Only this handoff is ahead of `main`. Check the current `dev` run and wait for the owner's shipping instruction before the next release.

## Open, waiting on the owner

- Credit name for Daily driver (now "Watermancer signature recipe").
- Daily driver's Evian figures: keep the community numbers (no chloride) or switch to the label.

## Ideas for later

- Taste cup bars as draggable sliders that re-dose the chosen salts, built on the tuned model.
- An app-wide default base water with some minerals instead of zero.

## Known issues

- The Windows desktop build opens to a blank window.
