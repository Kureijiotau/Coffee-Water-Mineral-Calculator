---
name: Coffee grading
description: The Coffee grading tab uses the SCA CVA affective cupping form; water tastings were deleted for good.
---

The Water grading tab became Coffee grading (2026-12-04). It follows the SCA Coffee Value Assessment (CVA) affective form, the format the SCA moved Q grading to in 2025:

- Eight 9-point sliders in card order (Fragrance, Aroma, Flavor, Aftertaste, Acidity, Sweetness, Mouthfeel, Overall), all starting at 5, so a fresh card reads 79.
- Score = 0.65625 × the sum + 52.75, rounded to the nearest 0.25 (SCA-104 section 5.5). All 1s give 58, all 9s give 100.
- One home cup has no non-uniform cups. A defect (Moldy, Phenolic, Potato) takes off 4.
- Extras per grade: coffee name, brew method, flavor tags (see below), water used, and notes (folded away, up to 2,000 characters).
- The last brew method and water are remembered on the device for the next card.
- No grade words for score bands: the old 2004 bands do not apply to CVA scores.
- The history lists newest first, with an A–Z sort by coffee name.

Moving a slider shows its part, the CVA quality word and an everyday example in the header, such as "Mouthfeel · Extremely high · plush, like syrup" (owner's request, 2026-12-06). Each part has its own example for each score from 1 to 9 (`cvaExample` in `coffeeGrading.ts`); sliders read it out too. On a phone the line wraps to two lines rather than cutting off.

The goal is a card someone can finish in about 30 seconds on a phone. The score and Save stay pinned at the top while scrolling, and the explanation lives in the "?" tip.

Each graded cup saves as a PNG card (owner's request, 2026-12-04): laid out like a coffee bag label, "pleasing to look at and easy to understand at a glance", rather than a screenshot of the form. The layout runs: the coffee's name, the score ring, the eight parts as 1–9 gauges in the tab's paired boxes, the tasting notes as chips, the taster's notes, then brew / water / date tiles. The most specific picks stand in for their family ("Blackcurrant", not "Fruity, Berry, Blackcurrant"); the history list shows the same notes.

It wears Watermancer's look, not a look of its own. A first cream-paper, serif version was turned down because it looked nothing like the app. The card uses the app's backdrop gradient and glows, the logo and wordmark, slate panels with cyan edges, and the app's sans and mono fonts. The score ring and section colors come from `coffeeGradeColors.ts`, shared with the tab.

The file is 1080 px wide, named like `ethiopia-guji-2026-12-04-90.25.png`. Phones get the share sheet so it can go straight to photos; elsewhere it downloads. It is drawn on a canvas in `coffeeGradeLabel.ts`, so it needs no image library or network.

Flavor tags open in three levels (owner's request, 2026-12-06: "seriously flesh out the tags" with common and less common roaster notes, without showing them all at once). A family opens its words inline; a word opens its notes on an indented line under it; picking a tag off clears everything under it. The families and their first words follow the CVA descriptive form, so older grades keep their tags. The extra words and about 420 notes follow the SCA flavor wheel and current roaster tasting notes, listed in `coffeeGrading.ts`. The owner asked for more on 2026-12-06 ("melon, candy, weird Asian fruits"), so Fruity also has Melon, Asian fruit and Latin American fruit, and Sweet has Candy, Soda / drinks, Dairy / creamy and Bakery / dessert. Families and words have hover tips; a note has one only when it needs explaining (Panela, Yuzu, Malic). A grade keeps at most 100 tags, the account API's limit.

**How to apply:** Add notes under an existing word; keep ids unique and never rename a saved id. Don't put every note on screen at once.

Hovering explains each part in a line (owner's request, 2026-12-04). A slider row's tip shows after 0.3 seconds. Flavor and defect chips wait about 6 seconds, each one afresh, so tips stay out of the way while picking. Tips never take a click and close when the pointer leaves. Touch taps don't open them; keyboard focus does. The text lives with each section, flavor and defect in `coffeeGrading.ts`.

All earlier water tastings, in both older formats, were deleted for good. The owner confirmed this, knowing it cannot be undone and that it covers every device, the synced account, and every other user's tastings. The app turns each one into a deletion marker when it loads them (from this device or from the account), so the deletion spreads through the normal sync.

**Why:** The owner asked (2026-12-04) to replace water grading with "actual coffee grading with simple sliders", matching what cupping cards look like without clutter, in "the most recent and used format by graders/roasters". They chose to remove the old tastings and to start the sliders at 5.

**How to apply:**

- Grades are `scoringVersion: 3` records stored under the old `cwm.waterTastings.v1` key and the account's `waterTastings` field, so the database needed no new column.
- Keep the older record kinds in the API schema so stale clients still sync; the client retires them.
- Deletion markers are dated just after the tasting's last edit and never before 2026-12-04, so every device makes the same marker.
- Only saved grades sync; an unsaved card stays on screen only. Records merge by ID with the newest change winning, and a deletion beats an older copy.
- An account nobody opens after the change still holds its old tastings in the database until that person next opens the app. Removing those needs a one-off database cleanup.
