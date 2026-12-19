---
name: Watermancer dose overrides
description: How the unified salt Dose control interacts with automatic matching
---

Watermancer shows one Dose control per salt: the solver supplies the initial suggestion, while editing the value creates a fixed dose override that the optimizer must not re-add or silently replace. A fixed zero is intentional.

**Why:** Users need to experiment above or below the calculated dose while still letting Watermancer optimize the other selected salts.

**How to apply:** Keep Dose and Use separate; convert edited physical mg to fixed ppm in the plan, exclude fixed salts from automatic solving, and use the resulting route for review and ion totals.

An edited dose reads **Adjusted**, as a small button under the number. Find the best match treats an adjusted dose as a starting point and may replace it; tapping Adjusted locks the dose (**Locked**, with a lock icon), and only locked doses stay fixed through the sweep. Tapping Locked unlocks it. Loading a recipe or resetting the salts clears the locks; saved plans keep them (`watermancerLockedDoseSaltIds`, optional for older plans).

**Why:** The owner found that after nudging a few salts, Find the best match stopped changing anything because every edited dose had become fixed. They asked for the Adjusted label to become a button that locks a dose in, so the search works by default.

**How to apply:** Strip unlocked overrides from the plan's `fixedSaltDoses` only for the best-match snapshot; the live route keeps every override so edits still show at once. The winner's fixed doses (the locked ones) become the new overrides, so every unlocked dose goes back to Suggested.

Downstream recipe handoffs must use that same active route rather than the editable base salt rows, or edited Watermancer doses become stale when translated into concentrate grams.

**Why:** The base rows describe the calculator recipe inputs, while Watermancer’s active route includes selected salts, current-volume recalculation, and physical-dose overrides.

**How to apply:** When exporting or sending a Watermancer recipe to another preparation workflow, serialize `activeWatermancerSaltTargets` with the current row hydration forms.

For the salt table, keep the visible dose controls together while rendering Suggested/Adjusted status directly beneath the numeric dose field.

**Why:** Auxiliary labels have different widths and otherwise shift the − / value / mg / + controls away from the column center; the status is most legible when tied to the number it describes.

**How to apply:** Wrap the numeric input and status in their own centered vertical stack, keep − / mg / + beside that stack, and preserve the four-column table grid.