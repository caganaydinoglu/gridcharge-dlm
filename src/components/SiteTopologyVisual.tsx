import React, { useState } from 'react';
import type { IntervalPoint } from '../engine/dlmEngine';

interface SiteTopologyVisualProps {
  point: IntervalPoint;
  transformerKva: number;
  solarPvKwp: number;
  activeDlmView: 'dlm_smart' | 'dlm_equal';
  numChargers: number;
}

export const SiteTopologyVisual: React.FC<SiteTopologyVisualProps> = ({
  point,
  transformerKva,
  solarPvKwp,
  activeDlmView,
  numChargers,
}) => {
  const [showVisual, setShowVisual] = useState(true);
  const gridKw =
    activeDlmView === 'dlm_smart' ? point.netGridDlmSmartKw : point.netGridDlmEqualKw;
  const evKw =
    activeDlmView === 'dlm_smart' ? point.evLoadDlmSmartKw : point.evLoadDlmEqualKw;
  const utilizationPct =
    point.staticImportLimitKw > 0 ? (gridKw / point.staticImportLimitKw) * 100 : 0;
  const bays = activeDlmView === 'dlm_smart' ? point.smartBays : point.equalBays;
  const activeBayCount = bays.filter(
    (bay) => bay.status === 'charging' || bay.status === 'taper',
  ).length;
  const queuedBayCount = bays.filter((bay) => bay.status === 'queued').length;

  const metrics = [
    {
      label: 'Grid import',
      value: gridKw.toFixed(1),
      unit: 'kW',
      note: `${utilizationPct.toFixed(0)}% of entered limit`,
      valueClass: utilizationPct > 100 ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-zinc-100',
    },
    {
      label: 'Solar output',
      value: point.solarPvKw.toFixed(1),
      unit: 'kW',
      note: `of ${solarPvKwp} kWp installed`,
      valueClass: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: 'Building load',
      value: point.buildingLoadKw.toFixed(1),
      unit: 'kW',
      note: 'site demand, excluding EV charging',
      valueClass: 'text-gray-900 dark:text-zinc-100',
    },
    {
      label: 'EV charging',
      value: evKw.toFixed(1),
      unit: 'kW',
      note: `${activeBayCount} active / ${queuedBayCount} waiting / ${numChargers} ports`,
      valueClass: 'text-sky-700 dark:text-sky-400',
    },
  ];

  return (
    <section className="overflow-hidden border-y border-gray-200 dark:border-zinc-800 print:hidden">
      <header className="flex flex-wrap items-end justify-between gap-3 py-4">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-zinc-100">
            Site power
          </h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">
            Modeled interval: {point.timeLabel} / {activeDlmView === 'dlm_smart' ? 'Smart Solar + TOU' : 'Equal-Share'}
            {' · '}Transformer: {transformerKva} kVA
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowVisual((visible) => !visible)}
          aria-expanded={showVisual}
          aria-controls="site-power-overview"
          className="text-xs text-gray-600 underline decoration-gray-300 underline-offset-4 hover:text-gray-900 dark:text-zinc-400 dark:decoration-zinc-700 dark:hover:text-zinc-100"
        >
          {showVisual ? 'Hide overview' : 'Show overview'}
        </button>
      </header>

      <div id="site-power-overview" hidden={!showVisual}>
          <figure className="relative h-52 overflow-hidden bg-gray-100 dark:bg-zinc-900 sm:h-64 lg:h-72">
            <img
              src="./gridcharge-site-hero.webp"
              alt="Illustrative workplace charging site with solar-panel canopy, EV chargers, vehicles, and a utility transformer"
              className="h-full w-full object-cover object-center"
              decoding="async"
            />
            <figcaption className="absolute bottom-3 right-3 text-[10px] text-white/80 drop-shadow">
              Illustrative site image
            </figcaption>
          </figure>

          <dl className="grid grid-cols-2 divide-y divide-gray-200 dark:divide-zinc-800 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {metrics.map((metric) => (
              <div key={metric.label} className="py-4 pr-3 sm:px-4 first:sm:pl-0">
                <dt className="text-[10px] font-medium uppercase tracking-wide text-gray-500 dark:text-zinc-400">
                  {metric.label}
                </dt>
                <dd className={`mt-1 text-xl font-semibold tabular-nums ${metric.valueClass}`}>
                  {metric.value}<span className="ml-1 text-xs font-medium">{metric.unit}</span>
                </dd>
                <p className="mt-1 text-[10px] leading-relaxed text-gray-500 dark:text-zinc-500">
                  {metric.note}
                </p>
              </div>
            ))}
          </dl>
      </div>
    </section>
  );
};
