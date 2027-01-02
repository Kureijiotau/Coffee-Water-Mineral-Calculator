# Handoff

Read this before starting; update it before stopping or switching between Claude Code and Codex. Keep it short and current: replace old entries, don't pile them up. The rules for switching are in `AGENTS.md`.

**Last updated** 2027-01-02 by Claude Code

## Where things stand

- Shipped to main on 2027-01-02 at 3fe9496 (with ad1ff09); dev only adds this handoff note. It carried:
  - Ion shapes in the Taste cup (owner, 2027-01-02): each ion is drawn as its own bouba / kiki shape in its ion color (`src/ionShapes.ts`) instead of the round note blobs; more mg/L means more shapes, and spikes soften as KH rises. The model, bars, word and gauge are unchanged. Built from a brief by the owner's coffee-water chat (branch `prototype/ion-shapes`, now merged). See `docs/decisions/taste-cup.md`.
  - Ion shapes lab tab (owner, 2027-01-02): ion sliders and five profile bars scored from the owner's rankings of 2 January. Its Recipe card button asks the app through `window.parent.watermancerLab` (set by `src/LabPage.tsx`); `src/labRecipeCard.ts` matches the ions with the app's salt solver over the eight everyday salts and saves the app's card with the recipe inside. It lists ions the salts can't reach (bicarbonate beyond what sodium and potassium carry). Not confirmed by the owner: the weights behind the rankings, the roast ceilings, the medium KH zone (14–18). Open question for the owner: the Taste cup model barely counts sodium toward sweetness, while the new ranking puts it first; a refit needs their grades. See `docs/decisions/lab-page.md`.
  - Coconut water drops lab tab (owner, 2027-01-02): mg of each ion per drop of a coconut water and DI mix, with the app's calibrated droppers passed in as `window.WATERMANCER_DROPPERS`, and USDA FoodData Central averages (packaged 174831, fresh 170174) when the carton lists none. The lab now has six tabs. See `docs/decisions/lab-page.md`.
  - What's new release `2027-01-02-2`: a second ship on one day adds -2 so it still reaches people who saw that day's first. See `docs/decisions/whats-new.md`.
  - Checks, run locally: root typecheck, 890 unit tests, check:unused-live, the build; full Playwright 304 passed and 1 skipped, with its 2 What's new failures (they expected plain-date ids) fixed and rerun, 4 passed.
- Shipped to main on 2027-01-02 at d008269. It carried:
  - Phones update by themselves (owner, 2027-01-02): a prepared release takes over right away (`skipWaiting`), the phone view saves the open recipe and reloads when a release is ready, and on a phone the worker reloads older pages that can't update themselves (they don't answer its `updates-itself?` message). Remove that reload from `pwa/worker.js` once pre-2027-01-02 releases are gone. See `docs/decisions/installable-web-app.md`. Checks: typecheck, check:unused-live, the PWA suite (6, three runs), the phone spec (13).
- Shipped to main on 2027-01-02 at d48215d. It carried:
  - Phone updates (owner, 2027-01-02): the phone view shows the "Update ready" banner (`PwaUpdateBanner`). Before, a new release waited behind the full site's header Update button, which the phone never shows, so phones kept the old release. Phones still on an older release get it once by opening the full site and tapping Update, or by closing every Watermancer tab. See `docs/decisions/phone-view.md`. Checks: typecheck, 886 unit tests, the PWA suite (5, with a new phone update test), the phone spec (13) and What's new (4).
- Shipped to main on 2027-01-02 at 4931320. It carried:
  - Daily driver on the phone (owner, 2027-01-02): in the phone Recipe picker under a gold "Watermancer signature" group, with the owner's exact weights on top of Evian, "as made" tags, an About note and a button to its master concentrate. See `docs/decisions/signature-recipes.md`.
  - Mineral water is part of the recipe on the phone (owner, 2027-01-02): salts go in as written on top of the water, and a bigger batch takes more water; a "Water covers the recipe" switch brings back the Alchemist cut-back. Recipes store `waterCoversSalts`: older saves read as covered, imported files and recipe cards as not. See `docs/decisions/phone-view.md` and `docs/decisions/base-water-final-mixture.md`.
  - KH / GH dial card (owner, 2027-01-02): its saved `.WATER.png` is drawn like the app's recipe card, with the recipe still embedded. See `docs/decisions/lab-page.md`.
  - Checks, run locally: root typecheck, 886 unit tests, check:unused-live, the build; full Playwright 298 passed and 1 skipped. Its 5 failures came from a second run overlapping it; those specs (plus the lab spec) then passed on their own, the profile-save timing check after one cold-start retry.
