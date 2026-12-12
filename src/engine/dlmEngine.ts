export type SiteType = 'residential' | 'office' | 'commercial';
export type SeasonType = 'summer' | 'equinox' | 'winter';
export type ControlStrategy = 'uncontrolled' | 'dlm_equal' | 'dlm_smart';
export type BayStatus = 'idle' | 'charging' | 'taper' | 'queued' | 'complete';

export interface SimulationConfig {
  // Transformer & Grid
  transformerKva: number;
  powerFactor: number;
  continuousLimitPct: number; // IEC 60076 / NEC continuous thermal derating

  // Building Baseload
  siteType: SiteType;
  peakBuildingLoadKw: number;

  // Solar PV
  solarPvKwp: number;
  season: SeasonType;
  pvPerformanceRatio: number;

  // EVSE & Fleet
  numChargers: number;
  chargerPowerKw: number; // 7.4 (1P), 11 (3P), 22 (3P)
  numVehicles: number;
  batteryCapacityKwh: number;
  avgEnergyNeedKwh: number;
  chargerEfficiency: number;

  // Tariffs & CapEx
  offPeakRateUsd: number;
  midPeakRateUsd: number;
  peakRateUsd: number;
  upgradeCostPerKvaUsd: number;
}

export interface BaySnapshot {
  bayId: number;
  status: BayStatus;
  powerKw: number;
  socPct: number;
}

export interface IntervalPoint {
  step: number; // 0..95
  timeLabel: string;
  hour: number;
  transformerCapKw: number;
  buildingLoadKw: number;
  solarPvKw: number;
  evLoadUncontrolledKw: number;
  evLoadDlmEqualKw: number;
  evLoadDlmSmartKw: number;
  netGridUncontrolledKw: number;
  netGridDlmEqualKw: number;
  netGridDlmSmartKw: number;
  activeEvsCount: number;
  queuedEvsCount: number;
  tariffUsdPerKwh: number;
  gridCarbonGPerKwh: number;
  smartBays: BaySnapshot[];
  equalBays: BaySnapshot[];
}

export interface StrategyMetrics {
  strategy: ControlStrategy;
  label: string;
  peakGridImportKw: number;
  peakTransformerUtilPct: number;
  overloadIntervals: number;
  maxOverloadKw: number;
  totalEvEnergyDeliveredKwh: number;
  totalEvEnergyRequestedKwh: number;
  fulfillmentPct: number;
  solarToEvKwh: number;
  solarSelfConsumptionPct: number;
  dailyEnergyCostUsd: number;
  dailyCo2Kg: number;
  requiresTransformerUpgrade: boolean;
  requiredUpgradeKva: number;
  avoidedCapexUsd: number;
}

export interface SiteProfilePoint {
  timeLabel: string;
  buildingLoadKw: number;
  solarPvKw: number;
  tariffUsdPerKwh: number;
  gridCarbonGPerKwh: number;
}

export interface VehicleSessionInput {
  id: string;
  arrivalStep: number;
  departureStep: number;
  batteryCapacityKwh: number;
  initialSocPct: number;
  energyNeedKwh: number;
  maxChargeKw: number;
}

export interface SimulationInputs {
  siteProfile?: SiteProfilePoint[];
  vehicleSessions?: VehicleSessionInput[];
}

export interface SimulationResult {
  config: SimulationConfig;
  transformerActiveCapKw: number;
  minPilotKwPerEv: number;
  intervals: IntervalPoint[];
  uncontrolled: StrategyMetrics;
  dlmEqual: StrategyMetrics;
  dlmSmart: StrategyMetrics;
}

export const DEFAULT_CONFIG: SimulationConfig = {
  transformerKva: 250,
  powerFactor: 0.92,
  continuousLimitPct: 85,
  siteType: 'office',
  peakBuildingLoadKw: 135,
  solarPvKwp: 90,
  season: 'equinox',
  pvPerformanceRatio: 0.82,
  numChargers: 16,
  chargerPowerKw: 11,
  numVehicles: 16,
  batteryCapacityKwh: 65,
  avgEnergyNeedKwh: 32,
  chargerEfficiency: 0.9,
  offPeakRateUsd: 0.09,
  midPeakRateUsd: 0.16,
  peakRateUsd: 0.28,
  upgradeCostPerKvaUsd: 380,
};

