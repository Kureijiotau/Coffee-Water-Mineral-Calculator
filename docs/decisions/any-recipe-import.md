---
name: Any recipe can be imported
description: Pictures and text from anywhere are read on the device and checked by the person before use; no paid service.
---

Import accepts any recipe a person can read: Watermancer cards, other calculators' cards, screenshots, photos, handwriting and plain text (picked, pasted or dropped). Whatever is legible is filled in; everything else stays blank. Nothing is sent to a server and no API is used, so it costs nothing to run.

**Why:** Agreed with the owner on 2026-12-17: importing should be extremely easy, without API costs and without slowing the app. Cards whose hidden data was lost, and cards for water without salts, used to fail with an error.

**How to apply:**

- Order: data hidden in the PNG (instant), then the QR code and the reading together in a background worker. Exact data always wins over reading.
- The reader (`src/textReader*.ts`, PP-OCRv6 tiny models, ONNX Runtime) is fetched only when a picture without hidden data is imported, and is shut down a minute later. Never load it at startup. Its licences ship in `public/licenses/text-reader.txt`.
- `src/recipeTextParser.ts` turns lines into a recipe. It must never invent a value: unclear amounts are marked unsure, unknown units and crystal forms are left for the person, unsupported salts are listed.
- Nothing that was read is applied without the "Check the recipe" screen. Amber means hard to read or assumed. A failed reading still opens the screen so the recipe can be typed in.
- Units: weighed amounts and mg/L of a named crystal (Epsom, gypsum) are crystals and are converted to mg/L of the anhydrous salt. mg/L or ppm of a salt with no crystal named is taken as the anhydrous salt.
- KH may fill in bicarbonate when no salts or bicarbonate were read. GH never fills in calcium or magnesium, because it does not say how they are split.
- Ions the salts do not explain come in as "Imported source water". If the card's TDS or ions disagree with the amounts, say so.
- A recipe without salts (ions only, waters only, a Mixer card) goes into the Watermancer targets, saved as a profile; nothing is added to the waters. The profile takes the recipe's own name ("Name 2" if a saved profile has it), or "Saved profile N" when it has none; camera and screenshot file names are no name. If a profile already has the same values, ask "Save anyway?"; No selects that profile instead. Agreed with the owner on 2026-12-17.
- Each water source has its own Import (beside Save and Share): any card, picture or text fills in that water's ions, its name when the recipe has one, and readings such as TDS. Its volume stays, and it is no longer linked to a saved water. Agreed with the owner on 2026-12-18.
- A file that is our own data format but cannot be opened is refused, never read as loose text.
- Messy handwriting is hit or miss. Say so; do not promise otherwise.
