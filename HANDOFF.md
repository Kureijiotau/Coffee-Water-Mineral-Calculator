# Handoff

Read this before starting; update it before stopping or switching between Claude Code and Codex. Keep it short and current: replace old entries, don't pile them up. The rules for switching are in `AGENTS.md`.

**Last updated** 2026-12-26 by Claude Code (owner is switching to ChatGPT/Codex)

## Where things stand

- Shipped to main and www.watermancer.quest on 2026-12-26 at 7c20aae (dev only adds this handoff note). That ship carried:
  - Sweep 1 (63ed18d): grading colors and icons, one-decimal readings, wrapping ion chips with fill bars, folded salts, faster community waters, duplicate-water catching, a hidden label scan, a lighter taste cup and about 8,000 lines of dead code removed.
  - Sweep 2 (this commit), from the "Watermancer sweep 2" brief:
    - Watermancer opens with no target until one is picked.
    - The small taste cup is a detailed still picture, redrawn when the water changes.
    - The dissolving limit counts a hydrate's crystal water.
    - Picking a recipe responds faster.
    - Remaining two-decimal spots show one decimal; the pinned strip's GH, KH and TDS are 11 px.
    - On-screen explanations are trimmed.
    - Esc closes every dialog.
  - See `docs/decisions/sweep-picks-2026-12.md` (both sweeps) and the notes it links.
  - Taste feedback and startup animation (built in Codex, committed by Claude Code on 2026-12-26):
    - A gold "Submit your recipe" button (after Strength in Watermancer, after Reset in Brewer and Alchemist) sends a private tasting report: the verified recipe, six intensities and the taste cup's prediction. See `docs/decisions/taste-feedback.md`.
    - **Pending:** `lib/db/migrations/0003_taste_feedback.sql` is not applied yet. Until it is applied on the Neon dev branch, hosted submissions fail. It goes on production separately at release.
    - The painted hand with floating ions opens the app and settles into the header logo. See `docs/decisions/startup-animation.md`.
- Checks on the latest dev commit, run locally: 866 unit tests, check:unused-live, root typecheck and the full Playwright suite all pass.
- Main and www.watermancer.quest are at the post-brew recipe steps release (shipped 2026-12-24).

## Open, waiting on the owner

- Credit name for Daily driver (now "Watermancer signature recipe").
- Daily driver's Evian figures: keep the community numbers (no chloride) or switch to the label.

## Ideas for later

- Taste cup bars as draggable sliders that re-dose the chosen salts, built on the tuned model.
- An app-wide default base water with some minerals instead of zero.

## Known issues

- The Windows desktop build opens to a blank window.
