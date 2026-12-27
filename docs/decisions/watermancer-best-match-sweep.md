---
name: Watermancer best-match sweep
description: Watermancer can explicitly benchmark all strategy and tolerance combinations before applying the lowest-deviation winner.
---

Watermancer's Find best match action evaluates each matching strategy with strict zero deficit tolerance and permissive per-ion tolerance of 10% of the positive target, then applies the lowest final total deviation.

**Why:** Users wanted a single explicit way to compare the available strategies instead of manually trying combinations, while keeping normal edits predictable and preserving the existing chemistry solver.

**How to apply:** Keep the sweep synchronous and opt-in. Preserve selected waters, salts, hydration forms, overshoot ceilings, and manual salt additions. Break ties deterministically in favor of matched status, strict tolerance, the current strategy, then the established strategy order.

The Precision Auto-match card is collapsed by default (owner's request, 2026-12-25: "a collapsed feature instead of it being in your face"). Closed, it is one row: the title, the Matched / Partial / Ready status and a chevron. Open, it shows Find the best match first, then Guide the match; it opens itself when a recommended match is waiting for review. The intro text, the "Advanced engine" badge and the Active plan / Water volume / Active salts tiles were dropped.

**Automatic on pick (owner, 2026-12-27):** picking a recipe that has only ion targets (no saved waters or salts to bring back) runs Find the best match by itself. It uses the waters already added and may change their volumes; with no water added it uses salts only. It always chooses from every salt on show (like the All button), so salts left ticked by the last recipe don't limit it, and it leaves only the salts it doses ticked. A quick second pick drops the search still running for the first. A recipe that brings its own salts or waters is restored as saved and not matched. The manual Find the best match button still keeps the user's salt ticks as they are.
