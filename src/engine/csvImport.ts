import type { SiteProfilePoint, VehicleSessionInput } from './dlmEngine';

function parseCsvRows(source: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const input = source.replace(/^\uFEFF/, '');

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"' && cell.length === 0) {
      quoted = true;
    } else if (char === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') i++;
      row.push(cell.trim());
      if (row.some((value) => value !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }

  if (quoted) throw new Error('CSV contains an unclosed quoted field.');
  row.push(cell.trim());
  if (row.some((value) => value !== '')) rows.push(row);
  if (rows.length < 2) throw new Error('CSV needs a header row and at least one data row.');

  const width = rows[0].length;
  if (rows.some((values) => values.length !== width)) {
    throw new Error('CSV rows have different numbers of columns.');
  }
  return rows;
}

function headerIndex(headers: string[], name: string): number {
  const index = headers.findIndex((header) => header.trim().toLowerCase() === name);
  if (index < 0) throw new Error('Missing required column: ' + name);
  return index;
}

function numberCell(value: string, name: string, rowNumber: number): number {
  const parsed = Number(value);
  if (value.trim() === '' || !Number.isFinite(parsed)) {
    throw new Error('Row ' + rowNumber + ': ' + name + ' must be a finite number.');
  }
  return parsed;
}

function parseTime(value: string, rowNumber: number, column: string): number {
  const match = /^(?:([01]\d|2[0-3])):([0-5]\d)$/.exec(value.trim());
  if (!match) throw new Error('Row ' + rowNumber + ': ' + column + ' must use HH:MM (00:00–23:45).');
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  if (minutes % 15 !== 0) throw new Error('Row ' + rowNumber + ': ' + column + ' must be on a 15-minute boundary.');
  return minutes / 15;
}

export function parseSiteProfileCsv(source: string): SiteProfilePoint[] {
  const [headers, ...rows] = parseCsvRows(source);
  const time = headerIndex(headers, 'time');
  const building = headerIndex(headers, 'building_kw');
  const solar = headerIndex(headers, 'solar_kw');
  const tariff = headerIndex(headers, 'tariff_usd_per_kwh');
  const carbon = headerIndex(headers, 'carbon_g_per_kwh');

  if (rows.length !== 96) throw new Error('Site profile must contain exactly 96 rows; found ' + rows.length + '.');

  return rows.map((row, index) => {
    const rowNumber = index + 2;
    const expectedTime = String(Math.floor(index / 4)).padStart(2, '0') + ':' + String((index % 4) * 15).padStart(2, '0');
    if (row[time] !== expectedTime) {
      throw new Error('Row ' + rowNumber + ': expected interval ' + expectedTime + ', found ' + (row[time] || '(blank)') + '.');
    }
    const buildingLoadKw = numberCell(row[building], 'building_kw', rowNumber);
    const solarPvKw = numberCell(row[solar], 'solar_kw', rowNumber);
    const tariffUsdPerKwh = numberCell(row[tariff], 'tariff_usd_per_kwh', rowNumber);
    const gridCarbonGPerKwh = numberCell(row[carbon], 'carbon_g_per_kwh', rowNumber);
    if (buildingLoadKw < 0 || solarPvKw < 0 || tariffUsdPerKwh < 0 || gridCarbonGPerKwh < 0) {
      throw new Error('Row ' + rowNumber + ': profile values cannot be negative.');
    }
    return { timeLabel: expectedTime, buildingLoadKw, solarPvKw, tariffUsdPerKwh, gridCarbonGPerKwh };
  });
}

export function parseVehicleSessionsCsv(source: string): VehicleSessionInput[] {
  const [headers, ...rows] = parseCsvRows(source);
  if (rows.length > 120) throw new Error('Vehicle schedule is limited to 120 sessions per day.');
  const id = headerIndex(headers, 'id');
  const arrival = headerIndex(headers, 'arrival');
  const departure = headerIndex(headers, 'departure');
  const battery = headerIndex(headers, 'battery_kwh');
  const initialSoc = headerIndex(headers, 'initial_soc_pct');
  const energy = headerIndex(headers, 'energy_need_kwh');
  const charger = headerIndex(headers, 'max_charge_kw');
  const seen = new Set<string>();

  return rows.map((row, index) => {
    const rowNumber = index + 2;
    const sessionId = row[id].trim();
    if (!sessionId) throw new Error('Row ' + rowNumber + ': id cannot be blank.');
    if (seen.has(sessionId)) throw new Error('Row ' + rowNumber + ': duplicate id ' + sessionId + '.');
    seen.add(sessionId);

    const arrivalStep = parseTime(row[arrival], rowNumber, 'arrival');
    const departureClockStep = parseTime(row[departure], rowNumber, 'departure');
    if (departureClockStep === arrivalStep) {
      throw new Error('Row ' + rowNumber + ': arrival and departure cannot be the same time.');
    }
    const staySteps = (departureClockStep - arrivalStep + 96) % 96;

    const batteryCapacityKwh = numberCell(row[battery], 'battery_kwh', rowNumber);
    const initialSocPct = numberCell(row[initialSoc], 'initial_soc_pct', rowNumber);
    const energyNeedKwh = numberCell(row[energy], 'energy_need_kwh', rowNumber);
    const maxChargeKw = numberCell(row[charger], 'max_charge_kw', rowNumber);
    if (batteryCapacityKwh <= 0 || initialSocPct < 0 || initialSocPct > 100 || energyNeedKwh <= 0 || maxChargeKw <= 0) {
      throw new Error('Row ' + rowNumber + ': battery, energy need, and charge power must be positive; SoC must be 0–100%.');
    }
    if (energyNeedKwh > batteryCapacityKwh * (1 - initialSocPct / 100)) {
      throw new Error('Row ' + rowNumber + ': requested energy exceeds the battery remaining capacity.');
    }
    return {
      id: sessionId,
      arrivalStep,
      departureStep: arrivalStep + staySteps,
      batteryCapacityKwh,
      initialSocPct,
      energyNeedKwh,
      maxChargeKw,
    };
  });
}

export const SITE_PROFILE_TEMPLATE = [
  'time,building_kw,solar_kw,tariff_usd_per_kwh,carbon_g_per_kwh',
  ...Array.from({ length: 96 }, (_, index) =>
    String(Math.floor(index / 4)).padStart(2, '0') + ':' + String((index % 4) * 15).padStart(2, '0') + ',0,0,0,0',
  ),
].join('\n');

export const VEHICLE_SESSIONS_TEMPLATE = [
  'id,arrival,departure,battery_kwh,initial_soc_pct,energy_need_kwh,max_charge_kw',
  'EV-001,08:00,17:00,65,35,32,11',
  'EV-002,08:15,16:30,60,25,28,7.4',
  'EV-003,08:30,18:00,75,40,35,11',
].join('\n');
