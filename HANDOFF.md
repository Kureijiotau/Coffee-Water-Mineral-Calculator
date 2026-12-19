# Handoff

Read this before starting; update it before stopping or switching between Claude Code and Codex. Keep it short and current: replace old entries, don't pile them up. The rules for switching are in `AGENTS.md`.

**Last updated:** 2026-12-19 by Codex

## Where things stand

- `main` (live at watermancer.quest) is at d684067, the taste cup.
- `dev` has four unshipped app changes plus the project rules and handoff (629caec):
  - c077baa: Daily driver's signature look dialed back a little.
  - 185827d: taste cup tuned to the owner's grades of 20 test waters (`docs/decisions/taste-cup.md`).
  - 5383b7f: Watermancer's Adjusted dose label is now a lock button; Find the best match replaces unlocked adjusted doses (`docs/decisions/watermancer-dose-overrides.md`).
  - 7d5648b: changing Final batch volume in Watermancer scales the current waters and salt weights, including locked doses. Find the best match remains separate (`docs/decisions/watermancer-batch-volume.md`).
- Local type and unused-code checks, 842 unit tests and 30 targeted desktop/mobile browser tests passed. Used installed Chrome via `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.
- Check GitHub Actions on the latest `dev` commit before shipping. Only merge into `main` and push when the owner says "ship" and checks pass.

## Open, waiting on the owner

- Credit name for Daily driver (now "Watermancer signature recipe").
- Daily driver's Evian figures: keep the community numbers (no chloride) or switch to the label.

## Ideas for later

- Taste cup bars as draggable sliders that re-dose the chosen salts, built on the tuned model.
- An app-wide default base water with some minerals instead of zero.

## Known issues

- The Windows desktop build opens to a blank window.
