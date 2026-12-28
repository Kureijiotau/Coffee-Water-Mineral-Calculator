---
name: Lotus shared calibration
description: One dropper calibration window shared by DIY, Lotus drops and Peak Kitchen; each card picks its tip in the title row.
---

The Lotus page should store one calibrated drop rate for Round tips and one for
Straight tips. The active tip style's rate applies to all Lotus solution cards;
do not require the same calibration to be entered separately for each salt
dropper. Tip style is a reference for which dropper the user is using; neither
style nor calibration should change the salt chemistry or salt mass for a fixed
concentrate volume. Calibration may change per-drop values and drop counts.
The official calculator's 0.56 Round / 1.00 Straight dose conversion and ion
math are public and reproducible, but Lotus does not publish its concentrate
salt-to-water batch ratios or salt hydration forms. Treat DIY stock weights as
an independent estimate, not an exact reproduction of Lotus bottle contents.
Estimate the salt-to-water mass ratio using Lotus's published 0.04 g Straight
and 0.0716 g Round average drop masses, the official 0.56 Round factor, and the
modeled salt mass per drop; exact stock ratios remain undisclosed.
The Watermancer Guide's Step 3 calibration is shared with the DIY Stock
Builder, DIY Lotus Drops, and the fixed-strength Apax card. Keep regular
recipe-based concentrate calibration and Alchemist calibration independent.

**Why:** The user said both tip styles should give the same recipe numbers, with
the style selector identifying which dropper is on hand rather than changing
the recipe chemistry. They also chose to show the fixed Lotus-model reference
separately from their calibrated dropper output, so calibration cannot silently
rewrite the source-based reference. Public Lotus materials describe the recipe
calculator, ingredients, bottle size, and drop weights, but not the original
concentrate formulas. Mass balance on both published drop weights gives a closer
public-data estimate than treating drop mass as drop volume, while keeping user
calibration separate.

**How to apply:** Keep one calibration per style and share it across Lotus
solution cards. Keep salt concentration and salt-to-weigh independent of the
selected style and its measured rate; use calibration only for actual drops/mL
and user-dropper per-drop outputs. Keep the Lotus-model per-drop reference
separate from that calibrated output: the reference follows the published style
conversion but not measured drops/mL. Clearly mark inferred Lotus salt mass as
estimated. Preserve exact parity for published recipe inputs, drop-count
conversion, and ion calculations; do not claim Lotus's proprietary salt recipe
has been recovered. The mg/mL display still assumes about 1 g water per mL.
When the Guide saves a straight or round measurement, use that style-specific
value in DIY, Lotus drops and Peak Kitchen;
do not propagate it to standard recipe-based concentrates or Alchemist.

**Why Apax shares this calibration:** Its fixed-strength bottle workflow uses
the same tip-style calibration mechanism instead of creating a second,
incompatible set of plain-water measurements. Bottle composition remains
independent of calibration; only drop output and mixer dosing change.

Default-rate acknowledgment is separate from measured calibration data. A user
may accept an assumed rate for a tip to enable preparation without recording a
fake measurement; warning dismissal can follow a measured rate on either tip or
an explicit default acknowledgment, while each active tip still says "measured"
or "default".

**Why:** Users who do not have a scale should still be able to prepare a bottle,
but an assumed rate must never look like a real calibration.

**How to apply:** Keep acknowledgments distinct from measured drops and weight.
Use the selected style's assumed drops/mL only after that style is acknowledged
or measured; a measurement for the other tip hides the general warning but does
not relabel the active unmeasured tip.

Since 2026-11-28 the calibration lives in ONE shared window (`DropperCalibrationDialog.tsx`, state in
`dropperCalibration.ts`) used by DIY, Lotus drops and Peak Kitchen (formerly Apax). It opens by itself
once on the first Concentrates visit when no tip is measured or accepted, and the first-visit tour waits
for it. Each card's title row has a small tip switch (Straight | Round, the card's own choice) plus its
drops/mL and measured/default status; clicking the rate reopens the window. There are no calibration
panels or "Calibrate your dropper" banners inside the cards any more. Lotus still gates preparation on the
selected tip being measured or accepted, and links to the window when it is not.

**Why:** The owner asked to calibrate once and forget it, with a lazy "Use default", and to choose the tip
per card without a bulky control.

**How to apply:** Edit calibration only through `useSharedDropperCalibration`; never reintroduce per-card
calibration inputs. Browser tests use `e2e/helpers/dropper.ts`, and the Playwright storage state marks
the first-visit window as seen (its own test is `dropper-calibration-window.spec.ts`).

**Update 2026-12-28 (concentrate math audit, owner asked for exact doses everywhere):**
- Lotus recipe drop counts use the card's own drop: the weighed drop of that bottle for the chosen tip, else that tip's calibrated or default rate ("Default drop rate"). The published 0.04 g / 0.0716 g drops only shape the reference stock ratio.
- The modeled stock ratio is capped at 85% of the salt's dissolving limit. Only the sodium (NaHCO₃) stock was over: 10.42 g per 100 g water against a 9.6 g limit, now 8.16 g. That bottle is about 20% weaker and takes more drops.
- Salt per drop comes from the finished stock (salt per gram of bottle, r/(1+r)), not from salt per gram of water.
- Weighed bottle drops are kept per tip: `lotus:<dropper>:<tip>`, `apax:<bottle>:<tip>` and `diy-recipe:<bottle>:<tip>:<composition>`. Older weighings saved without a tip are ignored and must be weighed again.
- A drop that has not been weighed weighs what a water drop from the same tip weighs (drop size follows surface tension, not density). A denser bottle therefore gives more drops per mL: drops per mL = density ÷ grams per drop. This applies to Peak Kitchen.
- A bottle's own GH, KH and TDS are given in mg/kg.

**Why:** A Lotus bottle made past its dissolving limit drops salt and doses short, and a weighing taken with one tip is wrong for the other.
