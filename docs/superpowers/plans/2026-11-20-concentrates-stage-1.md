# Concentrates Stage 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Concentrates tab hierarchy with three goal cards and isolate each workflow's saved bottle state without changing its existing chemistry or saved recipes/sessions.

**Architecture:** Keep the existing recipe, stock-builder, Lotus, and Apax panels as content. Add a responsive goal-card shell, two compact DIY modes, and explicit per-workflow state in the existing account-synced concentrate record. Route Calculator handoffs into DIY Recipe using the complete recipe payload so same-name handoffs cannot retain stale bottle rows.

**Tech Stack:** React, TypeScript, Vite, Vitest, Playwright, OpenAPI code generation, account-sync JSON storage.

**Spec:** `docs/superpowers/specs/2026-11-20-concentrates-stage-1-design.md`

## Global Constraints

- This is Stage 1 only; keep existing workflow card contents and chemistry unchanged.
- The top-level goals are DIY, Lotus Drops, and Apax Lab; DIY starts in Stock Builder and has Recipe and Stock Builder compact modes.
- DIY Recipe includes saved recipes and Blank; keep all-in-one, GH+KH, and per-salt layout selection inside DIY.
- Keep separate saved bottle state for DIY Recipe, DIY Stock Builder, Lotus Drops, and Apax Lab.
- A Make Concentrate handoff uses the exact active recipe name, salt targets, hydration forms, and batch volume.
- The one-time migration resets legacy active concentrate plan/selection state but preserves saved recipes, saved sessions, and measured dropper calibration/stock-drop measurements.
- Keep the current Concentrates tour and its completion state. Do not launch a tour branch with missing targets.
- Keep the phone layout free of horizontal overflow.
- Do not push.

## Review Focus

- **Same recipe name, different contents:** the Conflate handoff must replace all stale recipe salt rows and forms.
- **Migration replay:** after a user saves new card state, a later app load must not reset it again.
- **Data preservation:** migration leaves saved-recipe, session, and calibration storage untouched.
- **Account sync:** a remote sync cannot reintroduce an old active bottle plan after migration or overwrite a different workflow's state.
- **Mode changes and tours:** switching goals or DIY modes restores the correct state and keeps every existing tour highlight mounted.

---

### Task 1: Add account-synced workflow state and one-time migration

**Files:**
- Modify: `lib/api-spec/openapi.yaml` — add the versioned concentrate workspace state to `DiyConcentrateInputs`.
- Generate: `lib/api-client-react/src/generated/*` and `lib/api-zod/src/generated/*` via API codegen; never hand-edit generated files.
- Create: `artifacts/coffee-water-calculator/src/concentrateWorkspaceState.ts`
- Modify: `artifacts/coffee-water-calculator/src/accountSyncStorage.ts`
- `artifacts/coffee-water-calculator/src/AccountSyncProvider.tsx` needs no direct change; storage normalization and merge/rebase logic handle migration and calibration preservation before it writes local state.
- Test: `artifacts/coffee-water-calculator/src/accountSyncStorage.test.ts`
- Test: `artifacts/coffee-water-calculator/src/concentrateSyncContract.test.ts`
- Test: `artifacts/coffee-water-calculator/src/accountSyncMerge.test.ts`

**Interfaces:**
- Produce `ConcentrateRecipeHandoff = { name: string, salts: Record<string, SaltRecipeEntry>, finalLiters: number }` in `concentrateWorkspaceState.ts` so Recipe state can be loaded independently of the App.
- Produce `ConcentrateWorkspaceStateV1` with `selectedGoal: 'diy' | 'lotus' | 'apax'`, `diyMode: 'recipe' | 'stock-builder'`, `diyRecipe: { selectedRecipeId: string | null, handoff: ConcentrateRecipeHandoff | null, plan: MassConcentratePlanSnapshot | null }`, `diyStockBuilder: MassConcentratePlanSnapshot | null`, `lotusDrops: MassConcentratePlanSnapshot | null`, and `apaxLab: { recipeId: string, batchMassG: string }`.
- Add optional `concentrateWorkspaceState` and `concentrateWorkspaceMigrationVersion: 1` to `DiyConcentrateStoredInputs` and the OpenAPI `DiyConcentrateInputs` schema.
- Add optional `lotusStockDropMeasurements` to the OpenAPI account-sync schema so measured stock drops survive a full account sync.
- Produce `migrateConcentrateWorkspaceStateOnce(inputs): DiyConcentrateStoredInputs`, using that account-scoped version marker.
- Preserve the existing Lotus calibration and stock-drop measurement fields outside the reset working plans.
- Keep the current WaterPlan session schema and active concentrate snapshot save/restore behavior unchanged; never migrate or rewrite saved session records or user recipes.

