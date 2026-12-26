---
name: Private taste feedback
description: Collect the intensity of a brewed cup alongside a verified recipe and its predicted taste, for the owner's review.
---

## What the taster shares

A gold “Submit your recipe” button opens the opt-in “How did it taste?” form. It sits in the recipe toolbar: right after Strength in Watermancer, and right after Reset in Brewer and Alchemist (owner, 2026-12-26; it first sat under the taste cup, then briefly in the Calculator mode card). It takes the finished batch at the time the person opens the form. The Mixer can blend finished waters without the underlying salt doses, so it has no prompt.

Require a recipe name, brew method, grinder, roast level and explicit choices for sweetness, juiciness, acidity, body, dryness and aroma. Only the notes are optional. Reuse the Coffee grading methods, icons and slider styling. Leave the quality scores, defects and flavor tags in Coffee grading.

Each answer is an intensity. The stored positions 0 through 6 mean not perceptible, faint, light, moderate, pronounced, strong and very strong. An unanswered slider has no value. Never add the positions together.

## What goes into the inbox

The calculator captures measured water volumes and their ion profiles, the remaining purified water, weighed salts with hydration forms, any silica drops and the unrounded final ions. The shared validator checks the water balance, converts weighed doses back to anhydrous mg/L, and recalculates the ions. Both a mineral-water-only batch and salts in purified water can qualify. Empty batches, unbacked targets and inconsistent readings cannot.

The server computes the existing taste cup prediction from those ions. Keep it next to the observations so the owner can compare the five modeled qualities with what was tasted. Aroma adds context. Submissions never change the model automatically.

## Local review and storage

With no API URL configured, the local development form previews an entry in memory and discards it when closed. A hosted build must receive a successful response to confirm delivery. A failed send keeps the form open for retry.

The private inbox lives in the database owner's `taste_feedback` table. The app only accepts `POST /api/taste-feedback`. There is no public read route, account sync, or link to the community water catalog. Exclude saved water IDs, account identifiers and unrelated metadata. The owner can inspect rows in the database console.

Apply `lib/db/migrations/0003_taste_feedback.sql` with the database owner role used by the API, first on the Neon dev branch and separately on production at release. The migration enables row-level security without public policies. Verify that a test entry appears once and that retrying the same submission ID does not add another row.
