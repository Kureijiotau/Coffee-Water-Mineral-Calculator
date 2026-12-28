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
import {
  DEFAULT_CUSTOM_BOTTLE_VOLUME_ML,
  isValidConcentrateBottleVolumeMl,
  normalizeConcentrateBottleVolumeMl,
} from "./concentrateBottleVolume";

export const CONCENTRATE_WORKSPACE_MIGRATION_VERSION = 1 as const;

export type ConcentrateGoal = "diy" | "lotus" | "apax";
export type DiyConcentrateMode = "recipe" | "stock-builder";
export type FixedBottleVolumeMl = number;

export type ConcentrateMixerState = {
  brewVolumeMl: number;
  mixDropInputs: Record<string, string>;
  volumeUnit: 'mL' | 'L' | 'Gal';
};

/**
 * The DIY single-salt per-drop targets, one per basis. They belong to the basis, not the salt:
 * switching salts keeps both numbers and the chosen basis.
 */
export type DiyDropTargetMemory = { basis: 'caco3' | 'salt-mg'; caco3?: number; saltMg?: number };

function readDropTargetMemory(value: unknown): DiyDropTargetMemory | undefined {
  if (!isRecord(value) || (value.basis !== 'caco3' && value.basis !== 'salt-mg')) return undefined;
  const positive = (entry: unknown) => typeof entry === 'number' && Number.isFinite(entry) && entry > 0 ? entry : undefined;
  const caco3 = positive(value.caco3);
  const saltMg = positive(value.saltMg);
  return { basis: value.basis, ...(caco3 ? { caco3 } : {}), ...(saltMg ? { saltMg } : {}) };
}

function readMixerState(value: unknown): ConcentrateMixerState | undefined {
  if (!isRecord(value) || typeof value.brewVolumeMl !== 'number'
    || !Number.isFinite(value.brewVolumeMl) || value.brewVolumeMl <= 0
    || !isRecord(value.mixDropInputs)) return undefined;
  return {
    brewVolumeMl: value.brewVolumeMl,
    mixDropInputs: Object.fromEntries(Object.entries(value.mixDropInputs)
      .filter((entry): entry is [string, string] => typeof entry[1] === 'string'
        && Number.isFinite(Number(entry[1])) && Number(entry[1]) >= 0)),
    volumeUnit: value.volumeUnit === 'L' || value.volumeUnit === 'Gal' ? value.volumeUnit : 'mL',
  };
}

export type ConcentrateRecipeHandoff = {
  name: string;
  salts: Record<string, SaltRecipeEntry>;
  finalLiters: number;
};

/** True when both handoffs hold the same salts at the same targets and hydration forms. */
export function sameConcentrateRecipeSalts(
  a: ConcentrateRecipeHandoff | null | undefined,
  b: ConcentrateRecipeHandoff | null | undefined,
): boolean {
  if (!a || !b) return false;
  const used = (handoff: ConcentrateRecipeHandoff) => Object.keys(handoff.salts)
    .filter(id => Number(handoff.salts[id].target) > 0)
    .sort();
  const idsA = used(a);
  const idsB = used(b);
  if (idsA.length === 0 || idsA.join('|') !== idsB.join('|')) return false;
  return idsA.every(id => {
    const targetA = Number(a.salts[id].target);
    const targetB = Number(b.salts[id].target);
    return a.salts[id].formIdx === b.salts[id].formIdx
      && Math.abs(targetA - targetB) <= 1e-9 * Math.max(1, Math.abs(targetA), Math.abs(targetB));
  });
}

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
  lotusBottleVolumeMl: FixedBottleVolumeMl;
  lotusCustomBottleVolumeMl: number;
  lotusMixer?: ConcentrateMixerState;
  apaxMixer?: ConcentrateMixerState;
  diyRecipeMixer?: ConcentrateMixerState;
  diySingleSaltMixer?: ConcentrateMixerState;
  diySingleSaltDropTargets?: DiyDropTargetMemory;
  apaxLab: {
    recipeId: string;
    /** Kept for compatibility with the account-sync contract; mirrors bottleVolumeMl. */
    batchMassG: string;
    bottleVolumeMl: FixedBottleVolumeMl;
    customBottleVolumeMl: number;
    dropperStyle: "straight" | "round";
    silicaMgPerDrop: string;
  };
};