- [x] **Step 1: Write failing storage tests**
  - Verify an old concentrate record is reset to fresh DIY > Stock Builder state exactly once.
  - Verify the migration preserves Lotus calibration and stock-drop measurements.
  - Verify saved recipe and saved-session storage values are unchanged.
  - Verify newly saved per-workflow state survives a second migration/load.
  - Verify a legacy remote concentrate record cannot replace migrated state after the version marker is set.
  - Verify conflict rebasing keeps version-1 local state over a legacy remote response.
  - Verify an account record that omits calibration measurements does not erase the local measurements.
  - Verify account-sync merge round-trips the full per-workflow state without dropping a card's state.
- [x] **Step 2: Run the focused tests and verify the expected failure**

Run: `pnpm --filter @workspace/coffee-water-calculator exec vitest run --config vitest.config.ts src/accountSyncStorage.test.ts src/concentrateSyncContract.test.ts src/accountSyncMerge.test.ts`

Expected: FAIL because the versioned workflow state and migration are not implemented.

- [x] **Step 3: Add the typed state contract to OpenAPI**
  - Extend `DiyConcentrateInputs` with the version marker and typed workflow-state object.
  - Run `pnpm --filter @workspace/api-spec run codegen`.
- [x] **Step 4: Implement the state defaults, parser, persistence, and migration**
  - Add the pure state defaults and migration in `concentrateWorkspaceState.ts`.
  - Default to DIY > Stock Builder, with blank recipe mode, empty Lotus/stock state, and the existing Apax default recipe and batch mass.
  - Reset legacy active concentrate plan/input fields once, retaining calibration fields.
  - Validate and save the state through the existing account-scoped concentrate-input record.
  - Ensure account-sync restoration carries the new state without changing `waterPlans` or saved recipes.
- [x] **Step 5: Re-run the focused tests and confirm they pass**
- [x] **Step 6: Commit the storage contract and migration**

```bash
  git add lib/api-spec/openapi.yaml lib/api-client-react lib/api-zod artifacts/coffee-water-calculator/src/concentrateWorkspaceState.ts artifacts/coffee-water-calculator/src/accountSyncStorage.ts artifacts/coffee-water-calculator/src/accountSyncStorage.test.ts artifacts/coffee-water-calculator/src/concentrateSyncContract.test.ts artifacts/coffee-water-calculator/src/accountSyncMerge.ts artifacts/coffee-water-calculator/src/accountSyncMerge.test.ts
git commit -m "feat: isolate concentrate workflow state"
```

### Task 2: Replace the tab hierarchy with goal cards and DIY modes

**Files:**
- Create: `artifacts/coffee-water-calculator/src/ConcentrateGoalCards.tsx`
- Modify: `artifacts/coffee-water-calculator/src/App.tsx`
- Modify: `artifacts/coffee-water-calculator/src/MassConcentrateWorkspace.tsx`
- Test: `artifacts/coffee-water-calculator/e2e/concentrates-mode.spec.ts`
- Test: `artifacts/coffee-water-calculator/e2e/apax-lab-concentrates.spec.ts`

**Interfaces:**
- `ConcentrateGoalCards({ selectedGoal, onSelectGoal })` renders the three top-level responsive goal cards.
- `MassConcentrateWorkspace` receives the selected goal, the selected DIY mode, saved recipes, and the current recipe selection/handoff through typed props.
- Use saved recipe IDs for picker selection; a null ID means Blank. Selecting a recipe reads its existing name, salt targets, and hydration forms without modifying the saved recipe.

- [x] **Step 1: Write failing browser tests**
  - Assert the three goal cards replace the old Recipe Concentrate / DIY Concentrate and nested tabs.
  - Assert DIY opens in Stock Builder and can switch to Recipe and Blank.
  - Assert choosing a saved recipe shows its current saved salt rows and layout controls.
  - Assert each goal and each DIY mode keeps its own state after switching away and back.
  - Assert the goal cards stack without horizontal overflow on a 390 px viewport.
- [x] **Step 2: Run the focused browser tests and verify they fail for the missing shell**

Run: `pnpm --filter @workspace/coffee-water-calculator exec playwright test --config playwright.config.ts --project=chromium --workers=2 e2e/concentrates-mode.spec.ts e2e/apax-lab-concentrates.spec.ts`

Expected: FAIL because the three-card shell, DIY modes, and state boundaries are absent.

- [x] **Step 3: Add the goal-card shell and route existing content**
  - Default to DIY > Stock Builder.
  - Move Recipe, Stock Builder, Lotus Drops, and Apax Lab under their matching goal/mode without changing their inner cards.
  - Add the saved-recipe picker and Blank option to DIY Recipe.
- [x] **Step 4: Connect per-workflow saved state**
  - Save/restore the four workflow states independently.
  - Keep the existing saved-session schema and active concentrate snapshot save/restore behavior unchanged; do not include inactive workflow-state buckets or rewrite saved sessions during migration.
