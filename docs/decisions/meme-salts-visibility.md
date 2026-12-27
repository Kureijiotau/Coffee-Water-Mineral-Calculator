---
name: Salt list visibility
description: Every salt table shows the eight everyday salts; the rest sit behind a "Show all salts" button at the bottom.
---

Every salt list (Alchemist, Brewer, Watermancer and the Concentrates salt picker) shows the eight everyday salts: magnesium chloride, calcium chloride, sodium chloride, potassium chloride, magnesium sulfate, calcium sulfate, sodium bicarbonate and potassium bicarbonate (`CORE_SALT_IDS` in `src/waterData.ts`). A "Show all salts" button at the bottom of each table reveals the rest; in the Concentrates picker it is the last option. A salt outside the eight still shows when it is in use (dosed in the recipe, or ticked in Watermancer), so a loaded recipe never hides a dose. Group headings in Brewer show only while one of their salts does. This replaced the old meme-gif toggle (owner, 2026-12-27).

Automatic matching on recipe pick and the "Use all salts" button choose from the salts on show: the eight, or every salt once Show all salts is on.

**Why:** The main tables should stay focused on the salts people actually buy; the others stay valid for saved and imported recipes.

**How to apply:** Keep every salt in the catalog and calculations. Change what shows through `CORE_SALT_IDS` and the Show all salts control, not by removing salts. The recipe-import editor's "+ Add a salt" list still offers every salt, since an imported recipe can name any of them.
