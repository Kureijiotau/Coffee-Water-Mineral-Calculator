---
name: Water color
description: The word "water" has its own color across the app, a pale glacier blue with a faint glow that no salt or ion uses.
---

Every "water" (and "waters") on screen is pale glacier blue (`#bae6fd`) with a faint blue glow. On the light paper-style cards (mineral analysis, concentrate guide, marked `data-light-surface`) it is a deep water blue (`#0369a1`) with a softer glow, so it stays legible. No salt or ion uses it: chloride is a stronger blue (`#60a5fa`), sulfate indigo, biphosphates cyan, bicarbonate teal, so water stands apart by being much lighter, and the glow sets it apart again. "Watermancer" is a name, not the word, and stays as it is.

Two ways carry it, both styled in `index.css`:

- The page-wide water highlight (`src/waterHighlight.ts`, started in `main.tsx`) paints every "water" in the page's text with the CSS Custom Highlight API (`::highlight(water)`). It adds no elements, so React's DOM is untouched. It rescans after changes, batched and when the browser is idle. Browsers without the API show plain text.
- `WaterWord` in `src/ChemColor.tsx` (class `water-word`) is a span for text that also needs bold or must appear in a saved JPG, such as the Make card's steps. `colorizeChemText` uses it, and the highlight skips these spans.

The Make card's steps also show the amounts bold in white (`colorizeChemText(step, { emphasizeAmounts: true })`), the water amount on its own ("Add 91.42 g water (100 g total)") and the salt in its own color, so salt, water and total read at a glance.

**Why:** The owner asked (2026-12-23) that "water" get a color of its own wherever it appears, unique and recognisable, without clashing with the salt and ion colors, and allowed a very subtle effect. They also wanted the Make card's numbers, salt and water easy to see at a glance, without looking gaudy.

**How to apply:** Do not give a salt, ion or other label this color. New text needs nothing: the highlight finds "water" by itself. Use `WaterWord` only when the word must be bold or exported. Keep the highlight light: no per-keystroke scans, no wrapping of React's text nodes.