export function createDefaultConcentrateWorkspaceState(): ConcentrateWorkspaceStateV1 {
  return {
    selectedGoal: "diy",
    diyMode: "recipe",
    diyRecipe: {
      selectedRecipeId: null,
      handoff: null,
      plan: null,
    },
    diyStockBuilder: null,
    lotusDrops: null,
    lotusBottleVolumeMl: 60,
    lotusCustomBottleVolumeMl: DEFAULT_CUSTOM_BOTTLE_VOLUME_ML,
    apaxLab: {
      recipeId: APAX_LAB_RECIPES[0].id,
      bottleVolumeMl: 60,
      customBottleVolumeMl: DEFAULT_CUSTOM_BOTTLE_VOLUME_ML,
      batchMassG: "60",
      dropperStyle: "straight",
      silicaMgPerDrop: "12.5",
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
    || (value.apaxLab.batchMassG !== undefined && typeof value.apaxLab.batchMassG !== "string")
    || (value.apaxLab.dropperStyle !== undefined
      && value.apaxLab.dropperStyle !== "straight"
      && value.apaxLab.dropperStyle !== "round")
    || (value.apaxLab.silicaMgPerDrop !== undefined && typeof value.apaxLab.silicaMgPerDrop !== "string")
  ) {
    return null;
  }

  const lotusBottleVolumeMl = normalizeConcentrateBottleVolumeMl(value.lotusBottleVolumeMl, 60);
  const lotusCustomBottleVolumeMl = normalizeConcentrateBottleVolumeMl(
    value.lotusCustomBottleVolumeMl,
    isValidConcentrateBottleVolumeMl(value.lotusBottleVolumeMl)
      && value.lotusBottleVolumeMl !== 60
      && value.lotusBottleVolumeMl !== 100
      ? value.lotusBottleVolumeMl
      : DEFAULT_CUSTOM_BOTTLE_VOLUME_ML,
  );
  const legacyApaxBottleVolumeMl = value.apaxLab.bottleVolumeMl === undefined
    && value.apaxLab.batchMassG === "100" ? 100 : 60;
  const apaxBottleVolumeMl = normalizeConcentrateBottleVolumeMl(
    value.apaxLab.bottleVolumeMl,
    legacyApaxBottleVolumeMl,
  );
  const apaxCustomBottleVolumeMl = normalizeConcentrateBottleVolumeMl(
    value.apaxLab.customBottleVolumeMl,
    isValidConcentrateBottleVolumeMl(value.apaxLab.bottleVolumeMl)
      && value.apaxLab.bottleVolumeMl !== 60
      && value.apaxLab.bottleVolumeMl !== 100
      ? value.apaxLab.bottleVolumeMl
      : DEFAULT_CUSTOM_BOTTLE_VOLUME_ML,
  );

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
    lotusBottleVolumeMl,
    lotusCustomBottleVolumeMl,
    ...(readMixerState(value.lotusMixer) ? { lotusMixer: readMixerState(value.lotusMixer) } : {}),
    ...(readMixerState(value.apaxMixer) ? { apaxMixer: readMixerState(value.apaxMixer) } : {}),
    ...(readMixerState(value.diyRecipeMixer) ? { diyRecipeMixer: readMixerState(value.diyRecipeMixer) } : {}),
    ...(readMixerState(value.diySingleSaltMixer) ? { diySingleSaltMixer: readMixerState(value.diySingleSaltMixer) } : {}),
    ...(readDropTargetMemory(value.diySingleSaltDropTargets) ? { diySingleSaltDropTargets: readDropTargetMemory(value.diySingleSaltDropTargets) } : {}),
    apaxLab: {
      recipeId: value.apaxLab.recipeId,
      bottleVolumeMl: apaxBottleVolumeMl,
      customBottleVolumeMl: apaxCustomBottleVolumeMl,
      batchMassG: String(apaxBottleVolumeMl),
      dropperStyle: value.apaxLab.dropperStyle === "round" ? "round" : "straight",
      silicaMgPerDrop: value.apaxLab.silicaMgPerDrop ?? "12.5",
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
