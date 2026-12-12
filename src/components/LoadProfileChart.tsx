import React, { useMemo } from 'react';
import { IntervalPoint } from '../engine/dlmEngine';

interface LoadProfileChartProps {
  intervals: IntervalPoint[];
  staticImportLimitKw: number;
  selectedStep: number;
  onSelectStep: (step: number) => void;
  activeDlmView: 'dlm_smart' | 'dlm_equal';
  onToggleDlmView: (view: 'dlm_smart' | 'dlm_equal') => void;
  isDark?: boolean;
}

export const LoadProfileChart: React.FC<LoadProfileChartProps> = ({
  intervals,
  staticImportLimitKw,
  selectedStep,
  onSelectStep,
  activeDlmView,
  onToggleDlmView,
  isDark = false,
}) => {
  const width = 880;
  const height = 300;
  const pad = { top: 20, right: 20, bottom: 32, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxY = useMemo(() => {
    let peak = staticImportLimitKw * 1.15;
    for (const pt of intervals) {
      peak = Math.max(
        peak,
        pt.netGridUncontrolledKw * 1.08,
        pt.buildingLoadKw + pt.evLoadUncontrolledKw,
        pt.solarPvKw * 1.1,
      );
    }
    return Math.ceil(peak / 50) * 50;
  }, [intervals, staticImportLimitKw]);

  const xFor = (i: number) => pad.left + (i / (intervals.length - 1)) * plotW;
  const yFor = (val: number) => pad.top + plotH - (Math.max(0, val) / maxY) * plotH;

  const buildPath = (accessor: (pt: IntervalPoint) => number) =>
    intervals
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(accessor(pt)).toFixed(1)}`)
      .join(' ');

  const buildAreaPath = (accessor: (pt: IntervalPoint) => number) => {
    const line = buildPath(accessor);
    const lastX = xFor(intervals.length - 1).toFixed(1);
    const firstX = xFor(0).toFixed(1);
    const baseY = yFor(0).toFixed(1);
    return `${line} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  };

  const capY = yFor(staticImportLimitKw);
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(maxY * f));
  const xHours = [0, 3, 6, 9, 12, 15, 18, 21, 24];

  const activePoint = intervals[selectedStep] ?? intervals[0];
  const dlmGridAccessor = (pt: IntervalPoint) =>
    activeDlmView === 'dlm_smart' ? pt.netGridDlmSmartKw : pt.netGridDlmEqualKw;
  const dlmEvVal =
    activeDlmView === 'dlm_smart' ? activePoint.evLoadDlmSmartKw : activePoint.evLoadDlmEqualKw;

  const gridLineColor = isDark ? '#27272a' : '#e5e7eb';
  const vGridLineColor = isDark ? '#1f1f23' : '#f3f4f6';
  const markerStroke = isDark ? '#e4e4e7' : '#0f2942';
  const pointStroke = isDark ? '#18181b' : '#ffffff';

  // Peak TOU window (17:00 = step 68, 22:00 = step 88)
  const peakStartX = xFor(68);
  const peakEndX = xFor(88);

  return (
    <div className="rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
            24-Hour Load &amp; Transformer Headroom Profile
          </h2>
          <p className="text-xs text-gray-500 dark:text-zinc-400">
            15-minute demand intervals. Click or scrub the timeline to inspect busbar telemetry.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-950 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => onToggleDlmView('dlm_smart')}
            className={`rounded px-3 py-1 font-medium transition ${
              activeDlmView === 'dlm_smart'
                ? 'bg-white dark:bg-zinc-800 text-[#0F2942] dark:text-zinc-100 shadow-xs border border-gray-200 dark:border-zinc-700'
                : 'text-gray-600 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-200'
            }`}
          >
            Smart Solar + TOU DLM
          </button>
          <button
            type="button"
            onClick={() => onToggleDlmView('dlm_equal')}
            className={`rounded px-3 py-1 font-medium transition ${
              activeDlmView === 'dlm_equal'
                ? 'bg-white dark:bg-zinc-800 text-[#0F2942] dark:text-zinc-100 shadow-xs border border-gray-200 dark:border-zinc-700'
                : 'text-gray-600 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-200'
            }`}
          >
            Equal-Share DLM
          </button>
        </div>
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[600px] cursor-crosshair select-none"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * width;
            const idx = Math.round(((relX - pad.left) / plotW) * (intervals.length - 1));
            if (idx >= 0 && idx < intervals.length) {
              onSelectStep(idx);
            }
          }}
        >
          <defs>
            <linearGradient id="bldgLightFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#64748b" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#64748b" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="dlmLightFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDark ? '#38bdf8' : '#0284c7'} stopOpacity="0.16" />
              <stop offset="100%" stopColor={isDark ? '#38bdf8' : '#0284c7'} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Peak TOU Tariff Shading (17:00 - 22:00) */}
          <rect
            x={peakStartX}
            y={pad.top}
            width={peakEndX - peakStartX}
            height={plotH}
            fill={isDark ? '#f43f5e' : '#ffe4e6'}
            fillOpacity={isDark ? '0.06' : '0.45'}
          />
          <text
            x={(peakStartX + peakEndX) / 2}
            y={pad.top + 12}
            textAnchor="middle"
            className="fill-rose-700 dark:fill-rose-400/70 text-[9px] font-medium"
          >
            PEAK TOU
          </text>

          {yTicks.map((val) => {
            const y = yFor(val);
            return (
              <g key={val}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke={gridLineColor}
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-gray-500 dark:fill-zinc-500 text-[10px] tabular-nums"
                >
                  {val}
                </text>
              </g>
            );
          })}

          <text
            x={14}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
            className="fill-gray-500 dark:fill-zinc-500 text-[10px] font-medium"
          >
            Power (kW)
          </text>

          {xHours.map((hr) => {
            const stepIdx = hr === 24 ? 95 : hr * 4;
            const x = xFor(stepIdx);
            return (
              <g key={hr}>
                <line
                  x1={x}
                  y1={pad.top}
                  x2={x}
                  y2={pad.top + plotH}
                  stroke={vGridLineColor}
                  strokeWidth="1"
                />
                <text
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-gray-500 dark:fill-zinc-500 text-[10px] tabular-nums"
                >
                  {hr.toString().padStart(2, '0')}:00
                </text>
              </g>
            );
          })}

          {/* Building Baseload */}
          <path d={buildAreaPath((p) => p.buildingLoadKw)} fill="url(#bldgLightFill)" />
          <path
            d={buildPath((p) => p.buildingLoadKw)}
            fill="none"
            stroke="#64748b"
            strokeWidth="1.5"
          />

          {/* Solar PV */}
          <path
            d={buildPath((p) => p.solarPvKw)}
            fill="none"
            stroke={isDark ? '#10b981' : '#059669'}
            strokeWidth="1.75"
            strokeDasharray="4 3"
          />

          {/* Uncontrolled Grid */}
          <path
            d={buildPath((p) => p.netGridUncontrolledKw)}
            fill="none"
            stroke={isDark ? '#f87171' : '#dc2626'}
            strokeWidth="1.75"
          />

          {/* DLM Grid */}
          <path d={buildAreaPath(dlmGridAccessor)} fill="url(#dlmLightFill)" />
          <path
            d={buildPath(dlmGridAccessor)}
            fill="none"
            stroke={isDark ? '#38bdf8' : '#0284c7'}
            strokeWidth="2.25"
          />

          {/* Entered static site import limit */}
          <line
            x1={pad.left}
            y1={capY}
            x2={width - pad.right}
            y2={capY}
            stroke={isDark ? '#f87171' : '#dc2626'}
            strokeWidth="1.25"
            strokeDasharray="6 4"
          />
          <text
            x={width - pad.right - 4}
            y={capY - 5}
            textAnchor="end"
            className="fill-red-600 dark:fill-red-400 text-[10px] font-semibold tabular-nums"
          >
            Entered static limit: {staticImportLimitKw.toFixed(0)} kW
          </text>

          {/* Selected Step Marker */}
          <line
            x1={xFor(selectedStep)}
            y1={pad.top}
            x2={xFor(selectedStep)}
            y2={pad.top + plotH}
            stroke={markerStroke}
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <circle
            cx={xFor(selectedStep)}
            cy={yFor(dlmGridAccessor(activePoint))}
            r="4"
            fill={isDark ? '#38bdf8' : '#0284c7'}
            stroke={pointStroke}
            strokeWidth="1.5"
          />
          <circle
            cx={xFor(selectedStep)}
            cy={yFor(activePoint.netGridUncontrolledKw)}
            r="3.5"
            fill={isDark ? '#f87171' : '#dc2626'}
            stroke={pointStroke}
            strokeWidth="1.5"
          />
        </svg>
      </div>

      {/* Time Scrubber + Live Interval Readout + Legend */}
      <div className="mt-3 flex flex-col gap-3 border-t border-gray-100 dark:border-zinc-800 pt-3">
        <div className="flex items-center gap-3">
          <span className="w-12 text-xs font-semibold tabular-nums text-[#0F2942] dark:text-sky-400">
            {activePoint.timeLabel}
          </span>
          <input
            type="range"
            min={0}
            max={95}
            step={1}
            value={selectedStep}
            onChange={(e) => onSelectStep(Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer appearance-none rounded bg-gray-200 dark:bg-zinc-800"
          />
          <span className="text-[11px] text-gray-500 dark:text-zinc-400">24h Inspector</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-zinc-400">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 bg-red-600 dark:bg-red-400" /> Uncontrolled Grid
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 bg-sky-600 dark:bg-sky-400" /> DLM Controlled Grid
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 bg-slate-500" /> Building Baseload
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 border-t-2 border-dashed border-emerald-600 dark:border-emerald-400" />{' '}
              Solar PV
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded bg-gray-50 dark:bg-zinc-950 px-2.5 py-1 text-[11px] tabular-nums text-gray-700 dark:text-zinc-300 border border-gray-200 dark:border-zinc-800">
            <span>Grid: {dlmGridAccessor(activePoint).toFixed(1)} kW</span>
            <span>EVSE: {dlmEvVal.toFixed(1)} kW</span>
            <span>PV: {activePoint.solarPvKw.toFixed(1)} kW</span>
            <span>Bldg: {activePoint.buildingLoadKw.toFixed(1)} kW</span>
          </div>
        </div>
      </div>
    </div>
  );
};
