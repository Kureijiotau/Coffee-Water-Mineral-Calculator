---
name: Mixer mixes ready-made solutions
description: The Mixer only combines finished waters, recipes and concentrate bottles by amount; no dry salts, no solver, no auto-scaling.
---

The Mixer is for mixing solutions the user already has. A mix is a finished amount (mL, L or gal, 1 L on first visit) plus rows, in this order on the page: mineral waters (saved, built-in, community or typed readings), recipes poured from a jug (picker recipes and saved Mixer blends), and concentrate bottles from My bottles. Each row is `name − amount +`: liquids step by 10 mL, 0.01 L or 0.01 gal; bottles step by one drop or 0.1 g, and the unit label switches drops and grams without changing the dose. Whatever is left is topped up with 0 TDS water, and bottle grams count toward the total at 1 g ≈ 1 mL.

The Mixer never adds dry salts and never solves for amounts. When the pours exceed the finished amount it says "X over" in red and disables Save and the recipe card; it does not scale anything down. An optional "aim for" target only reports how close the mix is and what is still needed or over.

**Why:** The owner asked for the tab to stay a solution mixer ("it's literally for mixing solutions") and to be held to that. Salt tuning and solving already live in the Calculator and Concentrates; repeating them here made the tab hard to use.

**How to apply:** Reject Mixer features that add salts, pick amounts for the user, or rescale pours. Bottles are saved, renamed and deleted only in Concentrates (My bottles); the Mixer only picks from the shelf and links to Concentrates when it is empty. A bottle without a measured drop weight uses the default and says so.

Saved blends keep a snapshot of every row, appear in the Recipe picker under "Saved Mixer blends", and replace a blend of the same name (case ignored). Blends from the old two-water Mixer convert to rows the first time saved blends load; their old readings and salt amounts are kept so pouring them still gives the same water. The mix in progress is remembered on the device; Reset gives 1 L with no rows and no target, with Undo.

**Why:** The owner said losing a half-built mix would be worse than having to start over, and Reset already covers starting over.

The recipe card is the standard card, with the final readings and the target's closeness. Like the other recipe cards, it lists the 0 TDS top-up first among the waters to pour ("RO / distilled water · Add purified water" with its amount), then the mineral waters and recipes, then the bottle doses; there is no separate top-up step. Its PNG embeds the whole mix: importing a Mixer card restores every row, and any other recipe file is added as one recipe row.

Bottles are saved with the green "Save to My bottles" button under each bottle in Mix brewing water. Each saved bottle keeps the dropper tip and how its drop weight was found (`calibration`): drops of the bottle itself weighed, the tip weighed with water, or the usual drop for the tip. The save area, My bottles, the Mixer's bottle rows and picker, and the recipe card all show it. When drops are a guess they say so and point out that gram doses don't depend on the drop. If a saved bottle's drop changes later (its drops get weighed, or the tip is calibrated), the save area says it has a different drop weight and offers Update (keeps the name) or Save as a new bottle. The same mix from the other tip counts as a separate bottle. Bottles saved before this say "dropper tip not recorded".

**Why:** The owner asked to keep how a bottle was calibrated where it matters for dosing later. A dose in drops is only right with the dropper that was weighed.

Mixer rows follow later changes to their bottle in My bottles (by shelf id, 2026-12-28): a row dosed in drops keeps its drop count and its grams follow the new drop weight; a row dosed in grams keeps its grams. Doses show to 0.001 g and drop weights to 0.0001 g.

Saved blends sync with the account inside the Concentrates record (`diyConcentrateInputs.mixerBlends`), next to My bottles, and merge one blend at a time with deletion markers.

**Why:** Like coffee grades and My bottles, this avoids a new database column, so shipping needs no production migration.

**How to apply:** Read blend dates into ISO form (`toISOString`); the server parses them as dates and returns them that way, so every device holds the same text.
