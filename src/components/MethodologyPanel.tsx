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
          Physical constraints, electrical standards, and dispatch algorithms used in this feasibility model.
        </p>
      </div>

      <div className="grid gap-4 text-xs leading-relaxed text-gray-600 dark:text-zinc-300 md:grid-cols-2">
        <div className="rounded-md border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-950 p-4 space-y-1.5">
          <div className="font-semibold text-gray-900 dark:text-zinc-100">
            1. Transformer Continuous Thermal Cap (IEC 60076 / NEC)
          </div>
          <p>
            Active power ceiling is derived from apparent rating, site power factor, and continuous
            thermal derating:
          </p>
          <p className="font-mono text-[11px] text-[#0F2942] dark:text-sky-400">
            P_cap = S_tx × cos(φ) × ContinuousLimit% = {transformerActiveCapKw.toFixed(1)} kW
          </p>
        </div>

        <div className="rounded-md border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-950 p-4 space-y-1.5">
          <div className="font-semibold text-gray-900 dark:text-zinc-100">
            2. IEC 61851 6 A Minimum Pilot Current &amp; Queueing
          </div>
          <p>
            EV onboard chargers disconnect below a 6 A pilot signal (1.38 kW on 1-phase 230 V;
            4.16 kW on 3-phase 400 V). Enforced floor:{' '}
            <span className="font-semibold text-gray-900 dark:text-zinc-100">
              {minPilotKwPerEv.toFixed(2)} kW/EV
            </span>
            . When headroom drops below N × P_min, excess vehicles queue rather than under-supply.
          </p>
        </div>

        <div className="rounded-md border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-950 p-4 space-y-1.5">
          <div className="font-semibold text-gray-900 dark:text-zinc-100">
            3. CC-CV Taper &amp; Behind-the-Meter Solar Busbar
          </div>
          <p>
            Above 80% State-of-Charge (SoC), EV acceptance power tapers linearly down to 25% of
            rated EVSE power, with 90% AC-to-DC onboard charger efficiency. Solar PV offsets 400 V
            busbar demand proportionally between the building baseload and EVSE sub-panel.
          </p>
        </div>

        <div className="rounded-md border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-950 p-4 space-y-1.5">
          <div className="font-semibold text-gray-900 dark:text-zinc-100">
            4. Least-Laxity-First (LLF) + TOU Tariff Dispatch
          </div>
          <p>
            Vehicles are ranked by slack time (time remaining to departure minus required charging
            duration). Non-urgent EVs defer charging during peak tariff windows (17:00–22:00) unless
            surplus behind-the-meter Solar PV is available.
          </p>
        </div>
      </div>
    </div>
  );
};
