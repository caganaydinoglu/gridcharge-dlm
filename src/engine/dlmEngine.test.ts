import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, getMinPilotKw, runSimulation } from './dlmEngine';

describe('GridCharge DLM Physics Engine', () => {
  it('calculates IEC 61851 6A minimum pilot power accurately', () => {
    expect(getMinPilotKw(7.4)).toBeCloseTo(1.38, 2);
    expect(getMinPilotKw(11)).toBeCloseTo(4.16, 2);
    expect(getMinPilotKw(22)).toBeCloseTo(4.16, 2);
  });

  it('rejects invalid settings and imported data before calculating metrics', () => {
    expect(() => runSimulation({ ...DEFAULT_CONFIG, transformerKva: 0 })).toThrow('Transformer rating');
    expect(() => runSimulation({ ...DEFAULT_CONFIG, powerFactor: Number.NaN })).toThrow('finite number');
    expect(() =>
      runSimulation(DEFAULT_CONFIG, {
        siteProfile: Array.from({ length: 96 }, (_, index) => ({
          timeLabel: String(Math.floor(index / 4)).padStart(2, '0') + ':' + String((index % 4) * 15).padStart(2, '0'),
          buildingLoadKw: index === 20 ? Number.NaN : 0,
          solarPvKw: 0,
          tariffUsdPerKwh: 0,
          gridCarbonGPerKwh: 0,
        })),
      }),
    ).toThrow('finite and non-negative');
  });

  it('produces 96 intervals and detects uncontrolled static-limit exceedance', () => {
    const result = runSimulation(DEFAULT_CONFIG);
    expect(result.intervals).toHaveLength(96);
    expect(result.uncontrolled.limitExceedanceIntervals).toBeGreaterThan(0);
    expect(result.uncontrolled.exceedsStaticLimit).toBe(true);
  });

  it('keeps DLM strategies within the entered static site-import threshold', () => {
    const result = runSimulation(DEFAULT_CONFIG);
    expect(result.dlmEqual.limitExceedanceIntervals).toBe(0);
    expect(result.dlmSmart.limitExceedanceIntervals).toBe(0);
    expect(result.dlmEqual.peakGridImportKw).toBeLessThanOrEqual(result.transformerActiveCapKw + 0.05);
    expect(result.dlmSmart.peakGridImportKw).toBeLessThanOrEqual(result.transformerActiveCapKw + 0.05);
  });

  it('keeps controlled charging below the static threshold in the default scenario', () => {
    const result = runSimulation(DEFAULT_CONFIG);
    expect(result.dlmSmart.exceedsStaticLimit).toBe(false);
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
