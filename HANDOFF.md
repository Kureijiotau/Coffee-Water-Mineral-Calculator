# Handoff

Read this before starting; update it before stopping or switching between Claude Code and Codex. Keep it short and current: replace old entries, don't pile them up. The rules for switching are in `AGENTS.md`.

**Last updated:** 2026-12-19 by Claude Code

## Where things stand

- `main` (live at watermancer.quest) is at d684067, the taste cup.
- `dev` is ahead of `main` with three unshipped commits, all checks green:
  - c077baa: Daily driver's signature look dialed back a little.
  - 185827d: taste cup tuned to the owner's grades of 20 test waters (`docs/decisions/taste-cup.md`).
  - 5383b7f: Watermancer's Adjusted dose label is now a lock button; Find the best match replaces unlocked adjusted doses (`docs/decisions/watermancer-dose-overrides.md`).
- Ship only when the owner says "ship": merge `dev` into `main` (fast-forward) and push.

## Open, waiting on the owner

- Credit name for Daily driver (now "Watermancer signature recipe").
- Daily driver's Evian figures: keep the community numbers (no chloride) or switch to the label.

## Ideas for later

- Taste cup bars as draggable sliders that re-dose the chosen salts, built on the tuned model.
- An app-wide default base water with some minerals instead of zero.

## Known issues

- The Windows desktop build opens to a blank window.
