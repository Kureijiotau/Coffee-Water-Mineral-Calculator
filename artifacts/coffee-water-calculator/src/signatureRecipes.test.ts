import { describe, expect, it } from 'vitest';
import { DAILY_DRIVER, SIGNATURE_RECIPE_PICKER_GROUP, findSignatureRecipe } from './signatureRecipes';
import { SALTS } from './waterData';

/** mg of the form weighed per litre, from the recipe's anhydrous mg/L target. */
function weighedMgPerLiter(saltId: string): number {
  const entry = DAILY_DRIVER.salts[saltId];
  const salt = SALTS.find(item => item.id === saltId)!;
  return Number(entry.target) * salt.hydrationForms[entry.formIdx].molarMass / salt.anhydrousMass;
}

describe('Daily driver', () => {
  it('weighs 11, 24, 5 and 2 mg of the salts per litre, in the forms on the card', () => {
    expect(weighedMgPerLiter('mgso4')).toBeCloseTo(11, 2);
    expect(weighedMgPerLiter('mgcl2')).toBeCloseTo(24, 2);
    expect(weighedMgPerLiter('nacl')).toBeCloseTo(5, 2);
    expect(weighedMgPerLiter('kcl')).toBeCloseTo(2, 2);
    const forms = Object.fromEntries(Object.entries(DAILY_DRIVER.salts).map(([id, entry]) => (
      [id, SALTS.find(salt => salt.id === id)!.hydrationForms[entry.formIdx].label]
    )));
    expect(forms).toEqual({ mgso4: 'Heptahydrate (Epsom)', mgcl2: 'Hexahydrate', nacl: 'Anhydrous', kcl: 'Anhydrous' });
  });

  it('pours 34 mL of Evian into a 1 L batch', () => {
    expect(DAILY_DRIVER.sourceWaters?.liters).toBe('1');
    expect(DAILY_DRIVER.sourceWaters?.mineralWaters).toEqual([expect.objectContaining({ name: 'Evian', volumeMl: '34' })]);
  });

  it('makes the finished water on the recipe card', () => {
    const ions = DAILY_DRIVER.finishedWaterIons!;
    expect(ions.calcium).toBeCloseTo(2.72, 2);
    expect(ions.magnesium).toBeCloseTo(4.84, 2);
    expect(ions.sodium).toBeCloseTo(2.19, 2);
    expect(ions.potassium).toBeCloseTo(1.08, 2);
    expect(ions.bicarbonate).toBeCloseTo(12.24, 2);
    expect(ions.chloride).toBeCloseTo(12.35, 2);
    expect(ions.sulfate).toBeCloseTo(4.76, 2);
    const tds = Object.values(ions).reduce((sum, value) => sum + (value ?? 0), 0);
    expect(tds).toBeCloseTo(40.2, 1);
  });

  it('bottles the same salts in the master concentrate: one gram makes one litre', () => {
    const { bottleG, makesLiters, salts } = DAILY_DRIVER.about.concentrate;
    expect(bottleG / makesLiters).toBe(1);
    for (const salt of salts) {
      expect(salt.grams).toBeCloseTo(weighedMgPerLiter(salt.saltId) * makesLiters / 1000, 2);
    }
    expect(salts.reduce((sum, salt) => sum + salt.grams, 0)).toBeCloseTo(10.5, 2);
  });

  it('is listed and found by its id', () => {
    expect(SIGNATURE_RECIPE_PICKER_GROUP.options).toEqual([{ value: 'recipe:daily-driver', label: 'Daily driver', flair: 'signature' }]);
    expect(SIGNATURE_RECIPE_PICKER_GROUP.flair).toBe('signature');
    expect(findSignatureRecipe('daily-driver')).toBe(DAILY_DRIVER);
    expect(findSignatureRecipe('kimoi')).toBeUndefined();
  });
});
