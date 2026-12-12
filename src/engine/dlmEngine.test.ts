import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, getMinPilotKw, runSimulation } from './dlmEngine';

describe('GridCharge DLM Physics Engine', () => {
  it('calculates IEC 61851 6A minimum pilot power accurately', () => {
    expect(getMinPilotKw(7.4)).toBeCloseTo(1.38, 2);
    expect(getMinPilotKw(11)).toBeCloseTo(4.16, 2);
    expect(getMinPilotKw(22)).toBeCloseTo(4.16, 2);
  });

  it('produces 96 15-minute intervals and detects uncontrolled transformer overload', () => {
    const result = runSimulation(DEFAULT_CONFIG);
    expect(result.intervals).toHaveLength(96);
    expect(result.uncontrolled.overloadIntervals).toBeGreaterThan(0);
    expect(result.uncontrolled.requiresTransformerUpgrade).toBe(true);
  });

  it('keeps DLM strategies strictly within transformer continuous active power cap', () => {
    const result = runSimulation(DEFAULT_CONFIG);
    expect(result.dlmEqual.overloadIntervals).toBe(0);
    expect(result.dlmSmart.overloadIntervals).toBe(0);
    expect(result.dlmEqual.peakGridImportKw).toBeLessThanOrEqual(result.transformerActiveCapKw + 0.05);
    expect(result.dlmSmart.peakGridImportKw).toBeLessThanOrEqual(result.transformerActiveCapKw + 0.05);
  });

  it('avoids transformer upgrade CapEx under DLM when uncontrolled overloads', () => {
    const result = runSimulation(DEFAULT_CONFIG);
    expect(result.dlmSmart.avoidedCapexUsd).toBeGreaterThan(0);
    expect(result.dlmSmart.fulfillmentPct).toBeGreaterThan(95);
  });

  it('reduces daily energy cost under Smart TOU DLM compared to uncontrolled charging', () => {
    const result = runSimulation({
      ...DEFAULT_CONFIG,
      siteType: 'residential',
      peakBuildingLoadKw: 145,
      solarPvKwp: 40,
    });
    expect(result.dlmSmart.dailyEnergyCostUsd).toBeLessThanOrEqual(
      result.uncontrolled.dailyEnergyCostUsd,
    );
  });
});