export const SITE_PRESETS: Record<
  SiteType,
  { label: string; description: string; defaultPeakKw: number; arrivalMeanHour: number; stayHours: number }
> = {
  residential: {
    label: 'Residential',
    description: 'Evening baseload peak (18:00–22:00); overnight EV dwell.',
    defaultPeakKw: 145,
    arrivalMeanHour: 18.5,
    stayHours: 11.5,
  },
  office: {
    label: 'Workplace',
    description: 'Daytime HVAC/office load (09:00–17:00); aligned with Solar PV.',
    defaultPeakKw: 135,
    arrivalMeanHour: 8.5,
    stayHours: 8.5,
  },
  commercial: {
    label: 'Commercial',
    description: 'Sustained midday-to-evening load; shorter dwell & high turnover.',
    defaultPeakKw: 160,
    arrivalMeanHour: 11.0,
    stayHours: 4.5,
  },
};

/**
 * IEC 61851 minimum pilot current is 6 A:
 * 1-phase 230 V: 6 A * 230 V = 1.38 kW
 * 3-phase 400 V: sqrt(3) * 400 V * 6 A = 4.16 kW
 */
export function getMinPilotKw(chargerPowerKw: number): number {
  return chargerPowerKw <= 7.4 ? 1.38 : 4.16;
}

