---
name: Phone view
description: Phones get their own thumb-first layout of the calculator and Concentrates, built on App's own state and handlers, with the full site one tap away.
---

On screens narrower than 768 px the app shows the phone view (`src/phone/`) instead of the full site. It has two screens, switched by a bottom tab bar:

- **Recipe:** pick, create, edit, save, import and download recipes with salts and mineral waters, the batch size, and the recipe card. A sticky readings bar keeps GH, KH, TDS and the seven ions (plus citrates when present) in view; tapping it opens the full composition, and the small taste cup in its corner opens the big one. Salt and water amounts use big −/+ steppers (hold to repeat, tap the number to type) and sliders; lists, pickers and editors open as bottom sheets that the phone's Back gesture closes.
- **Concentrates:** the full site's Concentrates tools (My bottles, DIY, Lotus drops, Peak Kitchen) under a DIY / Lotus drops / Peak Kitchen switch. Opening it hands the current recipe over exactly as the full site's tab does; the More menu's "Make a concentrate" opens DIY "From a recipe" with it.

"Full site" (More menu, and a link at the bottom of the recipe) switches to the full site and remembers the choice on the device (`watermancer.phone-view.v1` = `full`); the full site then shows a "Phone view" button to come back. `?view=phone` or `?view=full` in the address forces a view.

**Why:** The owner found the full site "so hard to use unless you have a bigger screen". On a phone they care about the core: crafting recipes with salts and mineral waters, saving and importing them, the recipe card, and reading the ion composition while crafting. They liked the phone prototype (2027-01-01), asked for it to replace the old mobile layout in the main app, and for Concentrates and the taste cup to be added without cramming the design.

**How to apply:** The phone view only presents. `App.tsx` builds a `PhoneStudioModel` (`src/phone/phoneModel.ts`) from its own calculator state and handlers and forces Alchemist mode; never compute chemistry in `src/phone/`. Its screen follows App's `appTab` (`concentrates` or not), so switching views keeps your place. Save on the phone can keep the mineral waters and batch with the recipe (`sourceWaters`, "Keep the water", on by default); picking such a recipe restores them on either view. Concentrates reuses the same `concentrateTools` element the full site renders, so its math, safety caps and storage stay single-sourced. Watermancer mode, the Mixer, Coffee grading and the guides stay on the full site. Phone-sized Playwright specs run the full site (the shared `storageState` sets `watermancer.phone-view.v1`); the phone view's own spec is `e2e/mobile-phone-studio.spec.ts`, which opens `/?view=phone`.