- [x] **Step 5: Re-run the focused browser tests and confirm they pass**
- [x] **Step 6: Commit the shell and state routing**

```bash
git add artifacts/coffee-water-calculator/src/ConcentrateGoalCards.tsx artifacts/coffee-water-calculator/src/App.tsx artifacts/coffee-water-calculator/src/MassConcentrateWorkspace.tsx artifacts/coffee-water-calculator/e2e/concentrates-mode.spec.ts artifacts/coffee-water-calculator/e2e/apax-lab-concentrates.spec.ts
git commit -m "feat: add concentrate goal cards"
```

### Task 3: Route exact recipe handoffs and fix the Conflate stale-bottle regression

**Files:**
- Modify: `artifacts/coffee-water-calculator/src/App.tsx`
- Modify: `artifacts/coffee-water-calculator/src/MassConcentrateWorkspace.tsx`
- Test: `artifacts/coffee-water-calculator/e2e/concentrates-mode.spec.ts`

**Interfaces:**
- The Make Concentrate action selects `goal = diy`, `diyMode = recipe`, and sends the current full `ConcentrateRecipeHandoff`.
- Handoff identity includes the full salt map, forms, recipe name, and batch volume—not only the recipe name.

- [x] **Step 1: Write a failing Conflate handoff test**
  - Use a recipe with calcium chloride, potassium chloride, sodium chloride, potassium bicarbonate, sodium bicarbonate, and silica.
  - First open a recipe containing magnesium sulfate, then hand off Conflate using the same display name but different salt rows.
  - Assert the resulting recipe bottles include both potassium salts and omit magnesium sulfate.
- [x] **Step 2: Run the focused test and verify it fails for stale rows**

Run: `pnpm --filter @workspace/coffee-water-calculator exec playwright test --config playwright.config.ts --project=chromium --workers=1 e2e/concentrates-mode.spec.ts -g "Conflate handoff"`

Expected: FAIL because recipe handoff identity currently depends on a display name and may retain prior plan state.

- [x] **Step 3: Make the handoff authoritative**
  - Route Make Concentrate into DIY Recipe.
  - Refresh the recipe plan when the complete handoff content changes.
  - Ensure no other goal's bottle plan is read for this recipe.
- [x] **Step 4: Re-run the Conflate test and confirm it passes**
- [x] **Step 5: Commit the handoff fix**

```bash
git add artifacts/coffee-water-calculator/src/App.tsx artifacts/coffee-water-calculator/src/MassConcentrateWorkspace.tsx artifacts/coffee-water-calculator/e2e/concentrates-mode.spec.ts
git commit -m "fix: use fresh concentrate recipe handoffs"
```

### Task 4: Preserve tour behavior and complete verification

**Files:**
- Modify: `artifacts/coffee-water-calculator/src/concentrateGuidedTour.ts`
- Modify: `artifacts/coffee-water-calculator/src/MassConcentrateWorkspace.tsx`
- Test: `artifacts/coffee-water-calculator/e2e/concentrate-guided-tour.spec.ts`
- Test: `artifacts/coffee-water-calculator/e2e/concentrates-mode.spec.ts`

- [x] **Step 1: Add failing tour-routing tests**
  - Verify the recipe, Stock Builder, and Lotus tour branches open from their new locations and highlight visible elements.
  - Verify the tour does not open for a hidden goal branch.
- [x] **Step 2: Run the focused tour tests and verify the expected failures**
- [x] **Step 3: Route tour steps from the selected goal and DIY mode**
  - Keep the existing tour key and completion state.
  - Do not change tour copy or add new tutorial content.
- [x] **Step 4: Run the complete focused browser set**

Run: `pnpm --filter @workspace/coffee-water-calculator exec playwright test --config playwright.config.ts --project=chromium --workers=2 e2e/concentrates-mode.spec.ts e2e/concentrate-mass-workflow.spec.ts e2e/concentrate-guided-tour.spec.ts e2e/apax-lab-concentrates.spec.ts e2e/apax-recipe-picker-separation.spec.ts`

Expected: all focused existing and new browser tests pass, including phone-width overflow checks.

- [x] **Step 5: Run the full unit suite, typecheck, and live-source check**

Run:

```bash
pnpm --filter @workspace/coffee-water-calculator run test
pnpm --filter @workspace/coffee-water-calculator run typecheck
pnpm --filter @workspace/coffee-water-calculator run check:unused-live
```

Expected: all commands pass.

- [ ] **Step 6: Inspect the desktop and phone preview, then commit the completed Stage 1 work**

```bash
git add artifacts/coffee-water-calculator lib/api-spec/openapi.yaml lib/api-client-react lib/api-zod
git commit -m "feat: redesign concentrates workspace shell"
```

Do not push.
