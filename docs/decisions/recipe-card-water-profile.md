---
name: Recipe-card water profile
description: The Mineral analysis panel on every recipe card, and on the saved card picture, is dark with one bar per ion and a GH | GH:KH | KH strip.
---

Every recipe card (Brewer, Alchemist, Watermancer, Lotus) shows the water with `MineralAnalysisLabel` in `src/calculatorShared.tsx`, and the saved card picture draws the same panel in `renderAnalysisSection` in `src/waterRecipeImage.ts`. The owner picked this design from sketches on 2027-01-01 ("B2" with the "P3c" strip):

- Dark like the rest of the site (slate card), not the old pale "nutrition label".
- Header: "Mineral analysis", the recipe name, and TDS large on the right.
- Cations, then anions, then other modeled and supplemental ions when present. Each row: full name, the formula in the ion's color, the value in mg/L, and a bar underneath. Bars are drawn against the largest reading on the card, so proportions show without reading numbers.
- At the bottom, one strip: GH on a warm half (calcium to magnesium colors), the GH:KH ratio in a dark middle, KH on a teal half (bicarbonate's color). Small words: "hardness", "buffer", and "GH and KH in mg/L as CaCO₃".

The recipe steps match it (owner, 2027-01-01): step cards in the same slate style, rows separated by thin lines instead of colored boxes, amounts in bold white, salt names in their salt color. The shared classes are the `STEP_*` constants in `src/calculatorShared.tsx`, used by the Brewer/Alchemist/Watermancer steps and the Lotus steps. The saved card picture uses the same slate colors for its steps.

**Why:** The owner wanted the panel to fit the site's theme and to read at a glance on a phone, with full ion names beside the symbols.

**How to apply:** Change the panel, the steps and the picture together. The picture's look never affects import: the data inside the PNG and the QR are read first, and the words on the new card were checked to read back (e2e "reads our own card by its words…"). Keep the ion rows as "name formula value mg/L" on one line so the on-device reader keeps working.
