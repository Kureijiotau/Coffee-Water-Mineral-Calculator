---
name: Brewer and Alchemist recipe buttons
description: The Mineral recipe toolbar's Save, Update, Download, Delete and Reset behave like Watermancer's, with no browser pop-ups.
---

Owner, 2026-12-27 ("make them behave as expected from such buttons"). The Mineral recipe toolbar in Brewer and Alchemist reads Save | Import, Download, Make Concentrate | Delete, Reset, with Delete and Reset apart at the end.

- **Save** is always shown. It is off until a salt is in ("Add a salt first") and off on a saved recipe that has not changed ("Already saved"). It opens a name form under the toolbar, prefilled "Saved recipe N". Enter saves and Escape closes. There is no `window.prompt` or `window.alert`.
- **Update:** after the user edits the salts of one of their saved recipes, the form offers "Update “Name”" first and "Save as new" second. Update replaces that recipe's salts (and split settings) and keeps it selected. Picking another recipe, deleting that recipe or Reset forgets it.
- **Download** (was "Share") is off until a salt is in. It downloads the recipe card as before.
- **Delete** keeps its confirm, since it cannot be undone.
- On phones Save keeps its word; the other buttons stay icon-only.

**How to apply:** keep new recipe actions inline in the card, not in browser dialogs, and keep the order above. Watermancer's toolbar follows the same pattern (see `watermancer-profile-seeding.md`).