export function formatStepTime(step: number): string {
  const totalMinutes = step * 15;
  const hh = Math.floor(totalMinutes / 60)
    .toString()
    .padStart(2, '0');
  const mm = (totalMinutes % 60).toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getBuildingLoadFactor(siteType: SiteType, hour: number): number {
  if (siteType === 'residential') {
    const morning = 0.25 * Math.exp(-Math.pow((hour - 7.5) / 1.8, 2));
    const evening = 0.72 * Math.exp(-Math.pow((hour - 19.75) / 2.6, 2));
    return Math.min(1, 0.28 + morning + evening);
  }
  if (siteType === 'office') {
    const workday = 0.78 * Math.exp(-Math.pow((hour - 13.0) / 4.2, 2));
    return Math.min(1, 0.22 + workday);
  }
  const plateau = 0.72 / (1 + Math.exp(-1.5 * (hour - 9.5))) / (1 + Math.exp(1.5 * (hour - 21.5)));
  return Math.min(1, 0.26 + plateau);
}

export function getSolarPvKw(
  solarPvKwp: number,
  season: SeasonType,
  pvPerformanceRatio: number,
  hour: number,
): number {
  if (solarPvKwp <= 0) return 0;
  const seasonParams: Record<SeasonType, { sunrise: number; sunset: number; peakFactor: number }> = {
    summer: { sunrise: 5.5, sunset: 19.5, peakFactor: 0.96 },
    equinox: { sunrise: 6.25, sunset: 18.25, peakFactor: 0.85 },
    winter: { sunrise: 7.25, sunset: 16.75, peakFactor: 0.62 },
  };
  const { sunrise, sunset, peakFactor } = seasonParams[season];
  if (hour <= sunrise || hour >= sunset) return 0;

  const dayFraction = (hour - sunrise) / (sunset - sunrise);
  const irradianceShape = Math.sin(Math.PI * dayFraction);
  return solarPvKwp * pvPerformanceRatio * peakFactor * Math.pow(irradianceShape, 1.15);
}

export function getTariffAndCarbon(
  hour: number,
  config: SimulationConfig,
): { tariff: number; carbonGPerKwh: number } {
  let tariff = config.midPeakRateUsd;
  if (hour >= 23 || hour < 7) {
    tariff = config.offPeakRateUsd;
  } else if (hour >= 17 && hour < 22) {
    tariff = config.peakRateUsd;
  }

  const solarDip = 120 * Math.exp(-Math.pow((hour - 13.0) / 3.0, 2));
  const eveningRamp = 75 * Math.exp(-Math.pow((hour - 19.5) / 2.2, 2));
  const carbonGPerKwh = Math.round(420 - solarDip + eveningRamp);

  return { tariff, carbonGPerKwh };
}

interface VehicleSession {
  id: number;
  bayId: number;
  arrivalStep: number;
  departureStep: number;
  batteryCapacityKwh: number;
  initialEnergyKwh: number;
  targetEnergyKwh: number;
  deliveredEnergyKwh: number;
  maxChargeKw: number;
}

function buildFleetSessions(config: SimulationConfig, imported?: VehicleSessionInput[]): VehicleSession[] {
  if (imported?.length) {
    return imported.map((session, index) => ({
      id: index,
      bayId: 0,
      arrivalStep: session.arrivalStep,
      departureStep: session.departureStep,
      batteryCapacityKwh: session.batteryCapacityKwh,
      initialEnergyKwh: session.batteryCapacityKwh * (session.initialSocPct / 100),
      targetEnergyKwh: session.energyNeedKwh,
      deliveredEnergyKwh: 0,
      maxChargeKw: session.maxChargeKw,
    }));
  }
  const preset = SITE_PRESETS[config.siteType];
  const activeCount = config.numVehicles;
  const sessions: VehicleSession[] = [];

  for (let i = 0; i < activeCount; i++) {
    const offsetHours = ((i % 7) - 3) * 0.45;
    const arrivalHour = (preset.arrivalMeanHour + offsetHours + 24) % 24;
    const arrivalStep = Math.round(arrivalHour * 4) % 96;

    const staySteps = Math.max(4, Math.round((preset.stayHours + ((i % 3) - 1) * 0.75) * 4));
    const departureStep = arrivalStep + staySteps;

    const needFactor = 0.8 + ((i % 5) * 0.1);
    const targetEnergyKwh = Math.min(
      config.batteryCapacityKwh * 0.9,
      config.avgEnergyNeedKwh * needFactor,
    );
    const initialEnergyKwh = Math.max(
      config.batteryCapacityKwh * 0.12,
      config.batteryCapacityKwh * 0.85 - targetEnergyKwh,
    );

    sessions.push({
      id: i,
      bayId: i + 1,
      arrivalStep,
      departureStep,
      batteryCapacityKwh: config.batteryCapacityKwh,
      initialEnergyKwh,
      targetEnergyKwh,
      deliveredEnergyKwh: 0,
      maxChargeKw: config.chargerPowerKw,
    });
  }
  return sessions;
}

function isParkedAtStep(session: VehicleSession, step: number): boolean {
  if (session.departureStep <= 96) {
    return step >= session.arrivalStep && step < session.departureStep;
  }
  const wrappedDep = session.departureStep - 96;
  return step >= session.arrivalStep || step < wrappedDep;
}

function remainingStepsToDeparture(session: VehicleSession, step: number): number {
  if (session.departureStep <= 96) {
    return Math.max(0, session.departureStep - step);
  }
  const wrappedDep = session.departureStep - 96;
  if (step >= session.arrivalStep) {
    return session.departureStep - step;
  }
  return Math.max(0, wrappedDep - step);
}

function getSocPct(session: VehicleSession): number {
  return Math.min(
    100,
    ((session.initialEnergyKwh + session.deliveredEnergyKwh) / session.batteryCapacityKwh) * 100,
  );
}

function maxAcceptanceKw(session: VehicleSession, chargerPowerKw: number): number {
  const currentSoc = getSocPct(session) / 100;
  if (currentSoc <= 0.8) return chargerPowerKw;
  const taperFactor = 1 - ((currentSoc - 0.8) / 0.2) * 0.75;
  return Math.max(1.5, chargerPowerKw * taperFactor);
}

function simulateStrategy(
  strategy: ControlStrategy,
  config: SimulationConfig,
  buildingLoads: number[],
  solarPvs: number[],
  transformerActiveCapKw: number,
  minPilotKw: number,
  tariffs: number[],
  vehicleSessions?: VehicleSessionInput[],
): {
  evLoads: number[];
  activeCounts: number[];
  queuedCounts: number[];
  baySnapshotsByStep: BaySnapshot[][];
  totalDelivered: number;
  totalRequested: number;
} {
  const sessions = buildFleetSessions(config, vehicleSessions);
  const evLoads = new Array<number>(96).fill(0);
  const activeCounts = new Array<number>(96).fill(0);
  const queuedCounts = new Array<number>(96).fill(0);
  const baySnapshotsByStep: BaySnapshot[][] = [];
  const connectedByBay = new Map<number, VehicleSession>();

  for (let step = 0; step < 96; step++) {
    const hour = step * 0.25;
    const buildingKw = buildingLoads[step];
    const solarKw = solarPvs[step];

    const stepAllocations = new Map<number, number>();
    const parked = sessions.filter((session) => isParkedAtStep(session, step));
    for (const [bayId, session] of connectedByBay) {
      if (!parked.includes(session)) connectedByBay.delete(bayId);
    }
    const connectedIds = new Set(Array.from(connectedByBay.values(), (session) => session.id));
    const unassigned = parked
      .filter((session) => !connectedIds.has(session.id))
      .sort((a, b) => {
        const aArrival = a.arrivalStep > step ? a.arrivalStep - 96 : a.arrivalStep;
        const bArrival = b.arrivalStep > step ? b.arrivalStep - 96 : b.arrivalStep;
        return aArrival - bArrival || a.id - b.id;
      });
    for (let bayId = 1; bayId <= config.numChargers && unassigned.length > 0; bayId++) {
      if (connectedByBay.has(bayId)) continue;
      const session = unassigned.shift()!;
      session.bayId = bayId;
      connectedByBay.set(bayId, session);
    }
    const connected = Array.from(connectedByBay.values());
    const connectedSessionIds = new Set(connected.map((session) => session.id));
    const waiting = connected.filter((session) => session.deliveredEnergyKwh < session.targetEnergyKwh - 0.01);
    const unconnectedWaitingCount = parked.filter(
      (session) => !connectedSessionIds.has(session.id) && session.deliveredEnergyKwh < session.targetEnergyKwh - 0.01,
    ).length;

    if (waiting.length > 0) {
      if (strategy === 'uncontrolled') {
        let stepEvKw = 0;
        for (const v of waiting) {
          const maxKw = maxAcceptanceKw(v, Math.min(config.chargerPowerKw, v.maxChargeKw));
          const remainingGridKwh = (v.targetEnergyKwh - v.deliveredEnergyKwh) / config.chargerEfficiency;
          const drawKw = Math.min(maxKw, remainingGridKwh / 0.25);
          v.deliveredEnergyKwh += drawKw * 0.25 * config.chargerEfficiency;
          stepAllocations.set(v.bayId, drawKw);
          stepEvKw += drawKw;
        }
        evLoads[step] = stepEvKw;
        activeCounts[step] = waiting.length;
        queuedCounts[step] = unconnectedWaitingCount;
      } else {
        const rawHeadroomKw = Math.max(0, transformerActiveCapKw - buildingKw + solarKw);

        if (rawHeadroomKw < minPilotKw) {
          queuedCounts[step] = unconnectedWaitingCount + waiting.length;
        } else if (strategy === 'dlm_equal') {
          const maxSimultaneous = Math.min(waiting.length, Math.floor(rawHeadroomKw / minPilotKw));
          const rotated = waiting.map((_, idx) => waiting[(idx + step) % waiting.length]);
          const active = rotated.slice(0, maxSimultaneous);
          queuedCounts[step] = unconnectedWaitingCount + Math.max(0, waiting.length - active.length);
          activeCounts[step] = active.length;

          const equalShareKw = rawHeadroomKw / active.length;
          let stepEvKw = 0;
          for (const v of active) {
            const maxKw = maxAcceptanceKw(v, Math.min(config.chargerPowerKw, v.maxChargeKw));
            const remainingGridKwh = (v.targetEnergyKwh - v.deliveredEnergyKwh) / config.chargerEfficiency;
            const allocKw = Math.min(equalShareKw, maxKw, remainingGridKwh / 0.25);
            v.deliveredEnergyKwh += allocKw * 0.25 * config.chargerEfficiency;
            stepAllocations.set(v.bayId, allocKw);
            stepEvKw += allocKw;
          }
          evLoads[step] = stepEvKw;
        } else {
          const tariff = tariffs[step];
          const isPeakTariff = tariff >= config.peakRateUsd * 0.95;

          const ranked = [...waiting].sort((a, b) => {
            const needHrsA = (a.targetEnergyKwh - a.deliveredEnergyKwh) / (Math.min(config.chargerPowerKw, a.maxChargeKw) * config.chargerEfficiency);
            const needHrsB = (b.targetEnergyKwh - b.deliveredEnergyKwh) / (Math.min(config.chargerPowerKw, b.maxChargeKw) * config.chargerEfficiency);
            const remHrsA = remainingStepsToDeparture(a, step) * 0.25;
            const remHrsB = remainingStepsToDeparture(b, step) * 0.25;
            return (remHrsA - needHrsA) - (remHrsB - needHrsB);
          });

          const excessSolarKw = Math.max(0, solarKw - buildingKw * 0.4);
          const eligible = ranked.filter((v) => {
            if (!isPeakTariff || excessSolarKw > minPilotKw) return true;
            const remHrs = remainingStepsToDeparture(v, step) * 0.25;
            const needHrs = (v.targetEnergyKwh - v.deliveredEnergyKwh) / (Math.min(config.chargerPowerKw, v.maxChargeKw) * config.chargerEfficiency);
            return remHrs - needHrs < 2.5;
          });

          if (eligible.length === 0) {
            queuedCounts[step] = unconnectedWaitingCount + waiting.length;
          } else {
            const effectiveCapKw =
              isPeakTariff && excessSolarKw < minPilotKw
                ? Math.min(rawHeadroomKw, excessSolarKw + eligible.length * minPilotKw * 1.2)
                : rawHeadroomKw;

            const maxSimultaneous = Math.min(eligible.length, Math.floor(effectiveCapKw / minPilotKw));
            const active = eligible.slice(0, maxSimultaneous);
            queuedCounts[step] = unconnectedWaitingCount + Math.max(0, waiting.length - active.length);
            activeCounts[step] = active.length;

            let remainingBudget = effectiveCapKw;
            let stepEvKw = 0;
            for (let i = 0; i < active.length; i++) {
              const v = active[i];
              const reservedForRest = (active.length - 1 - i) * minPilotKw;
              const maxAlloc = Math.max(minPilotKw, remainingBudget - reservedForRest);
              const maxKw = maxAcceptanceKw(v, Math.min(config.chargerPowerKw, v.maxChargeKw));
              const remainingGridKwh = (v.targetEnergyKwh - v.deliveredEnergyKwh) / config.chargerEfficiency;
              const allocKw = Math.min(maxAlloc, maxKw, remainingGridKwh / 0.25);

              v.deliveredEnergyKwh += allocKw * 0.25 * config.chargerEfficiency;
              remainingBudget -= allocKw;
              stepAllocations.set(v.bayId, allocKw);
              stepEvKw += allocKw;
            }
            evLoads[step] = stepEvKw;
          }
        }
      }
    }

    // Record per-bay snapshot for this 15-min interval
    const bays: BaySnapshot[] = [];
    for (let bayId = 1; bayId <= config.numChargers; bayId++) {
      const session = connectedByBay.get(bayId);
      if (!session) {
        bays.push({ bayId, status: 'idle', powerKw: 0, socPct: 0 });
        continue;
      }
      const socPct = getSocPct(session);
      const powerKw = stepAllocations.get(bayId) ?? 0;
      if (session.deliveredEnergyKwh >= session.targetEnergyKwh - 0.05) {
        bays.push({ bayId, status: 'complete', powerKw: 0, socPct });
      } else if (powerKw <= 0.01) {
        bays.push({ bayId, status: 'queued', powerKw: 0, socPct });
      } else if (socPct > 80) {
        bays.push({ bayId, status: 'taper', powerKw, socPct });
      } else {
        bays.push({ bayId, status: 'charging', powerKw, socPct });
      }
    }
    baySnapshotsByStep.push(bays);
  }

  const totalDelivered = sessions.reduce((acc, s) => acc + s.deliveredEnergyKwh, 0);
  const totalRequested = sessions.reduce((acc, s) => acc + s.targetEnergyKwh, 0);
  return {
    evLoads,
    activeCounts,
    queuedCounts,
    baySnapshotsByStep,
    totalDelivered,
    totalRequested,
  };
}

function computeStrategyMetrics(
  strategy: ControlStrategy,
  label: string,
  config: SimulationConfig,
  transformerActiveCapKw: number,
  buildingLoads: number[],
  solarPvs: number[],
  tariffs: number[],
  carbonIntensities: number[],
  evLoads: number[],
  totalDelivered: number,
  totalRequested: number,
  uncontrolledUpgradeKva: number,
): StrategyMetrics {
  let peakGridImportKw = 0;
  let overloadIntervals = 0;
  let maxOverloadKw = 0;
  let solarToEvKwh = 0;
  let totalSolarKwh = 0;
  let dailyEnergyCostUsd = 0;
  let dailyCo2Kg = 0;

  for (let step = 0; step < 96; step++) {
    const tariff = tariffs[step];
    const carbonGPerKwh = carbonIntensities[step];
    const totalSiteDemandKw = buildingLoads[step] + evLoads[step];
    const netGridKw = Math.max(0, totalSiteDemandKw - solarPvs[step]);

    if (netGridKw > peakGridImportKw) peakGridImportKw = netGridKw;
    if (netGridKw > transformerActiveCapKw + 0.01) {
      overloadIntervals++;
      maxOverloadKw = Math.max(maxOverloadKw, netGridKw - transformerActiveCapKw);
    }

    // Proportional behind-the-meter busbar allocation of Solar PV between Building and EVSEs
    const evSolarKw =
      totalSiteDemandKw > 0.01
        ? Math.min(evLoads[step], solarPvs[step] * (evLoads[step] / totalSiteDemandKw))
        : 0;
    solarToEvKwh += evSolarKw * 0.25;
    totalSolarKwh += solarPvs[step] * 0.25;

    const evGridKw = Math.max(0, evLoads[step] - evSolarKw);
    dailyEnergyCostUsd += evGridKw * 0.25 * tariff;
    dailyCo2Kg += (evGridKw * 0.25 * carbonGPerKwh) / 1000;
  }

  const peakTransformerUtilPct = (peakGridImportKw / transformerActiveCapKw) * 100;
  const requiresTransformerUpgrade = maxOverloadKw > 0.5;
  const requiredUpgradeKva = requiresTransformerUpgrade
    ? Math.ceil(maxOverloadKw / (config.powerFactor * (config.continuousLimitPct / 100)))
    : 0;

  const avoidedCapexUsd =
    strategy === 'uncontrolled'
      ? 0
      : Math.max(0, uncontrolledUpgradeKva - requiredUpgradeKva) * config.upgradeCostPerKvaUsd;

  return {
    strategy,
    label,
    peakGridImportKw,
    peakTransformerUtilPct,
    overloadIntervals,
    maxOverloadKw,
    totalEvEnergyDeliveredKwh: totalDelivered,
    totalEvEnergyRequestedKwh: totalRequested,
    fulfillmentPct: totalRequested > 0 ? (totalDelivered / totalRequested) * 100 : 100,
    solarToEvKwh,
    solarSelfConsumptionPct: totalSolarKwh > 0 ? Math.min(100, (solarToEvKwh / totalSolarKwh) * 100) : 0,
    dailyEnergyCostUsd,
    dailyCo2Kg,
    requiresTransformerUpgrade,
    requiredUpgradeKva,
    avoidedCapexUsd,
  };
}

export function runSimulation(config: SimulationConfig, inputs: SimulationInputs = {}): SimulationResult {
  const transformerActiveCapKw =
    config.transformerKva * config.powerFactor * (config.continuousLimitPct / 100);
  const minPilotKwPerEv = getMinPilotKw(config.chargerPowerKw);

  if (inputs.siteProfile && inputs.siteProfile.length !== 96) {
    throw new Error('Site profile must contain exactly 96 15-minute intervals.');
  }
  const buildingLoads: number[] = [];
  const solarPvs: number[] = [];
  const tariffs: number[] = [];
  const carbonIntensities: number[] = [];

  for (let step = 0; step < 96; step++) {
    const hour = step * 0.25;
    const profile = inputs.siteProfile?.[step];
    buildingLoads.push(profile?.buildingLoadKw ?? config.peakBuildingLoadKw * getBuildingLoadFactor(config.siteType, hour));
    solarPvs.push(profile?.solarPvKw ?? getSolarPvKw(config.solarPvKwp, config.season, config.pvPerformanceRatio, hour));
    const generated = getTariffAndCarbon(hour, config);
    tariffs.push(profile?.tariffUsdPerKwh ?? generated.tariff);
    carbonIntensities.push(profile?.gridCarbonGPerKwh ?? generated.carbonGPerKwh);
  }

  const unctrl = simulateStrategy(
    'uncontrolled',
    config,
    buildingLoads,
    solarPvs,
    transformerActiveCapKw,
    minPilotKwPerEv,
    tariffs,
    inputs.vehicleSessions,
  );
  const dlmEq = simulateStrategy(
    'dlm_equal',
    config,
    buildingLoads,
    solarPvs,
    transformerActiveCapKw,
    minPilotKwPerEv,
    tariffs,
    inputs.vehicleSessions,
  );
  const dlmSm = simulateStrategy(
    'dlm_smart',
    config,
    buildingLoads,
    solarPvs,
    transformerActiveCapKw,
    minPilotKwPerEv,
    tariffs,
    inputs.vehicleSessions,
  );

  const uncontrolledMetrics = computeStrategyMetrics(
    'uncontrolled',
    'Uncontrolled (Dumb)',
    config,
    transformerActiveCapKw,
    buildingLoads,
    solarPvs,
    tariffs,
    carbonIntensities,
    unctrl.evLoads,
    unctrl.totalDelivered,
    unctrl.totalRequested,
    0,
  );

  const dlmEqualMetrics = computeStrategyMetrics(
    'dlm_equal',
    'Equal-Share DLM',
    config,
    transformerActiveCapKw,
    buildingLoads,
    solarPvs,
    tariffs,
    carbonIntensities,
    dlmEq.evLoads,
    dlmEq.totalDelivered,
    dlmEq.totalRequested,
    uncontrolledMetrics.requiredUpgradeKva,
  );

  const dlmSmartMetrics = computeStrategyMetrics(
    'dlm_smart',
    'Smart Solar + TOU DLM',
    config,
    transformerActiveCapKw,
    buildingLoads,
    solarPvs,
    tariffs,
    carbonIntensities,
    dlmSm.evLoads,
    dlmSm.totalDelivered,
    dlmSm.totalRequested,
    uncontrolledMetrics.requiredUpgradeKva,
  );

  const intervals: IntervalPoint[] = [];
  for (let step = 0; step < 96; step++) {
    const hour = step * 0.25;
    intervals.push({
      step,
      timeLabel: inputs.siteProfile?.[step].timeLabel ?? formatStepTime(step),
      hour,
      transformerCapKw: transformerActiveCapKw,
      buildingLoadKw: buildingLoads[step],
      solarPvKw: solarPvs[step],
      evLoadUncontrolledKw: unctrl.evLoads[step],
      evLoadDlmEqualKw: dlmEq.evLoads[step],
      evLoadDlmSmartKw: dlmSm.evLoads[step],
      netGridUncontrolledKw: Math.max(0, buildingLoads[step] + unctrl.evLoads[step] - solarPvs[step]),
      netGridDlmEqualKw: Math.max(0, buildingLoads[step] + dlmEq.evLoads[step] - solarPvs[step]),
      netGridDlmSmartKw: Math.max(0, buildingLoads[step] + dlmSm.evLoads[step] - solarPvs[step]),
      activeEvsCount: dlmSm.activeCounts[step],
      queuedEvsCount: dlmSm.queuedCounts[step],
      tariffUsdPerKwh: tariffs[step],
      gridCarbonGPerKwh: carbonIntensities[step],
      smartBays: dlmSm.baySnapshotsByStep[step],
      equalBays: dlmEq.baySnapshotsByStep[step],
    });
  }

  return {
    config,
    transformerActiveCapKw,
    minPilotKwPerEv,
    intervals,
    uncontrolled: uncontrolledMetrics,
    dlmEqual: dlmEqualMetrics,
    dlmSmart: dlmSmartMetrics,
  };
}
