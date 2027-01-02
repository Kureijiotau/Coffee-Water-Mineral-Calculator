---
name: Base water final mixture
description: Keep base salt recipe metrics separate from final configured-water mixture metrics.
---

The calculator should present two distinct models: the base recipe uses the original salt targets only; the final mixture uses configured base/addition water plus suggested salt targets, with water occupying part of the final batch and RO/distilled water supplying the remainder.

**Why:** Adding mineral-water TDS on top of the full salt recipe overstated the result and did not represent what the user actually mixes.

**How to apply:** Keep GH, KH, and TDS cards for the original salt recipe unchanged. Only the separate final-mixture cards, recipe steps, and final-water warnings should use adjusted salts plus diluted configured-water ions.

**Phone (owner, 2027-01-02):** the phone view no longer cuts back by default. There a mineral water is part of the recipe: the salts go in as written, on top of the water, and purified water makes up the rest (the way Watermancer mixes), and a bigger batch takes more of the water. The "Water covers the recipe" switch in its Water section turns the cut-back above back on. Recipes remember it (`sourceWaters.waterCoversSalts`): older saves without it were made with it on; shared recipe files and cards without it open with it off, because their salts and waters already make the water they carry. The full site is unchanged. See `phone-view.md`.

The suggested magnesium-source control has three modes: Original recipe, Chlorides preferred, and Sulfates preferred. Original preserves the recipe's magnesium-salt split after water coverage; preference modes bias toward the selected source without discarding the other original form when both were present.

**Why:** Recipes may intentionally use both magnesium salts, so an exclusive one-salt swap changes the recipe more than necessary.

**How to apply:** Treat the preference as a soft allocation choice, not a sort-only toggle or an exclusive replacement. Keep the selected row hydration forms for displayed weighing amounts.

Bicarbonate is a hard ceiling in the final mixture: source-water bicarbonate plus NaHCO₃/KHCO₃ contributions must not exceed the original recipe bicarbonate target. If source water alone exceeds that target, the calculator must recommend no bicarbonate salts and clearly tell the user to change the water amount or source.

**Why:** Bicarbonate directly controls KH and acidity buffering; unlike unavoidable chloride or sulfate co-ions, extra bicarbonate is not acceptable for a target recipe.

**How to apply:** After all source-water and magnesium-preference adjustments, scale the combined bicarbonate-salt contribution down to the remaining bicarbonate budget while preserving the NaHCO₃/KHCO₃ ratio. Flag source-water-only excess separately.

All user-facing dosing surfaces must consume the same final target map: selected hydration form plus source-water-adjusted salt targets when configured water is present. This includes tables, simple Brewer cards, concentrate stocks, recipe steps, and text Brew Guide exports.

**Why:** Divergent dosing paths can show or export original salt amounts while the final-mixture model correctly recommends reduced amounts, creating unsafe preparation instructions.

**How to apply:** Centralize the effective dosing targets and always resolve each salt's form from the active recipe row, with a safe fallback only for missing/invalid row data.