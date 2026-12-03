---
name: Large JSX patch boundaries
description: Safe editing guidance for the calculator's large App.tsx JSX tree
---

When editing the large calculator component, patch JSX wrapper boundaries with unique nearby context instead of generic fragment or map-closing patterns.

**Why:** Repeated `</>`, `</div>`, and mapped-row boundaries are common in App.tsx, so a broad replacement can silently alter an unrelated component and create parser failures far from the intended edit.

**How to apply:** Anchor changes to distinctive labels, component names, or the specific table section; run typecheck immediately after structural JSX edits before making visual conclusions.
**Update 2026-11-28:** The calculator screen's sections now live in their own files (WatermancerTargetSection, MineralRecipeCard, BatchVolumeCard, MineralWaterCard, WatermancerRouteCard, WatermancerSaltTable, WatermancerMatchCard, CommunityWatersModal), receiving App state as typed props; shared helpers are in `calculatorScreenShared.tsx`. Edit those files instead of App.tsx where possible. Unused old concentrate builders were deleted from App.tsx.
