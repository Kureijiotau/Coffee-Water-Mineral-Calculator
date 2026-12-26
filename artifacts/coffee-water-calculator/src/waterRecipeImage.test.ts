import { describe, expect, it } from 'vitest';
import {
  buildRecipeCardAdditionalIonRows,
  buildRecipeShareCardSvg,
  createRecipeShareCardModel,
  createWaterRecipeQrDataUrl,
  createWaterRecipeShareQrDataUrl,
  embedWaterRecipeJsonInPng,
  extractWaterRecipeJsonFromPng,
  extractWaterRecipeJsonFromQrText,
  rasterizeRecipeShareCard,
  wrapRecipeShareCardText,
} from './waterRecipeImage';
import { parseRecipeFile, serializeRecipeFile } from './recipes';
import {
  createWaterRecipeShareUrl,
  encodeWaterRecipeSharePayload,
} from './waterRecipeShare';
import {
  createTwoWaterRecipeCardQrPng,
  TWO_WATER_RECIPE_CARD_QR_TEXT,
  TWO_WATER_RECIPE_CARD_SHARE_TOKEN,
} from './testFixtures/twoWaterRecipeCard';
import { computeSupplementalIonTotals } from './waterData';
import { completeIonTotals } from './watermancerSolver';

const ONE_PIXEL_PNG = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='),
  character => character.charCodeAt(0),
);

