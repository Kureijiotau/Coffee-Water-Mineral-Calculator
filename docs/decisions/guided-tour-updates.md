---
name: Guided tours show new steps once to returning visitors
description: Steps added to a calculator tour carry addedInUpdate; people who saw the tour before get a short "New in the … tour" with only those steps, once.
---

Each tab has a guided tour that opens on the first visit and can be replayed from its tour button: Brewer, Alchemist, Watermancer and Lotus in the Calculator, one per card in Concentrates, and the Mixer. The Lotus tour (2027-01-01) walks picking a recipe to match, the batch, tip and drops, the readings, and the recipe card. The phone view has its own Recipe and Lotus tours (see `docs/decisions/phone-view.md`). The Mixer tour walks the finished amount, mineral waters, recipes, bottles, the optional target, the readings, saving the blend or card, and importing a recipe card. Every Concentrates route ends on My bottles, where the green "Save to My bottles" button and the dropper calibration are explained.

When a step is added to a calculator tour that people have already seen, the step gets `addedInUpdate: N` (the next number). On their next visit, people whose `watermancer.<mode>-tour.update` is below N see a tour titled "New in the <mode> tour" with only those steps; finishing or skipping it stores N. A first-time visitor sees the full tour, and finishing or skipping that also stores the latest N. The tour button always opens the full tour. Update 1 (2026-12) added "Import a saved recipe card" to all three calculator tours and "Scale the recipe with Strength" to Watermancer.

**Why:** The owner asked for tour steps showing that saved recipe cards can be imported and that Strength scales a recipe, because many people don't know either. Most people had already seen the tours, so new steps placed only in the full tour would not reach them, and replaying the whole tour would be a chore.

**How to apply:** Give every new calculator tour step the next `addedInUpdate` number. Concentrates tours have no update mechanism; the My bottles step reaches returning visitors through the Mixer tour, which is new to everyone. Seed new tour keys in the Playwright storageState and in specs that seed tours, or a surprise tour will block the tests.

**Tours go before What's new (owner, 2027-01-01):** every tour counts itself open while on screen (`noteGuidedTourOpen` in `src/guidedTour.ts`), and What's new waits until none is, so a returning visitor who gets a tour sees it first and the card after. Before this the card opened on top of the tour and blocked its buttons. Specs that clear storage and keep any `watermancer…` key look like returning visitors, so they also mark What's new read.
