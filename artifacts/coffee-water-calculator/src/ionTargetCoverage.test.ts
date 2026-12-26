import { describe, expect, it } from 'vitest';
import { ionTargetCoverage } from './WatermancerCompactReadings';

describe('ion chip fill bars', () => {
  it('fills toward the target and stops at full', () => {
    expect(ionTargetCoverage(0, 20)).toBe(0);
    expect(ionTargetCoverage(5, 20)).toBe(25);
    expect(ionTargetCoverage(20, 20)).toBe(100);
    expect(ionTargetCoverage(32, 20)).toBe(100);
  });

  it('treats an ion with no target as full once it is present', () => {
    expect(ionTargetCoverage(0, 0)).toBe(0);
    expect(ionTargetCoverage(0.04, 0)).toBe(0);
    expect(ionTargetCoverage(3, 0)).toBe(100);
  });
});
