---
name: Watermancer target source persistence
description: Remember the last selected Watermancer ion target source across refreshes.
---

Persist the Watermancer target-source selector independently from chemistry settings, restoring the last valid source on startup. With nothing saved, Watermancer opens with **no target** (`'none'`) until the user picks or types one; a deleted saved source, a deleted recipe and Reset also fall back to no target (owner's pick, sweep 2, 2026-12-26).

**Why:** Refreshing the app should not silently switch the user's selected target profile back to the default.

**How to apply:** Save changes with the existing debounced local-storage persistence pattern; validate saved-profile IDs when the saved profile catalog loads.

**No target:** the picker reads "Choose a recipe"; ion cards say "No target" in grey; the pinned strip shows plain readings with no /target numbers, fill bars or over-target red (the Mixer strip does the same when it has no target); the review card drops its target column and total deviation; Find the best match is disabled and reads "Pick a target first". A user who still has `safe-profile` stored keeps it.
