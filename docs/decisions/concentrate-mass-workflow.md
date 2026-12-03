---
name: Concentrate mass workflow
description: Owner-required mass basis and preparation sequence for all concentrate tools and explanations.
---

DIY Recipe and DIY Stock Builder remain mass-based. For the fixed-strength Lotus and Peak Kitchen (formerly Apax) cards only, the user later explicitly requested 60/100 mL bottle-size presets instead of stock-mass inputs. Keep their preparation quantities mass-based underneath and visibly describe the bottle-volume-to-mass approximation as an estimate, not a measured concentrate density. Do not extend this exception to DIY. The requested preparation order is: put the bottle on the scale, tare once, add the salt, rinse any crystals clinging to transfer parchment into the bottle with a splash of measured water, add water by mass until salt + water reach the target, leave shake headspace, and cap and shake to dissolve.

**Why:** The user originally requested mass-only preparation, then made a scoped exception for fixed-strength Lotus and Apax bottles while explicitly excluding DIY from that redesign. They requested salt-first preparation, a rinse-in for transferred crystals, and room to shake.

**How to apply:** Audit calculations, preparation instructions, dosing, and saved-stock handling together. Never claim water's mL/g approximation is an exact concentrate density. Keep old volume-based stocks explicitly identified rather than silently reinterpreting them as mass-based. On the fixed-strength cards, separate bottle capacity from mixer brewing-water volume; changing bottle size scales preparation, not strength.

**Update 2026-11-28:** The third card is now "Peak Kitchen" (subtitle "Inspired by a certain Lab.") with bottles Tony, Jamie, Connie and Lily; internal ids stay `apax-lab-*`. Single salt is one column (Choose, Each drop adds, Make, mixer, collapsed Details) and uses the short four-step list (`compact` in `concentratePreparation.tsx`), which still includes the rinse-in and shaking room. Explanations live behind HelpTip "?" buttons.
