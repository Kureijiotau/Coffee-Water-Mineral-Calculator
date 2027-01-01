import { describe, expect, it } from 'vitest';
import { formatAmount, formatIon, formatWeigh, parseTyped, stepBatch, stepSaltTarget, stepWaterMl } from './phoneFormat';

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
  it('steps salt targets on a grid that widens as they grow', () => {
    expect(stepSaltTarget(0, 1)).toBe(0.5);
    expect(stepSaltTarget(9.5, 1)).toBe(10);
    expect(stepSaltTarget(10, 1)).toBe(11);
    expect(stepSaltTarget(12.3, 1)).toBe(13);
    expect(stepSaltTarget(50, 1)).toBe(55);
    expect(stepSaltTarget(10, -1)).toBe(9.5);
    expect(stepSaltTarget(11, -1)).toBe(10);
    expect(stepSaltTarget(12.3, -1)).toBe(12);
    expect(stepSaltTarget(55, -1)).toBe(50);
    expect(stepSaltTarget(0.2, -1)).toBe(0);
    expect(stepSaltTarget(0, -1)).toBe(0);
  });

  it('steps water volume within the batch', () => {
    expect(stepWaterMl(0, 1, 1000)).toBe(10);
    expect(stepWaterMl(95, 1, 1000)).toBe(100);
    expect(stepWaterMl(100, 1, 1000)).toBe(125);
    expect(stepWaterMl(100, -1, 1000)).toBe(90);
    expect(stepWaterMl(980, 1, 1000)).toBe(1000);
    expect(stepWaterMl(5, -1, 1000)).toBe(0);
  });

  it('steps the batch by quarters, never below one', () => {
    expect(stepBatch(1, 1)).toBe(1.25);
    expect(stepBatch(1, -1)).toBe(0.75);
    expect(stepBatch(0.25, -1)).toBe(0.25);
    expect(stepBatch(3.785, 1)).toBe(4);
  });
});
