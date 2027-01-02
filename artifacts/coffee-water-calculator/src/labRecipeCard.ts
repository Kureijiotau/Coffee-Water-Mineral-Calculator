// The recipe card for the lab's Ion shapes tool: ion targets in, the app's own salt matching and saved recipe card out.
import { SALTS, ION_MAP, IONS, computeGH, computeIonTotals, computeKH, computeSaltIonPpmTotal, computeSaltMg, type IonId } from './waterData';
import { computeModeledTds } from './calculatorShared';
import { solveBoundedCoupledSaltTargets } from './watermancerSaltSolver';
import { buildRecipeShareCardSvg, createRecipeShareCardModel, embedWaterRecipeJsonInPng, rasterizeRecipeShareCard } from './waterRecipeImage';
import { recipeFilenameSlug, serializeRecipeFile } from './recipes';

/**
 * The everyday weighed salts, the same set the recipe card kit offers. Bicarbonate can only come with sodium or
 * potassium here: calcium carbonate and magnesium hydroxide need carbonated water and stay out.
 */
const LAB_SALT_IDS = ['mgso4', 'mgcl2', 'cacl2', 'caso4', 'nahco3', 'nacl', 'khco3', 'kcl'];
/** A salt under this many mg/L is left out: too little to weigh and no change worth tasting. */
const SMALLEST_SALT_PPM = 0.05;
const CATIONS: IonId[] = ['calcium', 'magnesium', 'sodium', 'potassium'];
const ANIONS: IonId[] = ['bicarbonate', 'chloride', 'sulfate'];

export type LabSaltMatch = {
  /** Anhydrous mg/L of each salt, as the app's salt targets hold it. */
  saltTargets: Record<string, number>;
  ions: Record<IonId, number>;
  tds: number;
  gh: number;
  kh: number;
  /** Ions the salts land more than 0.3 mg/L away from, since salts bring their ions in fixed pairs. */
  misses: { id: IonId; target: number; actual: number }[];
};

/** Salts for 1 L of RO water that come closest to the targets, each ion weighed by how far off it is in proportion. */
export function matchSaltsToIons(targets: Partial<Record<IonId, number>>): LabSaltMatch {
  const allowedSalts = SALTS.filter(salt => LAB_SALT_IDS.includes(salt.id));
  const weight = (id: IonId) => 1 / Math.max(1, targets[id] ?? 0) ** 2;
  const miss = (saltTargets: Record<string, number>) => {
    const ions = computeIonTotals(saltTargets, {}, 1);
    return IONS.reduce((sum, ion) => sum + weight(ion.id) * (ions[ion.id] - (targets[ion.id] ?? 0)) ** 2, 0);
  };
  const solved = solveBoundedCoupledSaltTargets({
    allowedSalts,
    fixedIonTotals: {},
    targetIons: targets,
    ionWeights: Object.fromEntries(IONS.map(ion => [ion.id, weight(ion.id)])),
    scoreCandidate: miss,
  })?.saltTargets ?? {};
  const saltTargets = Object.fromEntries(Object.entries(solved).filter(([, ppm]) => ppm >= SMALLEST_SALT_PPM));
  const ions = computeIonTotals(saltTargets, {}, 1);
  return {
    saltTargets,
    ions,
    tds: computeModeledTds(saltTargets),
    gh: computeGH(ions),
    kh: computeKH(ions),
    misses: [...CATIONS, ...ANIONS]
      .map(id => ({ id, target: targets[id] ?? 0, actual: ions[id] }))
      .filter(({ target, actual }) => Math.abs(actual - target) > 0.3),
  };
}

function weighedAmount(mg: number): string {
  if (mg >= 1000) return `${(mg / 1000).toFixed(2)} g`;
  // As the Brewer card: whole mg only where rounding stays under 0.5%, never "0 mg".
  const shown = mg >= 100 ? mg.toFixed(0) : mg >= 10 ? String(Number(mg.toFixed(1))) : mg >= 0.005 ? String(Number(mg.toFixed(2))) : '<0.01';
  return `${shown} mg`;
}

/** Match the salts, draw the app's recipe card for 1 L and download it with the recipe inside, ready to import. */
export async function saveLabRecipeCard({ name, targets, note }: {
  name: string;
  targets: Partial<Record<IonId, number>>;
  /** Shown after the batch size, e.g. the roast. */
  note?: string;
}): Promise<LabSaltMatch> {
  const match = matchSaltsToIons(targets);
  const salts = SALTS.filter(salt => (match.saltTargets[salt.id] ?? 0) > 0);
  const model = createRecipeShareCardModel({
    recipeName: name,
    batchLabel: ['1 L batch', 'Weighed salts', note].filter(Boolean).join(' · '),
    waterSteps: [{ label: 'RO / distilled water', name: 'Add purified water', amount: '1 L' }],
    saltTitle: '02 · Add the minerals in order',
    saltIntro: 'Add one salt at a time. Stir until fully dissolved before adding the next.',
    saltSteps: salts.map((salt, index) => {
      const form = salt.hydrationForms[salt.defaultFormIdx ?? 0];
      return {
        name: `${index + 1}. ${salt.name}`,
        formula: salt.formula,
        form: form.label,
        amount: weighedAmount(computeSaltMg(match.saltTargets[salt.id], 1, form.molarMass, salt.anhydrousMass)),
        contributionPpm: computeSaltIonPpmTotal(salt.id, match.saltTargets[salt.id]),
      };
    }),
    finalStep: 'Check that the water is clear and all minerals are fully dissolved. Proceed with your brew method and adjust extraction to taste.',
    tdsTarget: match.tds,
    analysis: {
      source: 'final-mixture',
      ions: [
        ...CATIONS.map(id => ({ id, name: ION_MAP[id].name, formula: ION_MAP[id].formula, value: match.ions[id], category: 'Cations' as const })),
        ...ANIONS.map(id => ({ id, name: ION_MAP[id].name, formula: ION_MAP[id].formula, value: match.ions[id], category: 'Anions' as const })),
      ],
      tds: match.tds,
      gh: match.gh,
      kh: match.kh,
    },
  });
  const rendered = buildRecipeShareCardSvg(model);
  const blob = await rasterizeRecipeShareCard(rendered.svg, rendered.width, rendered.height, 'png', 3);
  const payload = serializeRecipeFile({
    name,
    salts: Object.fromEntries(salts.map(salt => [salt.id, { target: String(match.saltTargets[salt.id]), formIdx: salt.defaultFormIdx ?? 0 }])),
    finishedWaterIons: match.ions,
    finishedWaterMetadata: { tds: match.tds },
  });
  const png = embedWaterRecipeJsonInPng(await blob.arrayBuffer(), payload);
  const url = URL.createObjectURL(new Blob([png], { type: 'image/png' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${recipeFilenameSlug(name)}.WATER.png`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
  return match;
}
