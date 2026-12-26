---
name: Sweep picks, December 2026
description: The owner's picks from the two December 2026 app sweeps: calmer motion, one-decimal readings, a hidden label scan, folded salts, faster opening, deleted dead code, no default target, a still small cup, crystal water in the dissolve check, fewer words and Esc on every dialog.
---

The owner picked these from the sweep brief on 2026-12-25 (the brief is the "Watermancer sweep" artifact).

- Readings: live ion readings show one decimal, two under 1 ppm, and a plain 0 when empty (`formatLiveIonPpm` in `compactDockReadings.ts`). The mineral analysis card and the shared recipe image show GH, KH, TDS and GH:KH to one decimal too, matching the review card.
- Empty Brewer target and dose boxes show a plain 0, not 0.0000 / 0.00.
- Taste cup: keeps moving, but calmer and lighter: 20 frames a second, drift at 0.75 speed, and the notes are blurred once per frame on a spare canvas instead of one blur per note.
- Daily driver: the sigil glow, sparkles, name shimmer and edge play once when the recipe appears or the picker opens, then hold still.
- Label scan: hidden (`LABEL_SCAN_ENABLED` in `MineralWaterCard.tsx`) until it works on the live site; it calls Gemini and the server has no key.
- Choose salts: once any salt is in use, unused salts fold under "+ N more". A recipe, match or reset folds them again; toggling a salt in the table leaves the list as it is.
- Opening Watermancer: the bottom review card draws when it scrolls near, or after a short quiet pause (`DeferUntilNear`).
- First load: a light splash (droplet and name) shows from the HTML at once, before the code arrives.
- Dead code: the old account sync screens, settings and taste-profile screens, the Gemini assistant and 50 unused UI kit parts are deleted. `accountSyncMerge.ts` stays because the bottle and blend tests still check its merging.
- Left as they are, by choice: scrolling frame drops, the background image download, and Evian's dialed figures.
- The readings pick was the owner's own design: see "Wrapping ion chips with fill bars" in [Watermancer sticky UI](watermancer-sticky-ui.md).

## Sweep 2 (2026-12-26)

The owner picked these from the "Watermancer sweep 2" brief.

- Target: Watermancer opens with no target until one is picked; see [Watermancer target source persistence](watermancer-target-source-persistence.md).
- Small taste cup: a detailed still picture that reads like the big cup (gauge and needle included), redrawn at once when the water changes and never animated (the owner's own option); see [Taste cup](taste-cup.md).
- Dissolving limit: counts a hydrate's crystal water and keeps the 85% margin; see [DIY salt per gram](diy-salt-per-gram.md).
- Recipe pick: the picker closes at once and the new target renders right after (a React transition). The pinned strip puts its height on the floating Recipe steps button instead of the page root, which had restyled every element. At 4x CPU slowdown, tap to paint fell from about 0.4–0.76 s to 0.13–0.2 s.
- Decimals: total deviation (and its per-ion rows), the best-match deviation, and GH:KH in Compare profiles, the classic readings and the Brewer balance scale show one decimal.
- Pinned strip: GH, KH and TDS are 11 px (units and the Targets/Final switch 10 px).
- Words: on-screen explanations trimmed to a few words each (Watermancer, Mixer, Brewer, Concentrates); bottle-making steps stay.
- Dialogs: Community waters, both reset confirms and Saved sessions close on Esc and on a backdrop tap, move focus in, and hand it back on close (`useDialogDismiss`).
