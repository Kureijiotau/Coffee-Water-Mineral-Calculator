---
name: Recipe picker search
description: The shared recipe picker opens with a search box that narrows its grouped list
---

The recipe picker (`MineralRecipePicker`: Calculator, Watermancer, profile comparison and Concentrates) opens with a "Search" box above its list (owner, 2026-12-31). An entry stays when its name, together with its group's name, holds every typed word in any order, ignoring case and accents, so "espresso" lists a whole Espresso group and "kimoi tereb" finds one recipe. Groups left empty drop out; with nothing left it reads "Nothing matches this search." The search clears whenever the list closes.

**Why:** The list holds dozens of catalog recipes plus saved profiles, and scrolling it to find one was slow. The Mixer's own pickers already had a search box; this matches their look and wording.

**How to apply:** Keep the matching in `src/recipePickerSearch.ts`. On a computer the box takes focus when the list opens and typing on the closed picker starts a search; the arrow keys and Enter work from the box, and the first Escape clears the search before the next one closes the list. On touch screens the box waits for a tap, so the keyboard doesn't cover the list the moment it opens; its text is 16 px on phones so iOS doesn't zoom in.
