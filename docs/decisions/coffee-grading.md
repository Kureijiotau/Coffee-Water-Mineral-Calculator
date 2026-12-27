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

Moving a slider shows its part, score, a plain level word and an example, such as "Mouthfeel 9 · Outstanding · plush, like syrup" (owner's request, 2026-12-06), both in the header and in a line right under that slider, so the eye can't miss it (owner's request, 2026-12-25: tasters kept scoring a mid cup, about 87–88, at 90 or more). The words pop once when they change. Each part has its own example for each score from 1 to 9 (`cvaExample` in `coffeeGrading.ts`); sliders read it out too. On a phone the line wraps rather than cutting off.

To keep scores honest:

- The level words are plain (`CVA_LEVEL_WORDS`): Awful, Poor, Below average, A bit below average, Average, Good, Very good, Excellent, Outstanding. The form's "impression of quality" words (Extremely low … Extremely high) are kept in the code but no longer shown.
- Examples say how good a part is, never which flavor it has ("rich and inviting", not "like cocoa and caramel"), so a floral cup isn't nudged to 9 and a chocolatey one to 7.
- 8 and 9 add a nudge: "Rare: save for standout cups" / "Rare: one of the best cups you've had".
- Level words take the score ring's color for that level all round (`levelColor`): amber 5, green 6, cyan 7, blue 8, violet 9. The example words take the slider's own hue, duller at low scores (`descriptorColor`).
- The owner's calibration: a typical good specialty coffee lands around 87–88 (mostly 6s and 7s). All 7s give 89.5, and a single 8 on top tips it to 90.25, so the "?" tip says so.
- A band beside the score ring says where the final score lands (`scoreBand`): Below specialty (under 80), Specialty (80–84.75), Solid specialty (85–89.75), Outstanding · rare (90 and up, with a glow). It pops when the band changes. On a phone it wraps under the title.

The goal is a card someone can finish in about 30 seconds on a phone. The score and Save stay pinned at the top while scrolling, and the explanation lives in the "?" tip.

Each graded cup saves as a PNG card (owner's request, 2026-12-04): laid out like a coffee bag label, "pleasing to look at and easy to understand at a glance", rather than a screenshot of the form. The layout runs: the coffee's name, the score ring, the eight parts as 1–9 gauges in the tab's paired boxes, the tasting notes as chips, the taster's notes, then brew / water / date tiles. The most specific picks stand in for their family ("Blackcurrant", not "Fruity, Berry, Blackcurrant"); the history list shows the same notes.

It wears Watermancer's look, not a look of its own. A first cream-paper, serif version was turned down because it looked nothing like the app. The card uses the app's backdrop gradient and glows, the logo and wordmark, slate panels with cyan edges, and the app's sans and mono fonts. The score ring and section colors come from `coffeeGradeColors.ts`, shared with the tab.

The file is 1080 px wide, named like `ethiopia-guji-2026-12-04-90.25.png`. Phones get the share sheet so it can go straight to photos; elsewhere it downloads. It is drawn on a canvas in `coffeeGradeLabel.ts`, so it needs no image library or network.

Flavor tags open in three levels (owner's request, 2026-12-06: "seriously flesh out the tags" with common and less common roaster notes, without showing them all at once). A family opens its words inline; a word opens its notes on an indented line under it; picking a tag off clears everything under it. The families and their first words follow the CVA descriptive form, so older grades keep their tags. The extra words and about 420 notes follow the SCA flavor wheel and current roaster tasting notes, listed in `coffeeGrading.ts`. The owner asked for more on 2026-12-06 ("melon, candy, weird Asian fruits"), so Fruity also has Melon, Asian fruit and Latin American fruit, and Sweet has Candy, Soda / drinks, Dairy / creamy and Bakery / dessert. Families and words have hover tips; a note has one only when it needs explaining (Panela, Yuzu, Malic). A grade keeps at most 100 tags, the account API's limit.

**How to apply:** Add notes under an existing word; keep ids unique and never rename a saved id. Don't put every note on screen at once.

Each flavor family has its own color, after the SCA flavor wheel (owner's request, 2026-12-25: "at a glance when I want to find green and vegetal, it should have some kind of green color going on"): floral pink, fruity berry red, sour / fermented yellow, green / vegetative green, other indigo, roasted smoky brown, nutty / cocoa cocoa, spice cinnamon, sweet caramel orange. Every word and note wears its family's color; chips are tinted when off and lit up when picked. Each defect has its own too: moldy olive, phenolic lavender, potato khaki. The history tags and the saved label image use the same colors. Brew methods have theirs too (pour-over sky, espresso crema, AeroPress teal, immersion violet, cupping sage), each with a small line icon in the same color (`GradingIcons.tsx`: a cone dripper, a cup on a saucer, the AeroPress on a mug, a French press, a cupping bowl and spoon), and the Defect and Flavors labels have icons too (a crossed-out bean, and a tiny flavor wheel in the family colors), and the header readout shows the part in its color and the quality word in the slider's color at that value. They live in `coffeeGradeColors.ts` (`flavorFamilyTone`, `defectTone`, `brewMethodTone`); a new family or method needs a color there.

Hovering explains each part in a line (owner's request, 2026-12-04). A slider row's tip shows after 0.3 seconds. Flavor and defect chips wait about 6 seconds, each one afresh, so tips stay out of the way while picking. Tips never take a click and close when the pointer leaves. Touch taps don't open them; keyboard focus does. The text lives with each section, flavor and defect in `coffeeGrading.ts`.

All earlier water tastings, in both older formats, were deleted for good. The owner confirmed this, knowing it cannot be undone and that it covers every device, the synced account, and every other user's tastings. The app turns each one into a deletion marker when it loads them (from this device or from the account), so the deletion spreads through the normal sync.

**Why:** The owner asked (2026-12-04) to replace water grading with "actual coffee grading with simple sliders", matching what cupping cards look like without clutter, in "the most recent and used format by graders/roasters". They chose to remove the old tastings and to start the sliders at 5.

**How to apply:**

- Grades are `scoringVersion: 3` records stored under the old `cwm.waterTastings.v1` key and the account's `waterTastings` field, so the database needed no new column.
- Keep the older record kinds in the API schema so stale clients still sync; the client retires them.
- Deletion markers are dated just after the tasting's last edit and never before 2026-12-04, so every device makes the same marker.
- Only saved grades sync; an unsaved card stays on screen only. Records merge by ID with the newest change winning, and a deletion beats an older copy.
- An account nobody opens after the change still holds its old tastings in the database until that person next opens the app. Removing those needs a one-off database cleanup.

**Flavor and defect icons (owner, 2026-12-27):** each flavor family and each word under it carries a small line drawing in the chip's own color (a flower for Floral, cherries for Fruity, a raspberry for Berry, a flame for Burnt, and so on); the defects get one too (spores for Moldy, a plaster for Phenolic, a potato for Potato). The third-level notes stay text-only with the tick when picked. The drawings live in `src/FlavorIcons.tsx`, and a unit test checks every family, word and defect has one.