- Shipped to main on 2027-01-01 at ac38472. It carried:
  - Water profile panel (owner, 2027-01-01): `MineralAnalysisLabel` and the saved card picture use the dark design the owner picked (full ion names, value, a bar under each, a GH : KH strip); the recipe steps on screen (`STEP_*` in `src/calculatorShared.tsx`) and in the picture match it. Import is unchanged; e2e reads a new card by its words and by its embedded data. See `docs/decisions/recipe-card-water-profile.md`.
  - Tours (owner, 2027-01-01): a Lotus tour on the full site; Recipe and Lotus tours in the phone view, replayed from a ? in the header; What's new now waits for any open tour instead of opening over it (it blocked the tour's buttons, and 9 tour tests failed). See `docs/decisions/guided-tour-updates.md` and `docs/decisions/phone-view.md`.
  - What's new (owner, 2027-01-01): a short card, once per update, for returning visitors; the phone's More menu opens it again. See `docs/decisions/whats-new.md`.
  - Lotus page: no taste cup, the readings bar on the phone, the recipe card's analysis uses the new panel, bottles on white tiles.
  - Checks, run locally: root typecheck, 885 unit tests, check:unused-live, the build; full Playwright 300 passed, 1 skipped, and 1 Concentrates units check failed only under load (it passed 3 of 3 on its own).
- Shipped to main on 2027-01-01 at badadb3:
  - Phone steppers (owner, 2027-01-01): salts step 1 mg of the owned form for the batch by default, with an mg / ppm switch in the Salts header; water steps and slides 1 mL; holding repeats from 5 to 20 steps a second over 2.5 s, then holds. See `docs/decisions/phone-view.md` (Steppers). Checks: root typecheck, 880 unit tests, the build, the phone spec (10) and the Lotus drops spec (7); the full Playwright suite was not rerun, as only `src/phone/` changed.
