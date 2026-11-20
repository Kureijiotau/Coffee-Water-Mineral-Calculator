# Concentrates Stage 1: Shell and State

## Goal

Replace the Concentrates page's current Recipe Concentrate / DIY Concentrate switch and nested tabs with three goal cards, while preserving the existing workflow content and preventing state from leaking between concentrate goals.

## Scope

This is Stage 1 only. The existing recipe, single-stock, Lotus Drops, and Apax Lab card contents remain visually and functionally intact except for the controls needed to place them under the new shell. Do not redesign those cards or change chemistry.

## Page Structure

- Keep the Concentrates title and its current page description.
- Replace the top Recipe Concentrate / DIY Concentrate tabs and nested DIY tabs with three responsive goal cards: **DIY**, **Lotus Drops**, and **Apax Lab**.
- DIY is selected by default. On narrow screens the cards stack without horizontal overflow.
- Selecting a goal displays its existing workflow content.
- DIY contains two compact modes:
  - **Stock Builder**: the current one-salt stock workflow; selected by default to preserve the current DIY entry point.
  - **Recipe**: the current recipe-concentrate workflow, with a saved-recipe picker and a Blank option. Its all-in-one, GH+KH, and per-salt layout choice stays inside this mode.
- Lotus Drops and Apax Lab keep their existing controls, calculations, and layouts.

## Recipe Entry and Handoff

- The DIY Recipe mode reads saved recipes without modifying them and supports starting from Blank.
- The Calculator's **Make Concentrate** action opens Concentrates with DIY > Recipe selected and passes a fresh snapshot of the active recipe's name, salt targets, hydration forms, and batch volume.
- Recipe state is updated from recipe content, not only its display name. Reopening a recipe with the same name but different salts or forms must not reuse stale bottle rows.
- The Conflate regression case must show the recipe's calcium chloride, potassium chloride, sodium chloride, potassium bicarbonate, sodium bicarbonate, and silica rows at their selected forms and amounts. It must not show magnesium sulfate or omit either potassium salt.

## State Boundaries

Persist working state independently in the existing account-scoped app storage for:

1. DIY Recipe
2. DIY Stock Builder
3. Lotus Drops
4. Apax Lab

Switching goals or DIY modes restores only that workflow's saved state. A Calculator handoff updates DIY Recipe only. Keep the existing intentional per-tip calibration sharing between DIY Stock Builder and Lotus Drops; calibration is not bottle-plan state.

## One-Time Migration

- Run a versioned migration once before loading the new workspace states.
- Reset legacy active concentrate plan, selected-workflow, and bottle-edit state so no stale recipe rows are carried into the new shell.
- Preserve saved recipes, saved calculator sessions, and measured dropper calibration/stock-drop measurements. Do not rewrite, delete, or migrate their records.
- Keep the current saved-session schema and active concentrate snapshot behavior unchanged. Continue saving/restoring only the currently active concentrate snapshot through the existing fields; do not serialize inactive workflow-state buckets or rewrite sessions during migration.
- Mark the migration complete only after the reset has completed. Reopening the app must not reset newly saved card state.

## Guided Tour

- Keep the current Concentrates tour and its saved completion state.
- Route the existing recipe, stock-builder, and Lotus tour branches to their matching content and valid highlights after the shell changes.
- Do not launch a tour branch whose targets are not mounted.

## Acceptance Tests

- The page shows exactly three top-level goal cards; selecting each opens only its matching workflow.
- DIY switches between Recipe and Stock Builder without changing either workflow's saved state.
- Lotus and Apax state remain independent from DIY and from each other after switching away and back.
- The saved-recipe picker offers saved recipes and Blank, without changing saved recipes.
- Make Concentrate opens DIY > Recipe with the complete active recipe; a Conflate handoff has all expected rows and no stale magnesium sulfate.
- The migration resets legacy concentrate-plan state once while leaving saved recipes, sessions, and measured calibrations byte-for-byte unchanged.
- Existing Concentrates tour branches still open and highlight visible targets.
- At phone width, the three goal cards and their controls have no horizontal overflow.
- Run the focused new browser tests, existing Concentrates tests, full unit suite, and TypeScript check. Do not push.
