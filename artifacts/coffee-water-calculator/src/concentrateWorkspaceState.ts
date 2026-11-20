import { APAX_LAB_RECIPES } from "./apaxLabConcentrates";
import {
  isRecord,
  readConcentrateStockRecord,
  type MassConcentratePlanSnapshot,
} from "./concentrateStockStorage";
import {
  SALTS,
  type SaltRecipeEntry,
} from "./waterData";
import type { DiyConcentrateStoredInputs } from "./accountSyncStorage";

export const CONCENTRATE_WORKSPACE_MIGRATION_VERSION = 1 as const;

export type ConcentrateGoal = "diy" | "lotus" | "apax";
export type DiyConcentrateMode = "recipe" | "stock-builder";

export type ConcentrateRecipeHandoff = {
  name: string;
  salts: Record<string, SaltRecipeEntry>;
  finalLiters: number;
};

export type ConcentrateWorkspaceStateV1 = {
  selectedGoal: ConcentrateGoal;
  diyMode: DiyConcentrateMode;
  diyRecipe: {
    selectedRecipeId: string | null;
    handoff: ConcentrateRecipeHandoff | null;
    plan: MassConcentratePlanSnapshot | null;
  };
  diyStockBuilder: MassConcentratePlanSnapshot | null;
  lotusDrops: MassConcentratePlanSnapshot | null;
  apaxLab: {
    recipeId: string;
    batchMassG: string;
  };
};

export function createDefaultConcentrateWorkspaceState(): ConcentrateWorkspaceStateV1 {
  return {
    selectedGoal: "diy",
    diyMode: "stock-builder",
    diyRecipe: {
      selectedRecipeId: null,
      handoff: null,
      plan: null,
    },
    diyStockBuilder: null,
    lotusDrops: null,
    apaxLab: {
      recipeId: APAX_LAB_RECIPES[0].id,
      batchMassG: "100",
    },
  };
}

function readPlan(value: unknown): MassConcentratePlanSnapshot | null {
  if (value === null) return null;
  const plan = readConcentrateStockRecord(value);
  return plan.kind === "mass" ? plan.plan : null;
}

function readRecipeHandoff(value: unknown): ConcentrateRecipeHandoff | null {
  if (
    !isRecord(value)
    || typeof value.name !== "string"
    || typeof value.finalLiters !== "number"
    || !Number.isFinite(value.finalLiters)
    || value.finalLiters <= 0
    || !isRecord(value.salts)
  ) {
    return null;
  }

  const salts: Record<string, SaltRecipeEntry> = {};
  for (const [saltId, valueEntry] of Object.entries(value.salts)) {
    const salt = SALTS.find(item => item.id === saltId);
    if (
      !salt
      || !isRecord(valueEntry)
      || typeof valueEntry.target !== "string"
      || !Number.isInteger(valueEntry.formIdx)
      || Number(valueEntry.formIdx) < 0
      || !salt.hydrationForms[Number(valueEntry.formIdx)]
    ) {
      return null;
    }
    const sourceUnit = valueEntry.sourceUnit;
    if (
      sourceUnit !== undefined
      && sourceUnit !== "salt-ppm"
      && sourceUnit !== "gh-ppm-as-caco3"
      && sourceUnit !== "kh-ppm-as-caco3"
    ) {
      return null;
    }
    salts[saltId] = {
      target: valueEntry.target,
      formIdx: Number(valueEntry.formIdx),
      ...(typeof valueEntry.sourceTarget === "string" ? { sourceTarget: valueEntry.sourceTarget } : {}),
      ...(sourceUnit ? { sourceUnit } : {}),
    };
  }

  return {
    name: value.name,
    salts,
    finalLiters: value.finalLiters,
  };
}

export function readConcentrateWorkspaceState(value: unknown): ConcentrateWorkspaceStateV1 | null {
  if (
    !isRecord(value)
    || (value.selectedGoal !== "diy" && value.selectedGoal !== "lotus" && value.selectedGoal !== "apax")
    || (value.diyMode !== "recipe" && value.diyMode !== "stock-builder")
    || !isRecord(value.diyRecipe)
    || (value.diyRecipe.selectedRecipeId !== null && typeof value.diyRecipe.selectedRecipeId !== "string")
    || (value.diyRecipe.handoff !== null && !readRecipeHandoff(value.diyRecipe.handoff))
    || (value.diyRecipe.plan !== null && !readPlan(value.diyRecipe.plan))
    || (value.diyStockBuilder !== null && !readPlan(value.diyStockBuilder))
    || (value.lotusDrops !== null && !readPlan(value.lotusDrops))
    || !isRecord(value.apaxLab)
    || typeof value.apaxLab.recipeId !== "string"
    || typeof value.apaxLab.batchMassG !== "string"
  ) {
    return null;
  }

  return {
    selectedGoal: value.selectedGoal,
    diyMode: value.diyMode,
    diyRecipe: {
      selectedRecipeId: value.diyRecipe.selectedRecipeId,
      handoff: value.diyRecipe.handoff === null ? null : readRecipeHandoff(value.diyRecipe.handoff),
      plan: value.diyRecipe.plan === null ? null : readPlan(value.diyRecipe.plan),
    },
    diyStockBuilder: value.diyStockBuilder === null ? null : readPlan(value.diyStockBuilder),
    lotusDrops: value.lotusDrops === null ? null : readPlan(value.lotusDrops),
    apaxLab: {
      recipeId: value.apaxLab.recipeId,
      batchMassG: value.apaxLab.batchMassG,
    },
  };
}

export function migrateConcentrateWorkspaceStateOnce(
  inputs: DiyConcentrateStoredInputs,
): DiyConcentrateStoredInputs {
  if (inputs.concentrateWorkspaceMigrationVersion === CONCENTRATE_WORKSPACE_MIGRATION_VERSION) {
    return {
      ...inputs,
      concentrateWorkspaceMigrationVersion: CONCENTRATE_WORKSPACE_MIGRATION_VERSION,
      concentrateWorkspaceState:
        readConcentrateWorkspaceState(inputs.concentrateWorkspaceState)
        ?? createDefaultConcentrateWorkspaceState(),
    };
  }

  const migrated: DiyConcentrateStoredInputs = { ...inputs };
  delete migrated.massStockPlan;
  delete migrated.stockWeightInput;
  delete migrated.stockVolumeInput;
  delete migrated.finalVolumeInput;
  delete migrated.finalVolumeInputs;
  delete migrated.desiredPpmInput;
  delete migrated.desiredSaltMgInput;
  delete migrated.desiredDoseBasis;

  return {
    ...migrated,
    concentrateWorkspaceMigrationVersion: CONCENTRATE_WORKSPACE_MIGRATION_VERSION,
    concentrateWorkspaceState: createDefaultConcentrateWorkspaceState(),
  };
}
