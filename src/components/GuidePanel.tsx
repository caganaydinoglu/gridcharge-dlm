import React from 'react';

interface GuidePanelProps {
  onBackToOverview: () => void;
  onOpenMethodology: () => void;
}

export const GuidePanel: React.FC<GuidePanelProps> = ({
  onBackToOverview,
  onOpenMethodology,
}) => (
  <article className="space-y-10">
    <header className="max-w-3xl">
      <p className="text-xs font-medium text-sky-700 dark:text-sky-400">GRIDCHARGE DLM / USER GUIDE</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900 dark:text-zinc-100 sm:text-3xl">
        Screen the impact of EV charging on a site
      </h2>
      <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-zinc-300">
        GridCharge DLM compares charging schedules against the site limit you enter. It helps you see
        when charging may fit, when vehicles may wait, and how much requested energy is delivered
        before departure. It is a simulation, not a live charger controller.
      </p>
    </header>

    <section aria-labelledby="guide-power-path">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-gray-200 pb-2 dark:border-zinc-800">
        <h3 id="guide-power-path" className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
          How site power is represented
        </h3>
        <p className="text-[11px] text-gray-500 dark:text-zinc-400">Simplified electrical single-line</p>
      </div>
      <div className="overflow-x-auto py-4">
        <svg
          viewBox="0 0 900 270"
          className="min-w-[760px] w-full"
          role="img"
          aria-labelledby="power-diagram-title power-diagram-description"
        >
          <title id="power-diagram-title">GridCharge site power-flow diagram</title>
          <desc id="power-diagram-description">
            The utility transformer and solar PV feed the site busbar, which supplies building load
            and managed EV charging. The DLM simulation allocates available headroom to the EV ports.
          </desc>
          <defs>
            <marker id="guide-arrow-grid" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0 0 L8 4 L0 8 Z" fill="#64748b" />
            </marker>
            <marker id="guide-arrow-solar" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0 0 L8 4 L0 8 Z" fill="#56856c" />
            </marker>
            <marker id="guide-arrow-load" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0 0 L8 4 L0 8 Z" fill="#407a9f" />
            </marker>
          </defs>

          <path pathLength={100} className="guide-power-path guide-power-path-1" d="M210 90 H350" fill="none" stroke="#64748b" strokeWidth="2" markerEnd="url(#guide-arrow-grid)" />
          <path pathLength={100} className="guide-power-path guide-power-path-2" d="M210 196 H278 V150 H350" fill="none" stroke="#56856c" strokeWidth="2" markerEnd="url(#guide-arrow-solar)" />
          <path pathLength={100} className="guide-power-path guide-power-path-3" d="M510 104 H600 V90 H660" fill="none" stroke="#64748b" strokeWidth="2" markerEnd="url(#guide-arrow-grid)" />
          <path pathLength={100} className="guide-power-path guide-power-path-4" d="M510 142 H600 V196 H660" fill="none" stroke="#407a9f" strokeWidth="2" markerEnd="url(#guide-arrow-load)" />

          <rect x="30" y="54" width="180" height="72" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
          <text x="46" y="80" className="fill-gray-500 dark:fill-zinc-400" fontSize="12">UTILITY SUPPLY</text>
          <text x="46" y="104" className="fill-gray-800 dark:fill-zinc-100" fontSize="16" fontWeight="600">Transformer limit</text>

          <rect x="30" y="160" width="180" height="72" fill="none" stroke="#56856c" strokeWidth="1.5" />
          <text x="46" y="186" className="fill-emerald-700 dark:fill-emerald-400" fontSize="12">ON-SITE GENERATION</text>
          <text x="46" y="210" className="fill-gray-800 dark:fill-zinc-100" fontSize="16" fontWeight="600">Solar PV</text>

          <rect x="350" y="72" width="160" height="104" fill="none" stroke="#64748b" strokeWidth="1.5" />
          <text x="430" y="105" textAnchor="middle" className="fill-gray-500 dark:fill-zinc-400" fontSize="12">SITE BUSBAR</text>
          <line x1="382" y1="120" x2="478" y2="120" stroke="#64748b" strokeWidth="3" />
          <text x="430" y="151" textAnchor="middle" className="fill-gray-800 dark:fill-zinc-100" fontSize="15" fontWeight="600">Shared capacity</text>

          <rect x="660" y="54" width="210" height="72" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
          <text x="676" y="80" className="fill-gray-500 dark:fill-zinc-400" fontSize="12">SITE LOAD</text>
          <text x="676" y="104" className="fill-gray-800 dark:fill-zinc-100" fontSize="16" fontWeight="600">Building</text>

          <rect x="660" y="160" width="210" height="72" fill="none" stroke="#407a9f" strokeWidth="1.5" />
          <text x="676" y="186" className="fill-sky-700 dark:fill-sky-400" fontSize="12">MANAGED LOAD</text>
          <text x="676" y="210" className="fill-gray-800 dark:fill-zinc-100" fontSize="16" fontWeight="600">EV charging ports</text>
          <text x="430" y="221" textAnchor="middle" className="fill-gray-500 dark:fill-zinc-400" fontSize="11">
            DLM schedules charging within available headroom
          </text>
        </svg>
      </div>
      <p className="max-w-4xl text-xs leading-5 text-gray-500 dark:text-zinc-400">
        In each 15-minute interval, modeled grid import is the remaining site demand after PV:
        building load + EV charging − solar generation, floored at zero. The drawing explains the
        model; it is not a wiring or protection design.
      </p>
    </section>

    <section aria-labelledby="guide-steps">
      <h3 id="guide-steps" className="border-b border-gray-200 pb-2 text-sm font-semibold text-gray-900 dark:border-zinc-800 dark:text-zinc-100">
        A practical workflow
      </h3>
      <ol className="grid gap-x-6 gap-y-5 pt-4 sm:grid-cols-2 lg:grid-cols-4">
        <li className="border-t border-gray-300 pt-3 dark:border-zinc-700">
          <span className="font-mono text-xs text-sky-700 dark:text-sky-400">01</span>
          <h4 className="mt-2 text-sm font-semibold text-gray-900 dark:text-zinc-100">Choose a scenario</h4>
          <p className="mt-1 text-xs leading-5 text-gray-600 dark:text-zinc-400">
            Start with a preset in the top bar, then set transformer rating, power factor, building
            demand, PV, ports, and vehicle energy needs.
          </p>
        </li>
        <li className="border-t border-gray-300 pt-3 dark:border-zinc-700">
          <span className="font-mono text-xs text-sky-700 dark:text-sky-400">02</span>
          <h4 className="mt-2 text-sm font-semibold text-gray-900 dark:text-zinc-100">Add measured data</h4>
          <p className="mt-1 text-xs leading-5 text-gray-600 dark:text-zinc-400">
            In Overview, open “Import measured data (optional)” to replace synthetic 15-minute
            site profiles or vehicle sessions. Files are read in your browser and are not saved.
          </p>
        </li>
        <li className="border-t border-gray-300 pt-3 dark:border-zinc-700">
          <span className="font-mono text-xs text-sky-700 dark:text-sky-400">03</span>
          <h4 className="mt-2 text-sm font-semibold text-gray-900 dark:text-zinc-100">Compare charging</h4>
          <p className="mt-1 text-xs leading-5 text-gray-600 dark:text-zinc-400">
            Compare uncontrolled charging, equal-share DLM, and the solar / time-of-use heuristic
            using peak import, energy delivery, cost, and queue results.
          </p>
        </li>
        <li className="border-t border-gray-300 pt-3 dark:border-zinc-700">
          <span className="font-mono text-xs text-sky-700 dark:text-sky-400">04</span>
          <h4 className="mt-2 text-sm font-semibold text-gray-900 dark:text-zinc-100">Inspect the day</h4>
          <p className="mt-1 text-xs leading-5 text-gray-600 dark:text-zinc-400">
            Click or scrub the load chart to move through 96 intervals. The selected time updates the
            site overview and port-level view.
          </p>
        </li>
      </ol>
    </section>

    <section aria-labelledby="guide-strategies">
      <h3 id="guide-strategies" className="border-b border-gray-200 pb-2 text-sm font-semibold text-gray-900 dark:border-zinc-800 dark:text-zinc-100">
        What the three strategies mean
      </h3>
      <div className="overflow-x-auto">
        <table className="mt-3 w-full min-w-[640px] text-left text-xs">
          <thead className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-zinc-400">
            <tr>
              <th className="py-2 pr-4 font-medium">Strategy</th>
              <th className="py-2 pr-4 font-medium">How charging is scheduled</th>
              <th className="py-2 font-medium">Useful comparison</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-zinc-800">
            <tr>
              <th className="py-3 pr-4 font-semibold text-gray-900 dark:text-zinc-100">Uncontrolled</th>
              <td className="py-3 pr-4 text-gray-600 dark:text-zinc-400">Connected vehicles request power up to the port and vehicle limits.</td>
              <td className="py-3 text-gray-600 dark:text-zinc-400">A high-coincidence reference case.</td>
            </tr>
            <tr>
              <th className="py-3 pr-4 font-semibold text-gray-900 dark:text-zinc-100">Equal-share DLM</th>
              <td className="py-3 pr-4 text-gray-600 dark:text-zinc-400">Available headroom is shared across eligible connected vehicles.</td>
              <td className="py-3 text-gray-600 dark:text-zinc-400">A simple load-sharing baseline.</td>
            </tr>
            <tr>
              <th className="py-3 pr-4 font-semibold text-gray-900 dark:text-zinc-100">Smart Solar + TOU</th>
              <td className="py-3 pr-4 text-gray-600 dark:text-zinc-400">A heuristic gives priority to urgent departures and considers imported tariff and PV.</td>
              <td className="py-3 text-gray-600 dark:text-zinc-400">A scenario comparison, not an optimized controller.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section aria-labelledby="guide-metrics">
      <h3 id="guide-metrics" className="border-b border-gray-200 pb-2 text-sm font-semibold text-gray-900 dark:border-zinc-800 dark:text-zinc-100">
        Reading the results
      </h3>
      <dl className="grid gap-x-8 sm:grid-cols-2">
        <div className="border-b border-gray-200 py-3 dark:border-zinc-800">
          <dt className="text-xs font-semibold text-gray-900 dark:text-zinc-100">Peak grid import</dt>
          <dd className="mt-1 text-xs leading-5 text-gray-600 dark:text-zinc-400">Highest modeled grid demand across the day after accounting for building load, EV charging, and PV.</dd>
        </div>
        <div className="border-b border-gray-200 py-3 dark:border-zinc-800">
          <dt className="text-xs font-semibold text-gray-900 dark:text-zinc-100">Energy delivered</dt>
          <dd className="mt-1 text-xs leading-5 text-gray-600 dark:text-zinc-400">Requested vehicle energy delivered by each modeled departure, shown as kWh and a percentage.</dd>
        </div>
        <div className="border-b border-gray-200 py-3 dark:border-zinc-800">
          <dt className="text-xs font-semibold text-gray-900 dark:text-zinc-100">Transformer limit</dt>
          <dd className="mt-1 text-xs leading-5 text-gray-600 dark:text-zinc-400">A user-entered static kW threshold derived from nameplate kVA, power factor, and the selected limit percentage.</dd>
        </div>
        <div className="border-b border-gray-200 py-3 dark:border-zinc-800">
          <dt className="text-xs font-semibold text-gray-900 dark:text-zinc-100">Waiting vehicles</dt>
          <dd className="mt-1 text-xs leading-5 text-gray-600 dark:text-zinc-400">Vehicles waiting for a free port or enough modeled electrical headroom to charge.</dd>
        </div>
      </dl>
    </section>

    <section aria-labelledby="guide-terms">
      <h3 id="guide-terms" className="border-b border-gray-200 pb-2 text-sm font-semibold text-gray-900 dark:border-zinc-800 dark:text-zinc-100">
        Terms used in the controls
      </h3>
      <dl className="grid gap-x-8 sm:grid-cols-2">
        <div className="border-b border-gray-200 py-3 dark:border-zinc-800">
          <dt className="text-xs font-semibold text-gray-900 dark:text-zinc-100">Power factor</dt>
          <dd className="mt-1 text-xs leading-5 text-gray-600 dark:text-zinc-400">The entered factor converts transformer nameplate kVA to the model's active-power limit in kW.</dd>
        </div>
        <div className="border-b border-gray-200 py-3 dark:border-zinc-800">
          <dt className="text-xs font-semibold text-gray-900 dark:text-zinc-100">EVSE</dt>
          <dd className="mt-1 text-xs leading-5 text-gray-600 dark:text-zinc-400">Electric vehicle supply equipment: the charger and its available charging ports.</dd>
        </div>
        <div className="border-b border-gray-200 py-3 dark:border-zinc-800">
          <dt className="text-xs font-semibold text-gray-900 dark:text-zinc-100">PV</dt>
          <dd className="mt-1 text-xs leading-5 text-gray-600 dark:text-zinc-400">Photovoltaic generation from the site's solar panels.</dd>
        </div>
        <div className="border-b border-gray-200 py-3 dark:border-zinc-800">
          <dt className="text-xs font-semibold text-gray-900 dark:text-zinc-100">TOU and SoC</dt>
          <dd className="mt-1 text-xs leading-5 text-gray-600 dark:text-zinc-400">Time-of-use electricity tariff and a vehicle battery's state of charge.</dd>
        </div>
      </dl>
    </section>

    <aside className="border-l-2 border-amber-500 pl-4" aria-labelledby="guide-boundaries">
      <h3 id="guide-boundaries" className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
        Know the model boundary
      </h3>
      <p className="mt-1 max-w-4xl text-xs leading-5 text-gray-600 dark:text-zinc-400">
        Default profiles are synthetic. The transformer threshold is not a thermal loading or
        protection study, and the app does not communicate with chargers or utility meters. Cost is
        EV charging energy only; it excludes demand charges. Use measured data for screening and
        have an electrical engineer validate real equipment decisions.
      </p>
    </aside>

    <footer className="flex flex-wrap gap-3 border-t border-gray-200 pt-4 dark:border-zinc-800">
      <button
        type="button"
        onClick={onBackToOverview}
        className="rounded-md bg-[#0F2942] px-3 py-2 text-xs font-medium text-white hover:bg-[#173a5e] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
      >
        Return to the scenario
      </button>
      <button
        type="button"
        onClick={onOpenMethodology}
        className="rounded-md border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
      >
        Open methodology details
      </button>
    </footer>
  </article>
);
