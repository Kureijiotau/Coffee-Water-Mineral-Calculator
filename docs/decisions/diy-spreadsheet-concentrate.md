---
name: DIY spreadsheet concentrate basis
description: The top-level DIY concentrate follows the workbook's CaCO3-equivalent ppm-per-drop model.
---

The top-level DIY concentrate treats the editable ppm/drop input as CaCO3-equivalent ppm delivered by one drop, not as physical hydrated-salt ppm. Concentrate strength is solved from the selected salt's anhydrous target, bottle volume, drop calibration, and final batch volume; hydration changes physical salt mass without changing the solved strength.

Show the live per-drop readout in this same CaCO3-equivalent basis. Prefer a valid finished-stock calibration for the current composition and tip; otherwise show the water-drop estimate and label it estimated. A pinned target solves planned strength using the water-drop calibration, while finished-stock calibration reports the actual prepared stock's per-drop result.

**Why:** The user's workbook fixes the CaCO3-equivalent dose per drop and calculates different physical masses for anhydrous and hydrated forms. Solving against physical hydrated mass incorrectly cancels that difference.

**How to apply:** Keep this basis isolated to the top-level DIY single-salt workflow. Recipe concentrates should retain their existing recipe-target and physical-salt semantics. Do not present the planning target as a measured stock result.

**Update 2026-12-03:** On screen this basis is called "ppm per drop" (hardness as CaCO₃, counted for the brewing water set in Mix brewing water). The alternative "mg of salt per drop" fixes the salt in one drop and never depends on the mixer.

**Update 2026-12-23:** Every DIY single salt, in every form, shows the full Each drop adds box: ppm per drop and mg of salt per drop, with both comparison panels. ppm per drop counts GH as CaCO₃ for calcium and magnesium salts, KH as CaCO₃ for bicarbonate salts, and for salts that add neither (sodium and potassium chloride) the mg/L of sodium or potassium, labelled Na or K, never GH. One calculation (`singleSaltPpmPerMg`) feeds both the bottle plan and the panels, so they always agree. The owner found the box missing for those two chlorides and asked for it on every salt.

Each basis keeps its own number, shared by every salt: set 3 ppm per drop and 1 mg of salt per drop on Epsom, and calcium chloride shows 3 under ppm per drop and 1 under mg of salt per drop, each re-planning the bottle for that salt. The two numbers and the last basis are kept on the device (`diySingleSaltDropTargets` in the concentrate workspace state). The owner asked for this on 2026-12-23.
