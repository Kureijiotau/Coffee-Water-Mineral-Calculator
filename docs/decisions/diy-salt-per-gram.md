---
name: DIY single salt dosed by weight
description: Single-salt bottles can be made at a round mg of anhydrous salt per gram and dosed in grams.
---

The DIY single-salt card has a "Dose by: Drops | Grams" switch. In Grams, the bottle is set by mg of the salt itself (anhydrous) in each gram of the finished bottle, with quick picks of 10, 20 and 50 mg per gram and a free input. 1 g of bottle then adds that many mg of salt, so 1 g in 1 L of brewing water adds about that many mg/L. The mixer takes grams of the bottle (0.1 g steps) and shows the mg of salt added and the rough drop count.

The anhydrous amount is the round one. Hydrated crystals only change what to weigh: 10 mg MgCl₂ per gram in a 100 g bottle is 2.135 g of hexahydrate flakes. The bottle-weight input still sets the batch; the strength per gram stays as chosen.

Presets above 85% of the salt's dissolving limit are disabled and a typed value above it is refused with the limit shown. For a hydrate the limit counts its crystal water, which joins the bottle's water: grams of hydrate per 100 g of added water = 100·S / (100·f − S·(1 − f)), with S the anhydrous limit and f the anhydrous share of the hydrate's mass (Epsom 113 g). The 85% margin applies to the saturated concentration, so it goes inside the formula as 0.85·S: 88.5 g of Epsom (2026-12-28; it was 96 g when the margin was taken off the hydrate grams).. The 85% margin stays (owner's pick, sweep 2, 2026-12-26: bottles are kept in a cabinet, not a cold fridge). Gypsum dissolves to only about 1.4 mg per gram, so it defaults to 1 mg per gram. Grams is offered for every single salt, including NaCl and KCl, which still have no per-drop editor.

**Why:** The owner asked (2026-12-03) for a bottle where "if I dose 1 g, I'd get something like 10 mg" of the salt, made from easy weights. Asked whether the round number should be the weighing or the dose, the owner chose the dose: dosing repeats every brew, while the bottle is made once.

**How to apply:** Store the setting as `saltMgPerStockG` on the group (exclusive with the per-drop pins) and solve strength from it, never from the crystal weight. Keep the per-drop modes unchanged.
