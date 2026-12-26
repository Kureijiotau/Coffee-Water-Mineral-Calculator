---
name: Sweep picks, December 2026
description: The owner's picks from the December 2026 app sweep: calmer motion, one-decimal readings, a hidden label scan, folded salts, faster opening and deleted dead code.
---

The owner picked these from the sweep brief on 2026-12-25 (the brief is the "Watermancer sweep" artifact).

- Readings: live ion readings show one decimal, two under 1 ppm, and a plain 0 when empty (`formatLiveIonPpm` in `compactDockReadings.ts`). The mineral analysis card and the shared recipe image show GH, KH, TDS and GH:KH to one decimal too, matching the review card.
- Empty Brewer target and dose boxes show a plain 0, not 0.0000 / 0.00.
- Taste cup: keeps moving, but calmer and lighter: 20 frames a second (12 for the small cup), drift at 0.75 speed, and the notes are blurred once per frame on a spare canvas instead of one blur per note.
- Daily driver: the sigil glow, sparkles, name shimmer and edge play once when the recipe appears or the picker opens, then hold still.
- Label scan: hidden (`LABEL_SCAN_ENABLED` in `MineralWaterCard.tsx`) until it works on the live site; it calls Gemini and the server has no key.
- Choose salts: once any salt is in use, unused salts fold under "+ N more". A recipe, match or reset folds them again; toggling a salt in the table leaves the list as it is.
- Opening Watermancer: the bottom review card draws when it scrolls near, or after a short quiet pause (`DeferUntilNear`).
- First load: a light splash (droplet and name) shows from the HTML at once, before the code arrives.
- Dead code: the old account sync screens, settings and taste-profile screens, the Gemini assistant and 50 unused UI kit parts are deleted. `accountSyncMerge.ts` stays because the bottle and blend tests still check its merging.
- Left as they are, by choice: scrolling frame drops, the background image download, and Evian's dialed figures.
- The readings pick was the owner's own design: see "Wrapping ion chips with fill bars" in [Watermancer sticky UI](watermancer-sticky-ui.md).
