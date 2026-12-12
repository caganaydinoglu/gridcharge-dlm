import React from 'react';
import {
  SeasonType,
  SimulationConfig,
  SITE_PRESETS,
  SiteType,
} from '../engine/dlmEngine';

interface ParameterPanelProps {
  config: SimulationConfig;
  onChange: (next: SimulationConfig) => void;
}

interface NumberInputRowProps {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}

const NumberInputRow: React.FC<NumberInputRowProps> = ({
  label,
  value,
  unit,
  min,
  max,
  step,
  onChange,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between gap-2">
      <label className="text-xs font-medium text-gray-700 dark:text-zinc-300">{label}</label>
      <div className="flex items-center rounded border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-0.5 focus-within:border-[#0F2942] dark:focus-within:border-sky-500 focus-within:ring-1 focus-within:ring-[#0F2942] dark:focus-within:ring-sky-500">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            if (!Number.isNaN(parsed)) {
              onChange(Math.min(max, Math.max(min, parsed)));
            }
          }}
          className="w-14 bg-transparent text-right text-xs font-medium tabular-nums text-gray-900 dark:text-zinc-100 focus:outline-none"
        />
        {unit && <span className="ml-1 text-[11px] text-gray-500 dark:text-zinc-500">{unit}</span>}
      </div>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="h-1 w-full cursor-pointer appearance-none rounded bg-gray-200 dark:bg-zinc-800"
    />
  </div>
);

export const ParameterPanel: React.FC<ParameterPanelProps> = ({ config, onChange }) => {
  const update = <K extends keyof SimulationConfig>(key: K, val: SimulationConfig[K]) => {
    onChange({ ...config, [key]: val });
  };

  const handleSiteChange = (siteType: SiteType) => {
    onChange({
      ...config,
      siteType,
      peakBuildingLoadKw: SITE_PRESETS[siteType].defaultPeakKw,
    });
  };

  return (
    <aside className="rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 divide-y divide-gray-200 dark:divide-zinc-800">
      {/* Site & Transformer */}
      <div className="p-4 space-y-3.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
          Site &amp; Transformer
        </h3>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300">
            Building Archetype
          </label>
          <select
            value={config.siteType}
            onChange={(e) => handleSiteChange(e.target.value as SiteType)}
            className="w-full rounded border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-gray-900 dark:text-zinc-100 focus:border-[#0F2942] dark:focus:border-sky-500 focus:outline-none"
          >
            {(['office', 'residential', 'commercial'] as SiteType[]).map((st) => (
              <option key={st} value={st}>
                {SITE_PRESETS[st].label}
              </option>
            ))}
          </select>
          <p className="text-[11px] leading-snug text-gray-500 dark:text-zinc-400">
            {SITE_PRESETS[config.siteType].description}
          </p>
        </div>

        <NumberInputRow
          label="Transformer Rating"
          value={config.transformerKva}
          unit="kVA"
          min={100}
          max={1000}
          step={25}
          onChange={(v) => update('transformerKva', v)}
        />
        <NumberInputRow
          label="Power Factor (cos φ)"
          value={config.powerFactor}
          unit=""
          min={0.85}
          max={0.99}
          step={0.01}
          onChange={(v) => update('powerFactor', v)}
        />
        <NumberInputRow
          label="Thermal Limit (IEC)"
          value={config.continuousLimitPct}
          unit="%"
          min={75}
          max={95}
          step={1}
          onChange={(v) => update('continuousLimitPct', v)}
        />
        <NumberInputRow
          label="Peak Building Load"
          value={config.peakBuildingLoadKw}
          unit="kW"
          min={30}
          max={500}
          step={5}
          onChange={(v) => update('peakBuildingLoadKw', v)}
        />
      </div>

      {/* Solar PV */}
      <div className="p-4 space-y-3.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
          Solar PV Array
        </h3>
        <NumberInputRow
          label="Installed PV Capacity"
          value={config.solarPvKwp}
          unit="kWp"
          min={0}
          max={300}
          step={5}
          onChange={(v) => update('solarPvKwp', v)}
        />
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-medium text-gray-700 dark:text-zinc-300">Season</label>
          <select
            value={config.season}
            onChange={(e) => update('season', e.target.value as SeasonType)}
            className="rounded border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1 text-xs font-medium text-gray-900 dark:text-zinc-100 focus:border-[#0F2942] dark:focus:border-sky-500 focus:outline-none"
          >
            <option value="summer">Summer</option>
            <option value="equinox">Equinox</option>
            <option value="winter">Winter</option>
          </select>
        </div>
      </div>

      {/* EVSE & Fleet */}
      <div className="p-4 space-y-3.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
          EVSE &amp; Fleet
        </h3>
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-medium text-gray-700 dark:text-zinc-300">Port Rating</label>
          <select
            value={config.chargerPowerKw}
            onChange={(e) => update('chargerPowerKw', Number(e.target.value))}
            className="rounded border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1 text-xs font-medium text-gray-900 dark:text-zinc-100 focus:border-[#0F2942] dark:focus:border-sky-500 focus:outline-none"
          >
            <option value={7.4}>7.4 kW (1-Phase)</option>
            <option value={11}>11 kW (3-Phase)</option>
            <option value={22}>22 kW (3-Phase)</option>
          </select>
        </div>

        <NumberInputRow
          label="EVSE Ports Installed"
          value={config.numChargers}
          unit="ports"
          min={2}
          max={24}
          step={1}
          onChange={(v) => update('numChargers', v)}
        />
        <NumberInputRow
          label="Daily EV Arrivals"
          value={config.numVehicles}
          unit="EVs"
          min={2}
          max={24}
          step={1}
          onChange={(v) => update('numVehicles', v)}
        />
        <NumberInputRow
          label="Avg Energy / EV"
          value={config.avgEnergyNeedKwh}
          unit="kWh"
          min={10}
          max={65}
          step={2}
          onChange={(v) => update('avgEnergyNeedKwh', v)}
        />
      </div>

      {/* Tariffs & CapEx */}
      <div className="p-4 space-y-3.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
          Tariffs &amp; CapEx
        </h3>
        <NumberInputRow
          label="Off-Peak Rate"
          value={config.offPeakRateUsd}
          unit="$/kWh"
          min={0.04}
          max={0.20}
          step={0.01}
          onChange={(v) => update('offPeakRateUsd', v)}
        />
        <NumberInputRow
          label="Peak Rate (17–22h)"
          value={config.peakRateUsd}
          unit="$/kWh"
          min={0.15}
          max={0.55}
          step={0.01}
          onChange={(v) => update('peakRateUsd', v)}
        />
        <NumberInputRow
          label="TX Upgrade Cost"
          value={config.upgradeCostPerKvaUsd}
          unit="$/kVA"
          min={150}
          max={700}
          step={10}
          onChange={(v) => update('upgradeCostPerKvaUsd', v)}
        />
      </div>
    </aside>
  );
};
