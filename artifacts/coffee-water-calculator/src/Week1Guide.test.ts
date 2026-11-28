import { describe, expect, it } from 'vitest';
import { computeGH, computeIonTotals, computeKH, SALTS } from './waterData';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Week1Guide, { DAYS, equivalentSaltTarget } from './Week1Guide';
import { WEEK1_NEXT_STEPS } from './week1GuideRecipes';

describe('Robert Asami published Week 1 recipes', () => {
  const officialCopy = [
    "Intended to be closest to getting you started with materials you may already have at home. It should NOT be considered an end point. This recipe is based off of Holy Water but with more common household minerals. If you go out of order and jump straight to the end, you've done this wrong and haven't learned anything.",
    'The second recipe from the introductory blog post. This recipe is intended to create contrast with the Day 1 recipe. It should NOT be considered an end point. It is intended for lighter washed coffees, but is flexible to work with most light roasts. There is a lot of calcium to dissolve, you will likely need to stir it up quite well overnight.',
    'This recipe starts to touch on blending minerals. Consider how you like this water vs. the day 2 recipe; this recipe gauges how you feel about magnesium.',
    "Compared to the Day 3 recipe, we've flipped the primary GH mineral and are leaning heavier towards calcium. At this point, consider which way you lean - preferring calcium or magnesium.",
    "Now we're playing with alternative minerals. For example, we used epsom salt as the Mg source; you could swap it for magnesium chloride flakes. Note that this requires different calculations, and this specific example introduces more chlorides (when used with CaCl2).",
    "We're adding more complexity, and starting to introduce minerals that don't quite fit the GH/KH paradigm so far.",
    "If you skipped the first 6 days and expect this to be the best recipe, that is not the goal of this sequence. Now we're going for a different effect.",
  ];
  const officialNextSteps = "After going through the above recipes, you may have some opinions such as: \"I liked epsom salt more than CaCl2\", \"I can/can't see myself regularly working with recipes using many mineral sources\", \"I had a clear favorite recipe for my beans + grinder.\" Some things to try from here: Take your favorite recipe and iterate on it. Raise or lower buffer (KH) - we mostly stuck to 15KH, but you could go as low as 5. Try varying mineral sources - you may find a certain brand/source of sea salt tastes different. Find a \"base\" recipe for different bean types - for example, if you like your naturals to express juicy and fruity, you may seek a base water for that style, compared to a bright and floral base water for washed coffees.";

  it('uses the official day headings, method labels, and source wording verbatim', () => {
    DAYS.forEach((day, index) => {
      expect(day.title).toBe(`Day ${index + 1} pourover recipe`);
      expect(day.subtitle).toBe('Pourover/Filter');
      expect(day.description).toBe(officialCopy[index]);
    });
    const nextSteps = `${WEEK1_NEXT_STEPS.opinions} ${WEEK1_NEXT_STEPS.thingsToTryLead} ${WEEK1_NEXT_STEPS.thingsToTry.join(' ')}`;
    expect(nextSteps).toBe(officialNextSteps);
  });

  it('carries every published header, per-salt line, remark and source link', () => {
    expect(DAYS.map(day => day.header)).toEqual([
      '60GH/15KH', '40GH/15KH', '60GH/15KH', '60GH/15KH', '60GH/15KH', '45GH/15KH/15ppm NaCl', '30GH/10KH, 20ppm NaCl',
    ]);
    expect(DAYS[0].ingredients[0].remark).toBe('(ehh, call it 0.15g)');
    expect(DAYS[0].source?.href).toBe('https://www.robertasami.com/water');
    expect(DAYS[1].source?.href).toBe('https://www.robertasami.com/coffee/water-you-doing');
    expect(DAYS.slice(2).every(day => !day.source)).toBe(true);
    expect(DAYS[5].doseNote).toBe('(good luck measuring these tiny doses)');
    expect(DAYS[6].doseNote).toBe('(good luck measuring these tiny doses)');
    expect(DAYS[5].ingredients.map(item => `${item.breakdown} ${item.name}`)).toEqual([
      '15ppm GH magnesium chloride', '15ppm GH epsom salt', '15ppm GH calcium chloride anhydrous',
      '10ppm KH sodium bicarbonate', '5ppm KH potassium bicarbonate', '15ppm sodium chloride',
    ]);
  });

  it('shows Robert’s words and leaves out the old app prompts', () => {
    const html = renderToStaticMarkup(createElement(Week1Guide, { onApplyRecipe: () => {} }));
    expect(html).toContain('Rasami’s week 1 filter recipes');
    expect(html).toContain('60GH/15KH');
    expect(html).toContain('(ehh, call it 0.15g)');
    expect(html).toContain('Based off of Holy Water');
    expect(html).not.toContain('WATERMANCER TASTING PROMPT');
    expect(html).not.toContain('WATERMANCER NOTE');
  });

  const publishedMasses = [
    { mgso4: 148, nahco3: 25 },
    { cacl2: 44, nahco3: 25 },
    { mgso4: 100, cacl2: 22, nahco3: 25 },
    { mgso4: 50, cacl2: 44, nahco3: 25 },
    { mgso4: 74, cacl2: 33, khco3: 30 },
    { mgcl2: 30, mgso4: 37, cacl2: 17, nahco3: 17, khco3: 10, nacl: 15 },
    { mgso4: 37, cacl2: 17, nahco3: 8, khco3: 10, nacl: 20 },
  ];

  publishedMasses.forEach((masses, index) => {
    it(`preserves the published physical salt masses for Day ${index + 1}`, () => {
      const day = DAYS[index];
      expect(Object.keys(day.targets).sort()).toEqual(Object.keys(masses).sort());
      for (const [id, mass] of Object.entries(masses)) {
        const salt = SALTS.find(item => item.id === id)!;
        const form = salt.hydrationForms[day.formIdx[id]];
        expect(day.targets[id] * form.molarMass / salt.anhydrousMass).toBeCloseTo(mass!, 3);
      }
    });
  });

  it('keeps Day 5 on the published potassium buffer and labels Day 6 contributions correctly', () => {
    expect(DAYS[4].targets.nahco3).toBeUndefined();
    expect(DAYS[4].displayTargets.khco3).toBe('15ppm KH');
    expect(DAYS[5].displayTargets.mgcl2).toBe('15ppm GH');
    expect(DAYS[5].displayTargets.nahco3).toBe('10ppm KH');
  });
});

describe('Robert Asami Day 5 mineral swap', () => {
  it('preserves the magnesium GH contribution when swapping Epsom for magnesium chloride', () => {
    const swappedTarget = equivalentSaltTarget('mgso4', 'mgcl2', 'magnesium', 36.153);
    const originalGh = computeGH(computeIonTotals({ mgso4: 36.153 }, {}, 1));
    const swappedGh = computeGH(computeIonTotals({ mgcl2: swappedTarget }, {}, 1));

    expect(swappedTarget).toBeGreaterThan(0);
    expect(swappedGh).toBeCloseTo(originalGh, 5);
  });

  it('preserves the bicarbonate KH contribution when swapping sodium for potassium bicarbonate', () => {
    const swappedTarget = equivalentSaltTarget('nahco3', 'khco3', 'bicarbonate', 25);
    const originalKh = computeKH(computeIonTotals({ nahco3: 25 }, {}, 1));
    const swappedKh = computeKH(computeIonTotals({ khco3: swappedTarget }, {}, 1));

    expect(swappedTarget).toBeGreaterThan(0);
    expect(swappedKh).toBeCloseTo(originalKh, 5);
  });
});