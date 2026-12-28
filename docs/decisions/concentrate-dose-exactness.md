---
name: Concentrate dose exactness
description: Rules from the 2026-12-28 concentrate math audit, so every bottle and dose lands on its target.
---

The owner asked (2026-12-28) that every concentrate in the app dose exactly what it says: the salt and water a recipe asks for, and the drops or grams it tells you to add, must give the stated mg/L or ppm. These rules came out of that audit.

- **Handoff from a recipe.** Concentrates gets the salts that are actually weighed: with a mineral water in Alchemist, the water-adjusted amounts, and the bottle is named "<recipe> · with <water>". Opening it again with the same salts keeps the bottle and its weighings instead of starting over. With no salts, the Concentrates tab opens the single-salt builder.
- **Bottle dose counts its own water.** A dose of g grams from a bottle holding c mg of target per gram, into L litres, lands on T mg/L when g = T·L ÷ (c − T/1000). Whole drops are offered only when they land within 10% of that; otherwise the step says to weigh it (to 0.001 g).
- **Dose lines.** Grams show to 0.01 g, or 3 decimals below 0.1 g. When whole drops miss the exact dose by more than 10%, the grams to weigh show beside the drop count; under half a drop the line says to weigh the grams.
- **Make steps name the crystal.** When a salt comes in more than one form, the weighing step names it ("2.216 g Magnesium Sulfate · Heptahydrate (Epsom)"). A salt with no form chosen uses its default form, never the anhydrous one.
- **Mixed bottles.** Each salt is checked against 85% of its own dissolving limit. A 1:1 salt (NaHCO₃, KHCO₃, NaCl, KCl) is also checked by ion product, counting the ions every other salt in the bottle adds: sodium from table salt pushes baking soda out (the Solvay effect). Salts with doubly charged ions stay on the per-salt check, because without activity corrections a product would badly overstate their crash-out.
- **Magnesium citrate** has no reliable limit; it gets a precautionary 2 g per 100 g of water and a check-it-dissolves warning.
- **Published recipes** given as GH or KH store salt targets exact to about 0.01 ppm (Kimoi, Terebat), as their cards claim.
- **Direct dose (mg).** In Alchemist with a mineral water, a typed dose is the amount weighed: the recipe target is solved back from it, so the box keeps the typed value.
- **Recipe steps.** Whole mg only from 100 mg up, one decimal from 10 mg, two below; never "0 mg". The verify step gives the modeled total and says a TDS meter, which reads conductivity, can differ.

**Why:** The owner's bottles were not dosing as stated. Each rule above closes one way a dose drifted: wrong salts handed over, the dose's own water ignored, a drop weight from the wrong tip or a guessed density, a hydrate weighed as another form, salt dropping out of solution, or rounding that hid a 10–20% miss.

**How to apply:** Keep these when changing any concentrate, dose line, Make step or recipe step. Owner calls still open: whether chalk or gypsum forming between salts (CaCl₂ with Epsom or bicarbonate) should block a bottle, which overlaps [Conservative concentrate strength](conservative-aio-strength.md); and whether a single-salt "ppm per drop" bottle should keep its own water amount instead of following the Mixer's.
