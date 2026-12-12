import React, { useState } from 'react';
import { Eye, EyeOff, Zap } from 'lucide-react';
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
  const txUtilPct = (gridKw / point.transformerCapKw) * 100;
  const isOverloaded = txUtilPct > 100;
  const solarActive = point.solarPvKw > 0.5;
  const evActive = evKw > 0.5;

  const bays = activeDlmView === 'dlm_smart' ? point.smartBays : point.equalBays;
  const activeBayCount = bays.filter(
    (b) => b.status === 'charging' || b.status === 'taper',
  ).length;
  const queuedBayCount = bays.filter((b) => b.status === 'queued').length;

  return (
    <section className="rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden print:hidden">
      <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 px-5 py-3">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
            Site Architecture &amp; Simulated Energy Flow
          </h2>
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-sky-50 dark:bg-sky-950/50 px-2 py-0.5 text-[10px] font-medium text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-500 animate-pulse" />
            {point.timeLabel} · {activeDlmView === 'dlm_smart' ? 'Smart Solar + TOU' : 'Equal-Share'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowVisual((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition"
        >
          {showVisual ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {showVisual ? 'Hide visual' : 'Show visual'}
        </button>
      </div>

      {showVisual && (
        <div className="grid lg:grid-cols-12 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-gray-100 dark:divide-zinc-800">
          {/* Interactive Live Animated SVG Schematic */}
          <div className="lg:col-span-12 p-4 bg-slate-950 text-slate-100 relative overflow-hidden">
            <svg
              viewBox="0 0 760 270"
              className="w-full h-auto select-none"
              role="img"
              aria-label="Animated EV dynamic load management simulated site power flow diagram"
            >
              <defs>
                <pattern id="gc-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path
                    d="M 24 0 L 0 0 0 24"
                    fill="none"
                    stroke="rgba(148,163,184,0.08)"
                    strokeWidth="1"
                  />
                </pattern>
                <filter id="gc-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <rect width="760" height="270" fill="url(#gc-grid)" rx="8" />

              {/* Connection Conduits (Background Tracks) */}
              {/* Grid -> TX -> Busbar */}
              <path
                d="M 145 78 L 280 78 L 355 135"
                fill="none"
                stroke="rgba(56,189,248,0.18)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Solar PV -> Busbar */}
              <path
                d="M 145 198 L 280 198 L 355 135"
                fill="none"
                stroke="rgba(52,211,153,0.18)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Busbar -> Building */}
              <path
                d="M 405 135 L 480 78 L 575 78"
                fill="none"
                stroke="rgba(148,163,184,0.22)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Busbar -> EVSE Fleet */}
              <path
                d="M 405 135 L 480 198 L 575 198"
                fill="none"
                stroke="rgba(56,189,248,0.18)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Animated Active Power Flow Pulses */}
              <path
                d="M 145 78 L 280 78 L 355 135"
                fill="none"
                stroke={isOverloaded ? '#f87171' : '#38bdf8'}
                strokeWidth="2.5"
                strokeDasharray="8 16"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#gc-glow)"
                className="animate-grid-flow"
              />

              {solarActive && (
                <path
                  d="M 145 198 L 280 198 L 355 135"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2.5"
                  strokeDasharray="8 16"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#gc-glow)"
                  className="animate-grid-flow"
                />
              )}

              <path
                d="M 405 135 L 480 78 L 575 78"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="2.2"
                strokeDasharray="6 18"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-grid-flow-slow"
              />

              {evActive && (
                <path
                  d="M 405 135 L 480 198 L 575 198"
                  fill="none"
                  stroke={solarActive ? '#34d399' : '#38bdf8'}
                  strokeWidth="2.5"
                  strokeDasharray="8 16"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#gc-glow)"
                  className="animate-grid-flow"
                />
              )}

              {/* Node 1: Utility Transformer */}
              <g transform="translate(22, 34)">
                <rect
                  width="132"
                  height="88"
                  rx="8"
                  fill="#0f172a"
                  stroke={isOverloaded ? '#ef4444' : '#1e293b'}
                  strokeWidth="1.5"
                />
                <text x="12" y="21" fill="#94a3b8" fontSize="10" fontWeight="600">
                  UTILITY TX ({transformerKva} kVA)
                </text>
                <text
                  x="12"
                  y="46"
                  fill={isOverloaded ? '#f87171' : '#f8fafc'}
                  fontSize="18"
                  fontWeight="700"
                >
                  {gridKw.toFixed(1)} kW
                </text>
                <text
                  x="12"
                  y="66"
                  fill={isOverloaded ? '#f87171' : '#38bdf8'}
                  fontSize="11"
                  fontWeight="600"
                >
                  {txUtilPct.toFixed(1)}% utilization
                </text>
                <circle
                  cx="116"
                  cy="17"
                  r="4"
                  fill={isOverloaded ? '#ef4444' : '#38bdf8'}
                  className="animate-pulse-ring"
                />
                <circle cx="116" cy="17" r="3.5" fill={isOverloaded ? '#ef4444' : '#38bdf8'} />
              </g>

              {/* Node 2: Solar PV Array */}
              <g transform="translate(22, 154)">
                <rect
                  width="132"
                  height="88"
                  rx="8"
                  fill="#0f172a"
                  stroke={solarActive ? '#065f46' : '#1e293b'}
                  strokeWidth="1.5"
                />
                <text x="12" y="21" fill="#94a3b8" fontSize="10" fontWeight="600">
                  SOLAR PV ({solarPvKwp} kWp)
                </text>
                <text
                  x="12"
                  y="46"
                  fill={solarActive ? '#34d399' : '#64748b'}
                  fontSize="18"
                  fontWeight="700"
                >
                  {point.solarPvKw.toFixed(1)} kW
                </text>
                <text x="12" y="66" fill="#94a3b8" fontSize="10.5">
                  {solarActive ? 'Behind-the-meter feed' : 'Night / Standby'}
                </text>
                {solarActive && (
                  <>
                    <circle cx="116" cy="17" r="4" fill="#34d399" className="animate-pulse-ring" />
                    <circle cx="116" cy="17" r="3.5" fill="#34d399" />
                  </>
                )}
              </g>

              {/* Center Node: 400V Main Busbar */}
              <g transform="translate(335, 92)">
                <rect
                  width="90"
                  height="86"
                  rx="10"
                  fill="#0f172a"
                  stroke="#38bdf8"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
                <text
                  x="45"
                  y="24"
                  textAnchor="middle"
                  fill="#38bdf8"
                  fontSize="10"
                  fontWeight="700"
                >
                  400V BUSBAR
                </text>
                <line x1="20" y1="36" x2="70" y2="36" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
                <text
                  x="45"
                  y="55"
                  textAnchor="middle"
                  fill="#e2e8f0"
                  fontSize="11"
                  fontWeight="600"
                >
                  DLM Controller
                </text>
                <text x="45" y="71" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                  IEC 61851 · 6A min
                </text>
              </g>

              {/* Node 3: Building Baseload */}
              <g transform="translate(575, 34)">
                <rect
                  width="162"
                  height="88"
                  rx="8"
                  fill="#0f172a"
                  stroke="#1e293b"
                  strokeWidth="1.5"
                />
                <text x="12" y="21" fill="#94a3b8" fontSize="10" fontWeight="600">
                  BUILDING BASELOAD
                </text>
                <text x="12" y="46" fill="#f8fafc" fontSize="18" fontWeight="700">
                  {point.buildingLoadKw.toFixed(1)} kW
                </text>
                <text x="12" y="66" fill="#94a3b8" fontSize="10.5">
                  HVAC, lighting &amp; base
                </text>
              </g>

              {/* Node 4: EVSE Sub-Panel */}
              <g transform="translate(575, 154)">
                <rect
                  width="162"
                  height="88"
                  rx="8"
                  fill="#0f172a"
                  stroke={evActive ? '#0284c7' : '#1e293b'}
                  strokeWidth="1.5"
                />
                <text x="12" y="21" fill="#94a3b8" fontSize="10" fontWeight="600">
                  EVSE FLEET ({numChargers} BAYS)
                </text>
                <text
                  x="12"
                  y="46"
                  fill={evActive ? '#38bdf8' : '#64748b'}
                  fontSize="18"
                  fontWeight="700"
                >
                  {evKw.toFixed(1)} kW
                </text>
                <text x="12" y="66" fill="#94a3b8" fontSize="10.5">
                  {activeBayCount} active · {queuedBayCount} queued
                </text>
                {evActive && (
                  <>
                    <circle cx="146" cy="17" r="4" fill="#38bdf8" className="animate-pulse-ring" />
                    <circle cx="146" cy="17" r="3.5" fill="#38bdf8" />
                  </>
                )}
              </g>
            </svg>
          </div>


        </div>
      )}
    </section>
  );
};
