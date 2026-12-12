import type { SimulationConfig, SimulationInputs, SimulationResult } from './dlmEngine';

export function createScenarioReport(
  config: SimulationConfig,
  inputs: SimulationInputs,
  result: SimulationResult,
  generatedAt = new Date().toISOString(),
): string {
  return JSON.stringify(
    {
      reportSchema: 'gridcharge-dlm-scenario-report/v1',
      generatedAt,
      project: {
        name: 'GridCharge DLM Screening Studio',
        url: 'https://caganaydinoglu.github.io/gridcharge-dlm/',
        source: 'https://github.com/caganaydinoglu/gridcharge-dlm',
      },
      modelScope: {
        timeStepMinutes: 15,
        intervalsPerDay: 96,
        staticImportLimitKw: result.transformerActiveCapKw,
        staticLimitFormula: 'transformer nameplate kVA × entered power factor × entered percentage',
        limitations: [
          'Screening estimate only; not a transformer thermal or ageing calculation.',
          'Does not model voltage, phase imbalance, harmonics, protection, utility constraints, or live charger control.',
          'Synthetic site profiles are illustrative; tariff dispatch is heuristic, not optimized.',
          'Energy cost covers EV energy only and excludes demand charges and building bills.',
        ],
      },
      dataSources: {
        siteProfile: inputs.siteProfile ? 'imported CSV' : 'synthetic archetype',
        vehicleSessions: inputs.vehicleSessions ? 'imported CSV' : 'synthetic fleet',
      },
      inputs: {
        simulationSettings: config,
        siteProfile: inputs.siteProfile ?? null,
        vehicleSessions: inputs.vehicleSessions?.map((session, index) => ({
          session: index + 1,
          arrivalStep: session.arrivalStep,
          departureStep: session.departureStep,
          batteryCapacityKwh: session.batteryCapacityKwh,
          initialSocPct: session.initialSocPct,
          energyNeedKwh: session.energyNeedKwh,
          maxChargeKw: session.maxChargeKw,
        })) ?? null,
      },
      results: {
        strategies: {
          uncontrolled: result.uncontrolled,
          equalShareDlm: result.dlmEqual,
          smartSolarTouDlm: result.dlmSmart,
        },
        intervals: result.intervals.map((point) => ({
          time: point.timeLabel,
          staticLimitKw: point.transformerCapKw,
          buildingKw: point.buildingLoadKw,
          solarKw: point.solarPvKw,
          uncontrolledEvKw: point.evLoadUncontrolledKw,
          equalShareEvKw: point.evLoadDlmEqualKw,
          smartSolarTouEvKw: point.evLoadDlmSmartKw,
          uncontrolledGridImportKw: point.netGridUncontrolledKw,
          equalShareGridImportKw: point.netGridDlmEqualKw,
          smartSolarTouGridImportKw: point.netGridDlmSmartKw,
          activeVehicles: point.activeEvsCount,
          queuedVehicles: point.queuedEvsCount,
          tariffPerKwh: point.tariffUsdPerKwh,
          gridCarbonGramsPerKwh: point.gridCarbonGPerKwh,
        })),
      },
      sharingNote: 'This downloaded report contains imported site-profile values and vehicle-session parameters when provided. Review it before sharing.',
    },
    null,
    2,
  );
}
