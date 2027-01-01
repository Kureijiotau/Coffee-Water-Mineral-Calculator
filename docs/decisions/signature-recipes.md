---
name: Signature recipes
description: The owner's own recipes ship as a small group in the Watermancer picker, with a folded About note, not a guide or tab.
---

The owner's own recipes (first: Daily driver) live in `src/signatureRecipes.ts` and show as a "Watermancer signature" group at the top of the Watermancer target picker. Picking one fills in the whole water: its bottled water with the amount, and each salt pinned at the weight the owner uses, so the final mix matches the recipe card. A folded "About" note under the picker holds the owner's description and dialing notes, the master concentrate (salts in grams, steps, and how much of each goes into a litre), and "Open in Concentrates", which opens an all-in-one bottle of the owner's size and strength. Agreed with the owner on 2026-12-18.

**Why:** The owner wanted their recipe built in at a smaller scale than a guide or a tab. The concentrate is the way they make it often, but it is optional: the recipe works from weighed salts straight away.

**How to apply:** Keep the owner's weights exact (salt targets are written from the weighed form, and a unit test ties the concentrate grams to them). List signature recipes in Watermancer only: Alchemist reads a recipe's salts as the whole finished water and trims them for what the bottled water brings, which would change the owner's weights. Keep them out of the Concentrates recipe list for the same reason (they need their bottled water too); the About note's button opens them there instead. Daily driver uses the Evian figures it was dialed with, which list no chloride.

**Saved concentrate in the recipe steps (2026-12-18):** For a signature recipe, when My bottles holds a concentrate with exactly the recipe's salts in the same proportions (each ion within 3%, nothing else, no silica), section 2 of the recipe steps and the recipe card end with "Or, instead of the salts" and that bottle's dose for the batch, in grams and in drops from its saved drop weight. The dry salts stay listed above it. The owner asked for this on Daily driver only for now; other recipes may get it later.

**Phone view (2027-01-01):** not listed on the phone yet. The phone runs Alchemist, which would trim the owner's weights for what Evian brings, so Daily driver would come out different. The owner asked for it there; left out until we agree how (for example pinned salts on the phone, or opening it in Watermancer on the full site).
