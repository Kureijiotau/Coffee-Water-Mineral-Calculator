import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CUSTOM_BOTTLE_VOLUME_ML,
  MAX_CONCENTRATE_BOTTLE_VOLUME_ML,
  MIN_CONCENTRATE_BOTTLE_VOLUME_ML,
  parseCustomBottleVolumeMl,
} from './concentrateBottleVolume';

describe('custom concentrate bottle volume', () => {
  it('accepts the supported minimum and maximum whole-milliliter sizes', () => {
    expect(parseCustomBottleVolumeMl(String(MIN_CONCENTRATE_BOTTLE_VOLUME_ML)))
      .toBe(MIN_CONCENTRATE_BOTTLE_VOLUME_ML);
    expect(parseCustomBottleVolumeMl(String(MAX_CONCENTRATE_BOTTLE_VOLUME_ML)))
      .toBe(MAX_CONCENTRATE_BOTTLE_VOLUME_ML);
    expect(DEFAULT_CUSTOM_BOTTLE_VOLUME_ML).toBeGreaterThan(MIN_CONCENTRATE_BOTTLE_VOLUME_ML);
    expect(DEFAULT_CUSTOM_BOTTLE_VOLUME_ML).toBeLessThan(MAX_CONCENTRATE_BOTTLE_VOLUME_ML);
  });

  it.each(['', '   ', '9', '501', '12.5', '-20', 'abc'])(
    'rejects invalid custom volume %j',
    value => expect(parseCustomBottleVolumeMl(value)).toBeNull(),
  );
});
