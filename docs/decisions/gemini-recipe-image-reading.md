---
name: Gemini recipe image reading
description: Superseded on 2026-12-17 by on-device reading; kept for background on the old Gemini route
---

**Superseded (2026-12-17):** recipe pictures are now read on the device, see [Any recipe can be imported](any-recipe-import.md). The Gemini route for recipe cards is gone. Bottle labels still use theirs.

For recipe-card screenshots, send the original image directly to Gemini with a recipe-specific prompt that asks it to extract water volumes, every salt dose, and the final mineral analysis before suggesting changes. Do not route these images through the bottled-water label extractor.

**Why:** The label extractor only requests ion concentrations and can stall on a tall recipe screenshot, while a direct multimodal request can read the complete recipe and make a bounded adjustment.

**How to apply:** Preserve the image as image/png when possible, ask for structured JSON, and require Gemini to change as little as possible when the user requests a subtle recipe adjustment.