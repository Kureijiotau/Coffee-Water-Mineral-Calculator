---
name: Duplicate waters
description: Saving, adding or sharing a water checks for the same name or near-identical minerals, in My waters and in the community catalog.
---

The app catches duplicate waters (owner's request, 2026-12-25): the same name, or a different name with minerals that are "pretty much bang on", allowing a few ppm on a really hard water.

- Same name ignores case, accents, punctuation and a trailing source tag ("— madensulari.com").
- Same minerals: every ion within 1.5 ppm or 3% of the larger value, whichever is bigger; a missing ion counts as 0; both must list at least 3 of the same ions.
- Save to My waters: asks "Save it anyway?" when My waters already has it.
- Community browser: a water already in My waters under any name shows "In My waters" instead of "Add to my waters".
- Share: checks the catalog first and says it's already there; the API also turns duplicates away with 409 and the existing name, and the button shows "In community".

**How to apply:** The check lives in `waterDuplicates.ts` (app) with a copy in `api-server/src/lib/waterDuplicates.ts`; change both together (the app test compares them). Don't loosen it into "similar" waters: only near-identical ones count.
