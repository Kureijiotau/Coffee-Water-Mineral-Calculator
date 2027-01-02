import type { IonId, SaltRecipe, WaterProfile } from '../waterData';
import type { MineralWaterEntry, SaltRow } from '../watermancerSolver';
import type { LocalWater, WaterMetadata } from '../localWaters';
import type { CommunityWater } from '../calculatorScreenShared';
import type { RecipePickerGroup } from '../WatermancerIonProfileCard';
import type { VolumeUnit } from '../volumeUnits';
import type { ConcentrateGoal } from '../concentrateWorkspaceState';
import type { SignatureRecipe } from '../signatureRecipes';

/** Where the Lotus calculator puts its readings bar: a spot in the phone's sticky header (its drops live there). */
export const LOTUS_READINGS_SLOT = 'phone-lotus-readings';

/** The phone's two screens: crafting a recipe, and the Concentrates tools. */
export type PhoneScreen = 'recipe' | 'concentrates' | 'lotus';

export type PhoneWaterInput = {
  name?: string;
  ions?: Partial<Record<IonId, string>>;
  metadata?: Partial<Record<keyof WaterMetadata, string>>;
  volumeMl?: string;
  sourceLocalId?: string;
};

/**
 * Everything the phone studio shows and does, handed over by App. The studio only presents: every number
 * here comes from App's own calculator state (Alchemist mode), and every action is one of App's handlers,
 * so the math, saving, import and the recipe card are exactly the full site's.
 */
export type PhoneStudioModel = {
  recipe: {
    name: string;
    /** Published source of a catalog recipe. */
    source: Pick<SaltRecipe, 'source' | 'sourceUrl' | 'attribution'> | null;
    isSaved: boolean;
    /** The saved recipe showing, unchanged. */
    savedId: string | null;
    /** A saved recipe whose salts were changed since it was picked. */
    editedFrom: { id: string; name: string } | null;
    suggestedName: string;
    pickerGroups: RecipePickerGroup[];
    pickerValue: string;
    savedRecipeIds: string[];
    /** The owner's signature recipe showing: its salts are weighed as written, on top of its bottled water. */
    signature: SignatureRecipe | null;
  };
  salts: {
    rows: SaltRow[];
    /** Recipe targets, mg/L of the anhydrous salt in the finished water. */
    targets: Record<string, number>;
    /** What to weigh: the targets, less what the mineral water brings when the water covers the recipe. */
    dosing: Record<string, number>;
  };
  batch: {
    liters: number;
    unit: VolumeUnit;
    ml: number;
    /** Purified (RO / distilled) water that makes up the rest of the batch. */
    restMl: number;
    overfill: boolean;
  };
  waters: {
    entries: MineralWaterEntry[];
    /** Extra waters an imported recipe may carry; they count like the others. */
    additions: MineralWaterEntry[];
    saved: LocalWater[];
    community: { waters: CommunityWater[]; loading: boolean; error: string | null };
    /** "Water covers the recipe" is on: the salts are cut back by what the mineral water brings. */
    coversSalts: boolean;
    /** The switch is offered (not for a signature recipe, which always sits on top of its water). */
    canCoverSalts: boolean;
  };
  readings: {
    /** The water this recipe makes (salts plus any mineral water). */
    finished: Record<IonId, number>;
    /** The part of `finished` that comes from the salts. */
    fromSalts: Record<IonId, number>;
    /** The recipe's own salt-only ions, before any water. */
    recipe: Record<IonId, number>;
    tds: number;
    hasWater: boolean;
    profile: WaterProfile;
  };
  /** The screen showing; it follows the full site's tab, so switching views keeps your place. */
  screen: PhoneScreen;
  /** The Concentrates workflow chosen (DIY, Lotus drops or Peak Kitchen). */
  concentrateGoal: ConcentrateGoal;
  notice: string | null;
  /** The recipe card (App's recipe steps) is showing. */
  recipeCardOpen: boolean;
  actions: {
    pickRecipe: (value: string) => void;
    /** Saves the salts, and the waters with the batch when `withWaters` is set. */
    saveRecipe: (name: string, withWaters: boolean) => void;
    updateRecipe: (id: string, withWaters: boolean) => void;
    /** Clears the salts for a fresh recipe; waters and batch stay. */
    clearSalts: () => void;
    /** Deletes a saved recipe; the phone asks first. */
    deleteRecipe: (id: string) => void;
    downloadRecipe: () => void;
    importFile: (file: File) => void;
    reset: () => void;
    openRecipeCard: () => void;
    closeRecipeCard: () => void;
    updateSalt: (index: number, patch: Partial<SaltRow>) => void;
    changeLiters: (value: string) => void;
    changeUnit: (unit: VolumeUnit) => void;
    addWater: (input?: PhoneWaterInput) => MineralWaterEntry;
    updateWater: (id: string, patch: Partial<MineralWaterEntry>) => void;
    removeWater: (id: string) => void;
    updateAddition: (id: string, patch: Partial<MineralWaterEntry>) => void;
    removeAddition: (id: string) => void;
    importWaterFile: (id: string, file: File) => Promise<void>;
    saveLocalWaters: (waters: LocalWater[]) => void;
    loadCommunityWaters: () => void;
    openFullSite: () => void;
    dismissNotice: () => void;
    /** Opens Concentrates the way the full site's tab does (the recipe comes along). */
    showConcentrates: () => void;
    showRecipe: () => void;
    showLotus: () => void;
    /** Opens DIY "From a recipe" with the current recipe, ready to bottle. */
    makeConcentrate: () => void;
    setWaterCoversSalts: (on: boolean) => void;
    /** Opens the signature recipe's master concentrate in Concentrates, set to its own bottle. */
    openSignatureConcentrate: () => void;
    chooseConcentrateGoal: (goal: ConcentrateGoal) => void;
  };
};
