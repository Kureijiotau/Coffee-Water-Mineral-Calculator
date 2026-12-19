# Handoff

Read this before starting; update it before stopping or switching between Claude Code and Codex. Keep it short and current: replace old entries, don't pile them up. The rules for switching are in `AGENTS.md`.

**Last updated:** 2026-12-19 by Codex

## Where things stand

- Shipped `dev` to `main` at aadc98a on 2026-12-19 after [GitHub checks passed](https://github.com/Kureijiotau/Coffee-Water-Mineral-Calculator/actions/runs/50449556899). Both Vercel production deployments succeeded.
- [Watermancer](https://www.watermancer.quest/) now says “How this water may taste” and highlights “A rough guide” beneath the taste bars. The [taste model](docs/decisions/taste-cup.md) is unchanged.
- All three taste cup browser tests passed in guest sessions on production. Local Chrome works with `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.
- Only this handoff is ahead of `main`. No unshipped app changes. Check GitHub Actions on the latest `dev` commit and wait for the owner's shipping instruction before the next release.

## Open, waiting on the owner

- Credit name for Daily driver (now "Watermancer signature recipe").
- Daily driver's Evian figures: keep the community numbers (no chloride) or switch to the label.

## Ideas for later

- Taste cup bars as draggable sliders that re-dose the chosen salts, built on the tuned model.
- An app-wide default base water with some minerals instead of zero.

## Known issues

- The Windows desktop build opens to a blank window.