- Shipped to main on 2027-01-01 at 4ab1719:
  - Lotus drops calculator (owner, 2027-01-01; 0dfb6e5): a Lotus tab in the Calculator and the phone view with the four official bottles, whole-drop steppers, Lotus's eight recipes first in the picker (The God Shot added), Match with Lotus, save as salts, steps and a recipe card. Lotus's own recipes match 100% against Lotus's calculator's drops; drop counts roll straight to their new number. See `docs/decisions/lotus-drops-calculator.md`.
  - KH / GH dial (owner, 2027-01-01; 4ab1719): a fourth `/lab` tab that dials KH and GH by roast, with Aiki-colored sliders that stop at the owner's limits and the Calcite out card's pen readings shared both ways. The default limits (sodium 3.4, potassium 1.5, sulfate 7, chloride + sulfate 20) and the roast sweet spots are guesses for the owner to confirm. See `docs/decisions/lab-page.md`.
  - Checks, run locally: root typecheck, 880 unit tests, check:unused-live, both builds; full Playwright 289 passed, then the 3 Lotus concentrate failures (they didn't know The God Shot) were fixed and the file passes, and the profile-save timing check passed 10 of 10 on its own.
- Shipped to main on 2027-01-01 at edf3da5:
  - Phone view (owner, 2027-01-01): screens under 768 px open `src/phone/` instead of the full site: a Recipe screen (salts, mineral waters, batch, save/import/download, recipe card, sticky readings bar with the taste cup) and a Concentrates screen (the full site's tools, shared as `concentrateTools` in `App.tsx`). It only presents App's state and handlers (`PhoneStudioModel`). See `docs/decisions/phone-view.md`.
- Shipped to main on 2026-12-31 at 32cde7d:
  - Recipe picker search (owner, 2026-12-31): the shared `MineralRecipePicker` (Calculator, Watermancer, profile comparison, Concentrates) opens with a search box; matching lives in `src/recipePickerSearch.ts`. See `docs/decisions/recipe-picker-search.md`.
- Shipped to main on 2026-12-29 at fd1f7d2:
  - Hidden `/lab` page (owner, 2026-12-29; 2a04eaa, plus 679a6cd for its Vercel entry file `api/lab/[tool].mjs` and fd1f7d2 for Sey's wordmark): the owner's Sey sweetness dial, Calcite out card and Four taste dials, one tab each (Sey's own wordmark on the Sey tab), behind the lab password. Their pages live in `artifacts/api-server/src/data/lab/` and `GET /api/lab/:tool` serves them only with the password in the API's `LAB_PASSWORD` setting. See `docs/decisions/lab-page.md`.
  - Test-only fix (79b784d): the tablet dock check in `e2e/watermancer-guide.spec.ts` now measures the first frame drawn after each resize (it used to read the button before the page had lifted it above the re-wrapped dock, a state never drawn).
- Shipped to main on 2026-12-28 at 6fc4e7f:
  - Every concentrate dose lands on its target (450268c). See `docs/decisions/concentrate-dose-exactness.md`.
  - The Calculator's unreachable volume-based concentrate mode, the bottle card's always-off % w/w mode and their test-only math are removed (6fc4e7f). The saved recipe and bottle formats still read old files.
- Earlier ships: 7d63283 on 2026-12-27 (tasting inbox, seven sliders, profile toolbar sweep). The ship before it (7c20aae) carried:
  - Sweep 1 (63ed18d): grading colors and icons, one-decimal readings, wrapping ion chips with fill bars, folded salts, faster community waters, duplicate-water catching, a hidden label scan, a lighter taste cup and about 8,000 lines of dead code removed.
  - Sweep 2 (this commit), from the "Watermancer sweep 2" brief:
    - Watermancer opens with no target until one is picked.
    - The small taste cup is a detailed still picture, redrawn when the water changes.
    - The dissolving limit counts a hydrate's crystal water.
    - Picking a recipe responds faster.
    - Remaining two-decimal spots show one decimal; the pinned strip's GH, KH and TDS are 11 px.
    - On-screen explanations are trimmed.
    - Esc closes every dialog.
  - See `docs/decisions/sweep-picks-2026-12.md` (both sweeps) and the notes it links.
  - Taste feedback and startup animation (built in Codex, committed by Claude Code on 2026-12-26):
    - A gold "Submit your recipe" button (after Strength in Watermancer, after Reset in Brewer and Alchemist) sends a private tasting report: the verified recipe, six intensities and the taste cup's prediction. See `docs/decisions/taste-feedback.md`.
    - `lib/db/migrations/0003_taste_feedback.sql` was applied by the owner on 2026-12-27 to the production Neon project ("coffee water production", branch primary). No separate Neon dev branch was found, so previews may not have the table.
    - The owner reads submissions at the hidden `/inbox` page with the key in the API project's `TASTE_FEEDBACK_ADMIN_KEY` (set by the owner in Vercel, Production). See `docs/decisions/taste-feedback.md`.
    - Sliders: sweetness, juiciness, acidity, body, dryness, bitterness, clarity (aroma dropped 2026-12-27).
    - Shipped to main in 3517375 (2026-12-27): picking a recipe with only ion targets runs Find the best match by itself (salts, plus waters already added). See `docs/decisions/watermancer-best-match-sweep.md`. Brewer and Alchemist recipe buttons reworked the same way as Watermancer's (inline Save form, Update for an edited saved recipe, no pop-ups); see `docs/decisions/recipe-card-buttons.md`. Coffee grading flavor and defect chips have icons (`src/FlavorIcons.tsx`). The automatic match on pick now always chooses from the salts on show and survives quick switches. Salt tables on every tab show the eight everyday salts with Show all salts at the bottom (the meme toggle is gone); in Watermancer, + on an unused salt turns it on and stepping or typing down to 0 turns it off. New hidden `/waters` page (inbox key) edits the mineral water catalog: see `docs/decisions/water-editor.md`.
    - Profile toolbar sweep 2026-12-27: Save offers Update for a selected saved profile, no pop-ups, Delete and Reset at the end; Submit shows in a "Brewed it?" strip for saved profiles and recipes only. See `docs/decisions/watermancer-profile-seeding.md`.
    - The painted hand with floating ions opens the app and settles into the header logo. See `docs/decisions/startup-animation.md`.
- Checks on 6fc4e7f, run locally: 858 unit tests, check:unused-live, root typecheck and the production build pass. The full Playwright suite passed before the last, test-only cleanup, apart from that flaky tablet dock test (fixed since: 10 of 10 runs, then 20 of 20 with six browsers at once on a warm dev server, and the whole file passes); 118 concentrate, Mixer, Brewer and recipe specs passed after it.

## Open, waiting on the owner

- Set `LAB_PASSWORD` in the API project's Vercel settings (Production), then redeploy the API, to open `/lab`. It never goes in the repo.

- Credit name for Daily driver (now "Watermancer signature recipe").
- Daily driver's Evian figures: keep the community numbers (no chloride) or switch to the label.
- Concentrate bottles where chalk or gypsum would form: block them, or keep the warning.
- Single-salt "ppm per drop" bottles follow the Mixer's water amount; Claude recommends tying each bottle to its own water amount.

## Ideas for later

- Taste cup bars as draggable sliders that re-dose the chosen salts, built on the tuned model.
- An app-wide default base water with some minerals instead of zero.
- A wizard startup act. Two hand-drawn SVG wizards were turned down on 2027-01-01 and the original startup kept; revisit only with a painted wizard image (ions moving inside his crystal ball, then out into the logo).

## Known issues

- The Windows desktop build opens to a blank window.
