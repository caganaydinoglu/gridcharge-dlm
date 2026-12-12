import React from 'react';

interface MethodologyPanelProps {
  minPilotKwPerEv: number;
  transformerActiveCapKw: number;
}

export const MethodologyPanel: React.FC<MethodologyPanelProps> = ({
  minPilotKwPerEv,
  transformerActiveCapKw,
}) => {
  return (
    <div className="rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-5">
      <div className="border-b border-gray-100 dark:border-zinc-800 pb-3">
        <h2 className="text-base font-semibold text-gray-900 dark:text-zinc-100">
          Engineering Methodology &amp; Governing Standards
        </h2>
        <p className="text-xs text-gray-500 dark:text-zinc-400">
          A transparent 15-minute screening model. Imported data improves the inputs, but the model does not replace an electrical study or utility review.
        </p>
      </div>

      <div className="grid gap-4 text-xs leading-relaxed text-gray-600 dark:text-zinc-300 md:grid-cols-2">
        <div className="rounded-md border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-950 p-4 space-y-1.5">
          <div className="font-semibold text-gray-900 dark:text-zinc-100">
            1. User-entered static transformer limit
          </div>
          <p>
            The screening cap is derived from apparent rating, entered power factor, and an entered percentage. It is a static threshold, not an IEC 60076 transformer thermal-loading calculation:
          </p>
          <p className="font-mono text-[11px] text-[#0F2942] dark:text-sky-400">
            P_cap = S_tx × cos(φ) × ContinuousLimit% = {transformerActiveCapKw.toFixed(1)} kW
          </p>
        </div>

        <div className="rounded-md border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-950 p-4 space-y-1.5">
          <div className="font-semibold text-gray-900 dark:text-zinc-100">
            2. IEC 61851 6 A current reference &amp; port queue
          </div>
          <p>
            The model uses a 6 A reference (1.38 kW at 230 V single-phase; 4.16 kW at 400 V three-phase) to estimate how many vehicles can be active. It does not simulate control-pilot signaling:{' '}
            <span className="font-semibold text-gray-900 dark:text-zinc-100">
              {minPilotKwPerEv.toFixed(2)} kW/EV
            </span>
            . Vehicles beyond installed ports wait for a port; connected vehicles can also wait for electrical headroom.
          </p>
        </div>

        <div className="rounded-md border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-950 p-4 space-y-1.5">
          <div className="font-semibold text-gray-900 dark:text-zinc-100">
            3. CC-CV Taper &amp; Behind-the-Meter Solar Busbar
          </div>
          <p>
            Above 80% SoC, the illustrative model tapers acceptance power linearly toward 25% of the vehicle's charge-power limit and applies an entered AC-to-battery efficiency. PV is allocated proportionally across building and EV demand.
          </p>
        </div>

        <div className="rounded-md border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-950 p-4 space-y-1.5">
          <div className="font-semibold text-gray-900 dark:text-zinc-100">
            4. Least-Laxity-First (LLF) + TOU Tariff Dispatch
          </div>
          <p>
            Vehicles are ranked by slack time (time remaining to departure minus estimated charge time). During peak tariff intervals, non-urgent sessions defer unless the modeled solar-surplus heuristic permits charging.
          </p>
        </div>
      </div>

      <div className="rounded-md border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-4 text-xs leading-relaxed text-amber-950 dark:text-amber-200">
        <div className="font-semibold">Model limits</div>
        <p className="mt-1">Without imported site data, building demand, PV generation, tariff, and grid carbon are synthetic archetype curves. Even with imported data, the transformer uses a fixed kW cap; ambient temperature, prior loading, cooling class, winding hot-spot temperature, harmonics, phase imbalance, protection settings, and utility-specific limits are outside this model.</p>
        <p className="mt-1">Upgrade cost is a user-entered cost-per-kVA screening estimate. It excludes switchgear, civil work, utility fees, demand charges, and project-specific quotes. Validate any design decision with measured data and a qualified electrical engineer.</p>
      </div>
    </div>
  );
};
