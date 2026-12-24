---
name: Post-brew recipe steps
description: Recipe steps can switch to post-brew, per cup - brew with RO or distilled water, then add the recipe's waters and minerals to the brewed coffee.
---

The recipe steps (the dialog behind "Open recipe steps", in every calculator mode) have a Brewing water / Post-brew switch. Post-brew is for brewing with RO or distilled water and adding the recipe's minerals to the brewed coffee instead:

1. Brew with RO / distilled water, and weigh the brewed coffee (default 220 g, about what 250 g of water and 15 g of coffee leave).
2. Add to the cup: each mineral water in grams, each salt in mg, or the matching bottle from My bottles in grams and whole drops, from the bottle's saved drop weight. With Brewer concentrate dosing it is the stock in mL and drops.
3. Stir and taste.

The coffee takes the place of the recipe's purified (0 TDS) water, so every pour scales by coffee ÷ purified water (`postBrewScale` in `src/postBrewCup.ts`). The finished cup then holds the recipe's proportions exactly, the added waters included: Daily driver for 250 g of coffee is 8.80 g Evian and 0.26 g of master concentrate (250/966 of each). When whole drops land more than 10% from the dose, the step says how far and suggests weighing. The switch and the coffee weight are kept on the device. A recipe with no purified water (all bottled water) has no switch. Save Recipe Image saves the post-brew card while Post-brew is on (`…-post-brew.WATER.png`); the embedded recipe stays the same.

**Why:** The owner wanted to drink a recipe without making the water: brew with distilled water and mineralize the cup. Asked whether the Mixer should work out the amounts, they kept the Mixer's rule (it never solves for amounts; see [Mixer mixes ready-made solutions](mixer-ready-made-solutions.md)) and chose the recipe steps, where the app already works out amounts (2026-12-24).

**How to apply:** Keep the cup's basis the brewed coffee, never the brew water: the grounds keep about twice their weight. Added after brewing, minerals change body, sweetness and acidity but not extraction; the help tip says so, and nothing should claim the cup tastes the same as brewing with the recipe. Do not show a TDS check for the cup: a meter in coffee reads the coffee.
