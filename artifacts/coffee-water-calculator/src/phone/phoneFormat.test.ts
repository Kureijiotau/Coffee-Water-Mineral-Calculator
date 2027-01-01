import { describe, expect, it } from 'vitest';
import { formatAmount, formatIon, formatWeigh, parseTyped, saltMgDecimals, stepBatch, stepWaterMl, stepWhole } from './phoneFormat';

describe('phone formatting', () => {
  it('trims trailing zeros', () => {
    expect(formatAmount(12.5)).toBe('12.5');
    expect(formatAmount(40)).toBe('40');
    expect(formatAmount(0.125, 2)).toBe('0.13');
    expect(formatAmount(-0.0001)).toBe('0');
  });

  it('reads ions to one decimal', () => {
    expect(formatIon(3.456)).toBe('3.5');
    expect(formatIon(0)).toBe('0');
    expect(formatIon(1234.4)).toBe('1234');
  });

  it('weighs in mg below a gram and grams above', () => {
    expect(formatWeigh(4.236)).toEqual({ value: '4.24', unit: 'mg' });
    expect(formatWeigh(123.44)).toEqual({ value: '123.4', unit: 'mg' });
    expect(formatWeigh(1234)).toEqual({ value: '1.234', unit: 'g' });
    expect(formatWeigh(12345)).toEqual({ value: '12.35', unit: 'g' });
  });

  it('parses typed numbers, commas included', () => {
    expect(parseTyped('12,5')).toBe(12.5);
    expect(parseTyped(' 3 ')).toBe(3);
    expect(parseTyped('')).toBeNull();
    expect(parseTyped('abc')).toBeNull();
    expect(parseTyped('-2')).toBeNull();
  });
});

describe('phone steppers', () => {
  it('steps salts one whole unit at a time, from the value as shown', () => {
    expect(stepWhole(0, 1)).toBe(1);
    expect(stepWhole(12, 1)).toBe(13);
    expect(stepWhole(12, -1)).toBe(11);
    expect(stepWhole(12.3, 1)).toBe(13);
    expect(stepWhole(12.3, -1)).toBe(12);
    expect(stepWhole(0.2, -1)).toBe(0);
    expect(stepWhole(0, -1)).toBe(0);
    // 41.96 mg reads as 42 on screen, so one tap goes to 43 or 41.
    expect(stepWhole(41.96, 1, 1)).toBe(43);
    expect(stepWhole(41.96, -1, 1)).toBe(41);
    // A stored target can miss a whole mg by a hair; it still steps a full 1.
    expect(stepWhole(42.0011, 1, 1)).toBe(43);
    expect(stepWhole(41.9989, -1, 1)).toBe(41);
    expect(saltMgDecimals(9.5)).toBe(2);
    expect(saltMgDecimals(10)).toBe(1);
  });

  it('steps water volume 1 mL at a time within the batch', () => {
    expect(stepWaterMl(0, 1, 1000)).toBe(1);
    expect(stepWaterMl(95, 1, 1000)).toBe(96);
    expect(stepWaterMl(100, -1, 1000)).toBe(99);
    expect(stepWaterMl(99.6, 1, 1000)).toBe(101);
    expect(stepWaterMl(1000, 1, 1000)).toBe(1000);
    expect(stepWaterMl(0, -1, 1000)).toBe(0);
  });

  it('steps the batch by quarters, never below one', () => {
    expect(stepBatch(1, 1)).toBe(1.25);
    expect(stepBatch(1, -1)).toBe(0.75);
    expect(stepBatch(0.25, -1)).toBe(0.25);
    expect(stepBatch(3.785, 1)).toBe(4);
  });
});
