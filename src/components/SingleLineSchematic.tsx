import React from 'react';
import { BaySnapshot, IntervalPoint } from '../engine/dlmEngine';

interface SingleLineSchematicProps {
  point: IntervalPoint;
  transformerKva: number;
  powerFactor: number;
  solarPvKwp: number;
  chargerPowerKw: number;
  activeDlmView: 'dlm_smart' | 'dlm_equal';
  showBayMatrix?: boolean;
}

export const SingleLineSchematic: React.FC<SingleLineSchematicProps> = ({
  point,
  transformerKva,
  powerFactor,
  solarPvKwp,
  chargerPowerKw,
  activeDlmView,
  showBayMatrix = false,
}) => {

  const gridKw =
    activeDlmView === 'dlm_smart' ? point.netGridDlmSmartKw : point.netGridDlmEqualKw;
  const evKw =
    activeDlmView === 'dlm_smart' ? point.evLoadDlmSmartKw : point.evLoadDlmEqualKw;
  const bays: BaySnapshot[] =
    activeDlmView === 'dlm_smart' ? point.smartBays : point.equalBays;

  const txUtilPct = Math.min(130, (gridKw / point.transformerCapKw) * 100);
  const unctrlUtilPct = (point.netGridUncontrolledKw / point.transformerCapKw) * 100;
  const txKvaLoad = gridKw / powerFactor;

  const statusBadge = (status: BaySnapshot['status']) => {
    switch (status) {
      case 'charging':
        return 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-200';
      case 'taper':
        return 'border-indigo-200 bg-indigo-50 text-indigo-900 dark:border-indigo-800/60 dark:bg-indigo-950/40 dark:text-indigo-200';
      case 'queued':
        return 'border-red-200 bg-red-50 text-red-900 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-200';
      case 'complete':
        return 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200';
      default:
        return 'border-gray-200 bg-gray-50 text-gray-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-600';
    }
  };

  const statusText = (status: BaySnapshot['status']) => {
    switch (status) {
      case 'charging':
        return 'Charging';
      case 'taper':
        return 'CV Taper';
      case 'queued':
        return 'Queued (6A)';
      case 'complete':
        return 'Complete';
      default:
        return 'Idle';
    }
  };

  return (
    <div className="rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 dark:border-zinc-800 pb-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
            400 V Main Busbar Power Flow @ {point.timeLabel}
          </h2>
          <p className="text-xs text-gray-500 dark:text-zinc-400">
            Instantaneous distribution across utility transformer, PV inverter, building, and EVSE sub-panel
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs tabular-nums text-gray-600 dark:text-zinc-400">
          <span>Tariff: ${point.tariffUsdPerKwh.toFixed(2)}/kWh</span>
          <span>Grid CI: {point.gridCarbonGPerKwh} gCO₂/kWh</span>
          <span
            className={
              unctrlUtilPct > 100
                ? 'font-semibold text-red-600 dark:text-red-400'
                : 'text-gray-600 dark:text-zinc-400'
            }
          >
            Uncontrolled TX: {unctrlUtilPct.toFixed(0)}%
          </span>
        </div>
      </div>

      {/* Horizontal Busbar Flow */}
      <div className="grid gap-3 md:grid-cols-11 items-center">
        {/* Utility TX */}
        <div className="md:col-span-3 rounded-md border border-gray-200 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-950 p-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-gray-500 dark:text-zinc-400">
            <span>Utility Transformer</span>
            <span className="tabular-nums">{transformerKva} kVA</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between tabular-nums">
            <span className="text-lg font-semibold text-gray-900 dark:text-zinc-100">
              {gridKw.toFixed(1)}{' '}
              <span className="text-xs font-normal text-gray-500 dark:text-zinc-400">kW</span>
            </span>
            <span
              className={`text-xs font-semibold ${
                txUtilPct > 100
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-sky-700 dark:text-sky-400'
              }`}
            >
              {txUtilPct.toFixed(1)}% cap
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-zinc-800">
            <div
              className={`h-full transition-all duration-300 ${
                txUtilPct > 100 ? 'bg-red-500' : 'bg-sky-600 dark:bg-sky-500'
              }`}
              style={{ width: `${Math.min(100, txUtilPct)}%` }}
            />
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] tabular-nums text-gray-500 dark:text-zinc-500">
            <span>{txKvaLoad.toFixed(1)} kVA</span>
            <span>Limit: {point.transformerCapKw.toFixed(0)} kW</span>
          </div>
        </div>

        {/* Solar PV */}
        <div className="md:col-span-2 rounded-md border border-gray-200 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-950 p-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-gray-500 dark:text-zinc-400">
            <span>PV Inverter</span>
            <span className="tabular-nums">{solarPvKwp} kWp</span>
          </div>
          <div className="mt-1 text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {point.solarPvKw.toFixed(1)}{' '}
            <span className="text-xs font-normal text-gray-500 dark:text-zinc-400">kW</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-zinc-800">
            <div
              className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
              style={{
                width: `${solarPvKwp > 0 ? Math.min(100, (point.solarPvKw / solarPvKwp) * 100) : 0}%`,
              }}
            />
          </div>
          <div className="mt-1.5 text-[11px] text-gray-500 dark:text-zinc-500">
            Behind-the-meter
          </div>
        </div>

        {/* Animated Busbar Node */}
        <div className="md:col-span-1 flex flex-col items-center justify-center py-1">
          <div className="hidden md:flex flex-col items-center">
            <span className="text-[10px] font-medium text-sky-600 dark:text-sky-400">400V</span>
            <svg width="16" height="44" viewBox="0 0 16 44" className="my-1" aria-hidden="true">
              <line
                x1="8"
                y1="2"
                x2="8"
                y2="42"
                stroke="currentColor"
                strokeOpacity="0.2"
                strokeWidth="3"
                strokeLinecap="round"
                className="text-sky-500"
              />
              <line
                x1="8"
                y1="2"
                x2="8"
                y2="42"
                stroke="currentColor"
                strokeWidth="3"
                strokeDasharray="6 10"
                strokeLinecap="round"
                className="text-sky-500 animate-grid-flow"
              />
            </svg>
            <span className="text-[10px] font-medium text-gray-400 dark:text-zinc-500">BUS</span>
          </div>
          <div className="md:hidden h-0.5 w-full bg-sky-500/40" />
        </div>

        {/* Building Load */}
        <div className="md:col-span-2 rounded-md border border-gray-200 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-950 p-3">
          <div className="text-[11px] font-medium text-gray-500 dark:text-zinc-400">
            Building Baseload
          </div>
          <div className="mt-1 text-lg font-semibold tabular-nums text-gray-900 dark:text-zinc-100">
            {point.buildingLoadKw.toFixed(1)}{' '}
            <span className="text-xs font-normal text-gray-500 dark:text-zinc-400">kW</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-zinc-800">
            <div
              className="h-full bg-slate-500 dark:bg-zinc-500 transition-all duration-300"
              style={{
                width: `${Math.min(100, (point.buildingLoadKw / point.transformerCapKw) * 100)}%`,
              }}
            />
          </div>
          <div className="mt-1.5 text-[11px] text-gray-500 dark:text-zinc-500">HVAC &amp; Base</div>
        </div>

        {/* EVSE Panel */}
        <div className="md:col-span-3 rounded-md border border-gray-200 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-950 p-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-gray-500 dark:text-zinc-400">
            <span>EVSE Sub-Panel</span>
            <span className="tabular-nums">{bays.length} × {chargerPowerKw} kW</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between tabular-nums">
            <span className="text-lg font-semibold text-sky-700 dark:text-sky-400">
              {evKw.toFixed(1)}{' '}
              <span className="text-xs font-normal text-gray-500 dark:text-zinc-400">kW</span>
            </span>
            <span className="text-[11px] text-gray-600 dark:text-zinc-400">
              {bays.filter((b) => b.status === 'charging' || b.status === 'taper').length} active ·{' '}
              {bays.filter((b) => b.status === 'queued').length} queued
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-zinc-800">
            <div
              className="h-full bg-sky-600 dark:bg-sky-500 transition-all duration-300"
              style={{
                width: `${Math.min(
                  100,
                  (evKw / Math.max(1, bays.length * chargerPowerKw)) * 100,
                )}%`,
              }}
            />
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] tabular-nums text-gray-500 dark:text-zinc-500">
            <span>Unctrl: {point.evLoadUncontrolledKw.toFixed(1)} kW</span>
            <span>DLM Managed</span>
          </div>
        </div>
      </div>

      {/* Optional Full Bay Matrix */}
      {showBayMatrix && (
        <div className="border-t border-gray-100 dark:border-zinc-800 pt-4 space-y-4">
          <div>
            <div className="mb-2.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-gray-800 dark:text-zinc-200">
                Port-Level Dispatch Status ({bays.length} EVSE Ports)
              </span>
              <div className="flex items-center gap-3 text-[11px] text-gray-600 dark:text-zinc-400">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-sky-600 dark:bg-sky-400" /> Charging
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-indigo-500" /> CV Taper (&gt;80%)
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-red-500" /> Queued (6 A Floor)
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400" /> Complete
                </span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-8">
              {bays.slice(0, 24).map((b) => {
                const isActive = b.status === 'charging' || b.status === 'taper';
                return (
                  <div
                    key={b.bayId}
                    className={`rounded border p-2 text-[11px] transition-all duration-300 ${statusBadge(b.status)}`}
                  >
                    <div className="flex items-center justify-between font-medium">
                      <span className="flex items-center gap-1">
                        {isActive && (
                          <span
                            className={`h-1.5 w-1.5 rounded-full animate-pulse ${
                              b.status === 'taper' ? 'bg-indigo-500' : 'bg-sky-500'
                            }`}
                          />
                        )}
                        Bay {b.bayId.toString().padStart(2, '0')}
                      </span>
                      <span className="text-[10px]">{statusText(b.status)}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between tabular-nums">
                      <span className="font-semibold">
                        {b.powerKw > 0 ? `${b.powerKw.toFixed(1)} kW` : '—'}
                      </span>
                      <span>{b.status !== 'idle' ? `${b.socPct.toFixed(0)}%` : ''}</span>
                    </div>
                    {b.status !== 'idle' && (
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            b.status === 'complete'
                              ? 'bg-emerald-500'
                              : b.status === 'taper'
                                ? 'bg-indigo-500'
                                : b.status === 'queued'
                                  ? 'bg-red-500'
                                  : 'bg-sky-500'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(4, b.socPct))}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