describe('Watermancer image recipe metadata', () => {
  it('round-trips JSON inside a valid PNG container', () => {
    const json = JSON.stringify({
      kind: 'water-recipe',
      version: 1,
      name: 'Bright cup',
      ions: { calcium: 4.2, magnesium: 8.1 },
    });
    const output = embedWaterRecipeJsonInPng(ONE_PIXEL_PNG, json);

    expect(Array.from(output.slice(0, 8))).toEqual(Array.from(ONE_PIXEL_PNG.slice(0, 8)));
    expect(extractWaterRecipeJsonFromPng(output)).toBe(json);
  });

  it('keeps recipe-card payloads importable after PNG packaging', () => {
    const recipeText = serializeRecipeFile({
      name: 'Bright cup',
      salts: {
        mgso4: { target: '12.5', formIdx: 0 },
        nahco3: { target: '4', formIdx: 0 },
      },
    });
    const packaged = embedWaterRecipeJsonInPng(ONE_PIXEL_PNG, recipeText);
    const imported = parseRecipeFile(extractWaterRecipeJsonFromPng(packaged) ?? '');

    expect(imported?.name).toBe('Bright cup');
    expect(imported?.salts).toEqual({
      mgso4: { target: '12.5', formIdx: 0 },
      nahco3: { target: '4', formIdx: 0 },
    });
  });

  it('returns null for non-PNG input', () => {
    expect(extractWaterRecipeJsonFromPng(new TextEncoder().encode('{}'))).toBeNull();
  });

  it('extracts the exact recipe payload from the QR envelope', () => {
    const json = JSON.stringify({ kind: 'coffee-water-recipe', version: 1, name: 'QR card' });

    expect(extractWaterRecipeJsonFromQrText(`WMQR1:${json}`)).toBe(json);
    expect(extractWaterRecipeJsonFromQrText(json)).toBeNull();
  });

  it('keeps a deterministic two-water recovery QR fixture available', async () => {
    const first = await createTwoWaterRecipeCardQrPng();
    const second = await createTwoWaterRecipeCardQrPng();

    expect(first).toEqual(second);
    expect(first.slice(0, 8)).toEqual(
      Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
    expect(extractWaterRecipeJsonFromQrText(TWO_WATER_RECIPE_CARD_QR_TEXT)).toBe(
      TWO_WATER_RECIPE_CARD_SHARE_TOKEN,
    );
  });

  it('fits a large two-water multi-salt share payload in the recovery QR', async () => {
    const water = {
      id: 'water-a',
      name: 'Ty Nant',
      ions: {
        sodium: '116',
        potassium: '22',
        magnesium: '22.5',
        calcium: '3.7',
        chloride: '14',
        sulfate: '1',
        bicarbonate: '10',
      },
      metadata: { tds: '11.5', country: 'United Kingdom' },
      volumeMl: '650',
      sourceLocalId: 'community-1',
    };
    const payload = {
      kind: 'coffee-water-recipe-share' as const,
      version: 1 as const,
      name: 'Large QR regression',
      liters: '1.75',
      volumeUnit: 'liters' as const,
      rows: ['mgcl2', 'cacl2', 'nacl', 'kcl', 'mgso4', 'caso4', 'nahco3', 'khco3', 'mgcit', 'cacit']
        .map((target, index) => ({ target, formIdx: index % 2 })),
      mineralWaters: [
        water,
        {
          ...water,
          id: 'water-b',
          name: 'Vichy Célestins',
          volumeMl: '350',
          sourceLocalId: 'community-2',
          ions: { ...water.ions, sodium: '2989', bicarbonate: '235' },
        },
      ],
      additionWaters: [],
      finishedIons: {
        sodium: 900,
        potassium: 10,
        magnesium: 20,
        calcium: 10,
        chloride: 40,
        sulfate: 30,
        bicarbonate: 80,
        citrate: 10,
      },
    };

    await expect(
      createWaterRecipeQrDataUrl(encodeWaterRecipeSharePayload(payload)),
    ).resolves.toMatch(/^data:image\/png;base64,/);
    await expect(
      createWaterRecipeShareQrDataUrl(createWaterRecipeShareUrl(payload, 'https://example.com')),
    ).resolves.toMatch(/^data:image\/png;base64,/);
  });
});

const shareCardFixture = {
  recipeName: 'A long mineral recipe name that should remain completely visible',
  batchLabel: '2 L batch · Weighed salts',
  waterSteps: [
    { label: 'RO / distilled water', name: 'Add purified water', amount: '1.25 L' },
    { label: 'Base water', name: 'A very long named mineral water source', amount: '750 mL' },
  ],
  saltTitle: '02 · Add the minerals in order',
  saltIntro: 'Add one salt at a time. Stir until fully dissolved before adding the next.',
  saltSteps: [
    {
      name: '1. Magnesium chloride with an intentionally long product label',
      formula: 'MgCl₂',
      form: 'Hexahydrate',
      amount: '125.00 mg',
      contributionPpm: 36.2,
    },
    {
      name: '2. Baking soda',
      formula: 'NaHCO₃',
      form: 'Anhydrous',
      amount: '0.82 g',
      contributionPpm: 22,
      note: 'Last · add only after the other salts are clear',
    },
  ],
  mixingNote: 'Reserve 500 mL of the prepared water for the salt concentrate, then rinse the vessel into the batch.',
  finalStep: 'Check that the water is clear and all minerals are fully dissolved before brewing.',
  tdsTarget: 120,
  analysis: {
    ions: [
      { id: 'calcium', name: 'Calcium', formula: 'Ca²⁺', value: 12.3, category: 'Cations' as const },
      { id: 'magnesium', name: 'Magnesium', formula: 'Mg²⁺', value: 8.1, category: 'Cations' as const },
      { id: 'bicarbonate', name: 'Bicarbonate', formula: 'HCO₃⁻', value: 18.2, category: 'Anions' as const },
    ],
    tds: 98.6,
    gh: 54.3,
    kh: 14.9,
  },
  profile: {
    id: 'aiki-default',
    name: 'Aiki safe profile',
    source: 'Built-in safe profile',
    details: 'Published conservative ceilings for coffee water.',
    targets: [
      { id: 'calcium', name: 'Calcium', formula: 'Ca²⁺', value: 40 },
      { id: 'magnesium', name: 'Magnesium', formula: 'Mg²⁺', value: 12 },
    ],
  },
};

describe('Watermancer recipe share card', () => {
  it('wraps long words without truncating them', () => {
    expect(wrapRecipeShareCardText('Magnesium chloride', 10)).toEqual(['Magnesium', 'chloride']);
    expect(wrapRecipeShareCardText('Supercalifragilistic', 6)).toEqual(['Superc', 'alifra', 'gilist', 'ic']);
  });

  it('normalizes the serializable view model and grows for content', () => {
    const model = createRecipeShareCardModel({
      ...shareCardFixture,
      recipeName: '  ',
      saltSteps: [{ ...shareCardFixture.saltSteps[0], contributionPpm: Number.NaN }],
    });
    expect(model.recipeName).toBe('Mineral recipe');
    expect(model.saltSteps[0]?.contributionPpm).toBe(0);
    expect(model.profile?.name).toBe('Aiki safe profile');
    expect(model.profile?.targets[0]?.value).toBe(40);
    const short = buildRecipeShareCardSvg({
      ...shareCardFixture,
      saltSteps: [],
      mixingNote: undefined,
    });
    const long = buildRecipeShareCardSvg(shareCardFixture);
    expect(long.width).toBe(1200);
    expect(long.height).toBeGreaterThan(short.height);
    expect(long.svg).toContain('Magnesium chloride');
    expect(long.svg).not.toContain('TARGET PROFILE');
    expect(long.svg).not.toContain('Aiki safe profile');
    expect(long.svg).not.toContain('Published conservative ceilings');
    expect(long.svg).toContain('MIXING VESSEL');
    expect(long.svg).not.toContain('SHARE LINK');
    expect(long.svg).not.toContain('<image');
    expect(long.svg).not.toContain('QR');
    expect(long.svg).toContain('stroke="#4b6970" stroke-width="0.7" stroke-opacity="0.85" paint-order="stroke fill"');
    expect(long.svg).not.toContain('recipe-ion-text-shadow');
    expect(long.svg).not.toContain('…');
  });

  it('includes Citrates and Lactate rows for actual recipe inputs', () => {
    const lactatePpm = computeSupplementalIonTotals({ calact: 10 }).lactate;
    expect(lactatePpm).toBeGreaterThan(0.05);

    const recipeCardIonRows = buildRecipeCardAdditionalIonRows(
      completeIonTotals({ citrates: 3.4 }),
      lactatePpm,
    );
    expect(recipeCardIonRows).toEqual([
      {
        id: 'citrates',
        name: 'Citrates',
        formula: 'C₆H₅O₇³⁻',
        value: 3.4,
        category: 'Other modeled ions',
      },
      {
        id: 'lactate',
        name: 'Lactate',
        formula: 'C₃H₅O₃⁻',
        value: lactatePpm,
        category: 'Supplemental ions',
      },
    ]);

    const card = buildRecipeShareCardSvg({
      ...shareCardFixture,
      analysis: {
        ...shareCardFixture.analysis,
        ions: [...shareCardFixture.analysis.ions, ...recipeCardIonRows],
      },
    });
    const noRecipeIons = buildRecipeCardAdditionalIonRows(
      completeIonTotals({ citrates: 0 }),
      computeSupplementalIonTotals({ calact: 0 }).lactate,
    );
    const withoutSupplementalIons = buildRecipeShareCardSvg({
      ...shareCardFixture,
      analysis: {
        ...shareCardFixture.analysis,
        ions: [...shareCardFixture.analysis.ions, ...noRecipeIons],
      },
    });

    expect(card.svg).toContain('OTHER MODELED IONS');
    expect(card.svg).toContain('Citrates');
    expect(card.svg).toContain('3.4');
    expect(card.svg).toContain('SUPPLEMENTAL IONS');
    expect(card.svg).toContain('Lactate');
    expect(card.svg).toContain(lactatePpm.toFixed(1));
    expect(card.svg).toContain('mg/L');
    const svgHeight = Number(card.svg.match(/<svg[^>]*height="(\d+)"/)?.[1]);
    const lactateLabelY = Number(card.svg.match(/<text x="[^"]+" y="(\d+)"[^>]*>Lactate<\/text>/)?.[1]);
    expect(svgHeight).toBeGreaterThan(lactateLabelY);
    expect(card.svg.indexOf('APPROX. TDS')).toBeGreaterThan(card.svg.indexOf('Lactate'));
    expect(withoutSupplementalIons.svg).not.toContain('Citrates');
    expect(withoutSupplementalIons.svg).not.toContain('Lactate');
  });

  it('omits zero and non-finite Lactate, and zero Citrates', () => {
    const noCitrates = completeIonTotals({ citrates: 0 });

    for (const lactatePpm of [
      0,
      0.05,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      expect(buildRecipeCardAdditionalIonRows(noCitrates, lactatePpm)).toEqual([]);
    }

    const positiveLactatePpm = computeSupplementalIonTotals({ calact: 10 }).lactate;
    expect(buildRecipeCardAdditionalIonRows(noCitrates, positiveLactatePpm)).toEqual([
      {
        id: 'lactate',
        name: 'Lactate',
        formula: 'C₃H₅O₃⁻',
        value: positiveLactatePpm,
        category: 'Supplemental ions',
      },
    ]);
  });

  it('colors guide-card ion names and hardness metrics with their matching ion palette', () => {
    const svg = buildRecipeShareCardSvg({
      ...shareCardFixture,
      colorIonReferences: true,
    }).svg;

    expect(svg).toMatch(/fill="#fb923c"[^>]*>Calcium<\/text>/);
    expect(svg).toMatch(/fill="#fde047"[^>]*>GH<\/text>/);
    expect(svg).toMatch(/fill="#5eead4"[^>]*>KH<\/text>/);
    expect(svg).toContain('<tspan fill="#fde047">GH</tspan>');
    expect(svg).toContain('<tspan fill="#5eead4">KH</tspan>');
  });

  it('numbers each salt step once and shows the line above them', () => {
    const { svg } = buildRecipeShareCardSvg(shareCardFixture);

    expect(svg).toContain('>1. Magnesium chloride');
    expect(svg).not.toContain('1. 1.');
    expect(svg).toContain('Add one salt at a time.');
  });

  it('offers a saved concentrate in place of the salts, below them, when there is one', () => {
    const plain = buildRecipeShareCardSvg(shareCardFixture);
    expect(plain.svg).not.toContain('OR, INSTEAD OF THE SALTS');
    const card = buildRecipeShareCardSvg({
      ...shareCardFixture,
      concentrateAlternative: { name: 'Daily driver master', amount: '1.00 g · 20 drops' },
    });
    expect(card.svg).toContain('OR, INSTEAD OF THE SALTS');
    expect(card.svg).toContain('Daily driver master');
    expect(card.svg).toContain('1.00 g · 20 drops');
    expect(card.svg.indexOf('OR, INSTEAD OF THE SALTS')).toBeGreaterThan(card.svg.indexOf('>1. Magnesium chloride'));
    expect(card.height).toBeGreaterThan(plain.height);
  });

  it('exports a separate silica dose with its drop count, mass, and mg/L value', () => {
    const card = buildRecipeShareCardSvg({
      ...shareCardFixture,
      saltSteps: [{
        name: '1. Silica supplement',
        formula: 'SiO₂',
        form: 'Liquid · 12.5 mg/drop',
        amount: '3 drops · 37.5 mg',
        contributionPpm: 18.75,
        contributionLabel: 'mg/L',
      }],
    });

    expect(card.svg).toContain('Silica supplement');
    expect(card.svg).toContain('3 drops · 37.5 mg');
    expect(card.svg).toContain('18.8 mg/L');
    expect(card.svg).toContain('SiO₂');
    expect(card.svg).toContain('stroke="#7c6da8"');
    expect(card.svg).toContain('fill="#c4b5fd"');
  });

  it('labels target-profile analysis as a preview rather than a finished mix', () => {
    const targetPreview = buildRecipeShareCardSvg({
      ...shareCardFixture,
      analysis: {
        ...shareCardFixture.analysis,
        source: 'target-preview',
        ions: [
          { id: 'calcium', name: 'Calcium', formula: 'Ca²⁺', value: 40, category: 'Cations' },
          { id: 'magnesium', name: 'Magnesium', formula: 'Mg²⁺', value: 12, category: 'Cations' },
        ],
        tds: 52,
        gh: 149.3,
        kh: 0,
      },
    }).svg;

    expect(targetPreview).toContain('TARGET PREVIEW');
    expect(targetPreview).toContain('40.0');
    expect(targetPreview).toContain('TARGET TDS');
    expect(targetPreview).toContain('Estimated target TDS: 52.0 ppm');
    expect(targetPreview).not.toContain('FINAL MIX');
    expect(targetPreview).not.toContain('Estimated final TDS');
  });

  it('uses the browser-only rasterization contract explicitly', async () => {
    await expect(rasterizeRecipeShareCard('<svg />', 1200, 800)).rejects.toThrow(
      'can only be created in a browser',
    );
  });
});