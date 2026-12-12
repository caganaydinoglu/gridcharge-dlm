import { useEffect, useMemo, useState } from 'react';
import { Download, FileJson, Moon, Printer, Sun } from 'lucide-react';
import {
  DEFAULT_CONFIG,
  runSimulation,
  SimulationConfig,
  StrategyMetrics,
  SiteProfilePoint,
  VehicleSessionInput,
} from './engine/dlmEngine';
import { LoadProfileChart } from './components/LoadProfileChart';
import { ParameterPanel } from './components/ParameterPanel';
import { ProfileImportPanel } from './components/ProfileImportPanel';
import { MethodologyPanel } from './components/MethodologyPanel';
import { SingleLineSchematic } from './components/SingleLineSchematic';
import { SiteTopologyVisual } from './components/SiteTopologyVisual';
import { GuidePanel } from './components/GuidePanel';
import { createScenarioReport } from './engine/reportExport';

type ActiveTab = 'overview' | 'bays' | 'guide' | 'methodology';

export function App() {
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_CONFIG);
  const [siteProfile, setSiteProfile] = useState<SiteProfilePoint[] | null>(null);
  const [vehicleSessions, setVehicleSessions] = useState<VehicleSessionInput[] | null>(null);
  const [activeDlmView, setActiveDlmView] = useState<'dlm_smart' | 'dlm_equal'>('dlm_smart');
  const [selectedStep, setSelectedStep] = useState<number>(40); // 10:00 AM
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gridcharge_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('gridcharge_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  const result = useMemo(
    () => runSimulation(config, { siteProfile: siteProfile ?? undefined, vehicleSessions: vehicleSessions ?? undefined }),
    [config, siteProfile, vehicleSessions],
  );

  const applyScenario = (preset: 'overloaded_office' | 'night_residential' | 'solar_fleet') => {
    if (preset === 'overloaded_office') {
      setConfig({
        ...DEFAULT_CONFIG,
        siteType: 'office',
        transformerKva: 250,
        peakBuildingLoadKw: 135,
        solarPvKwp: 90,
        season: 'equinox',
        numChargers: 16,
        chargerPowerKw: 11,
        numVehicles: 16,
        avgEnergyNeedKwh: 32,
      });
      setSelectedStep(40);
    } else if (preset === 'night_residential') {
      setConfig({
        ...DEFAULT_CONFIG,
        siteType: 'residential',
        transformerKva: 250,
        peakBuildingLoadKw: 145,
        solarPvKwp: 35,
        season: 'winter',
        numChargers: 18,
        chargerPowerKw: 7.4,
        numVehicles: 18,
        avgEnergyNeedKwh: 28,
      });
      setSelectedStep(78);
    } else {
      setConfig({
        ...DEFAULT_CONFIG,
        siteType: 'commercial',
        transformerKva: 400,
        peakBuildingLoadKw: 165,
        solarPvKwp: 180,
        season: 'summer',
        numChargers: 24,
        chargerPowerKw: 22,
        numVehicles: 24,
        avgEnergyNeedKwh: 36,
      });
      setSelectedStep(52);
    }
  };

  const handleExportScenarioReport = () => {
    const report = createScenarioReport(
      config,
      { siteProfile: siteProfile ?? undefined, vehicleSessions: vehicleSessions ?? undefined },
      result,
    );
    const blob = new Blob([report], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gridcharge-dlm-report-' + config.siteType + '-' + config.transformerKva + 'kva.json';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const handleExportCsv = () => {
    const header = [
      'Interval_Time',
      'TX_Cap_kW',
      'Building_Load_kW',
      'Solar_PV_kW',
      'EV_Uncontrolled_kW',
      'EV_DLM_Equal_kW',
      'EV_DLM_Smart_kW',
      'Net_Grid_Uncontrolled_kW',
      'Net_Grid_DLM_Equal_kW',
      'Net_Grid_DLM_Smart_kW',
      'Tariff_USD_kWh',
      'Grid_Carbon_gCO2_kWh',
    ].join(',');

    const rows = result.intervals.map((pt) =>
      [
        pt.timeLabel,
        pt.transformerCapKw.toFixed(2),
        pt.buildingLoadKw.toFixed(2),
        pt.solarPvKw.toFixed(2),
        pt.evLoadUncontrolledKw.toFixed(2),
        pt.evLoadDlmEqualKw.toFixed(2),
        pt.evLoadDlmSmartKw.toFixed(2),
        pt.netGridUncontrolledKw.toFixed(2),
        pt.netGridDlmEqualKw.toFixed(2),
        pt.netGridDlmSmartKw.toFixed(2),
        pt.tariffUsdPerKwh.toFixed(3),
        pt.gridCarbonGPerKwh,
      ].join(','),
    );

    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cgn-gridcharge-dlm-${config.siteType}-${config.transformerKva}kva.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const activeMetrics = activeDlmView === 'dlm_smart' ? result.dlmSmart : result.dlmEqual;
  const strategies: StrategyMetrics[] = [result.uncontrolled, result.dlmEqual, result.dlmSmart];
  const selectedPoint = result.intervals[selectedStep] ?? result.intervals[0];
  const logoSrc = isDark ? './transparent_white_logo.png' : './transparent_black_logo.png';

  const engineeringVerdict = (() => {
    if (activeMetrics.fulfillmentPct < 95) {
      return {
        tone: 'warn' as const,
        title: 'Requested energy not fully delivered in this scenario',
        body: `${activeMetrics.label} delivers ${activeMetrics.fulfillmentPct.toFixed(1)}% of requested energy by the modeled departures. Check arrival/departure windows, port count, power limits, and imported site inputs.`,
      };
    }
    if (result.uncontrolled.exceedsStaticLimit && !activeMetrics.exceedsStaticLimit) {
      return {
        tone: 'neutral' as const,
        title: 'Modeled peak is below the entered static limit',
        body: `${activeMetrics.label} peaks at ${activeMetrics.peakGridImportKw.toFixed(1)} kW against the entered ${result.transformerActiveCapKw.toFixed(1)} kW threshold. This comparison does not establish transformer thermal or equipment suitability.`,
      };
    }
    return {
      tone: 'neutral' as const,
      title: 'Modeled peak compared with the entered limit',
      body: `The static model cap is ${result.transformerActiveCapKw.toFixed(0)} kW. This result does not model transformer temperature, ageing, protection, or utility-specific limits.`,
    };
  })();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-zinc-950 text-gray-900 dark:text-zinc-100 transition-colors">
      {/* Global Header */}
      <header className="border-b border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 print:border-b-0">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <img
                src={logoSrc}
                alt="CGN Logo"
                className="h-9 w-9 object-contain"
              />
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold tracking-tight text-[#0F2942] dark:text-zinc-100">
                    CGN
                  </span>
                  <span className="text-gray-300 dark:text-zinc-700">/</span>
                  <h1 className="text-sm font-semibold tracking-tight text-gray-800 dark:text-zinc-200">
                    GridCharge DLM
                  </h1>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-zinc-400">
                  EV Load Management &amp; Solar Feasibility ·{' '}
                  <a
                    href="https://github.com/caganaydinoglu"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#0F2942] dark:hover:text-zinc-200 underline decoration-gray-300 dark:decoration-zinc-700 underline-offset-2"
                  >
                    Çağan Aydınoğlu
                  </a>
                </p>
              </div>
            </div>

            <nav className="hidden items-center gap-1 md:flex print:hidden">
              {(
                [
                  { id: 'overview', label: 'Overview' },
                  { id: 'bays', label: 'EVSE Ports' },
                  { id: 'guide', label: 'How It Works' },
                  { id: 'methodology', label: 'Model Notes' },
                ] as { id: ActiveTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    activeTab === tab.id
                      ? 'bg-gray-100 dark:bg-zinc-800 text-[#0F2942] dark:text-zinc-100'
                      : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800/60 hover:text-gray-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <select
              aria-label="Scenario preset"
              onChange={(e) => {
                if (e.target.value) {
                  applyScenario(
                    e.target.value as 'overloaded_office' | 'night_residential' | 'solar_fleet',
                  );
                }
              }}
              defaultValue="overloaded_office"
              className="rounded-md border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:text-zinc-200 focus:border-[#0F2942] dark:focus:border-sky-500 focus:outline-none"
            >
              <option value="overloaded_office">Preset: Workplace 250 kVA</option>
              <option value="night_residential">Preset: Residential Night-Peak</option>
              <option value="solar_fleet">Preset: Solar Commercial Fleet</option>
            </select>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label="Toggle dark mode"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center rounded-md border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-1.5 text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              title="Print / Save PDF Report"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>

            <button
              type="button"
              onClick={handleExportScenarioReport}
              title="Download a reproducible JSON report. Review imported data before sharing."
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
            >
              <FileJson className="h-3.5 w-3.5" />
              Report JSON
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F2942] dark:bg-zinc-100 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-950 hover:bg-[#173a5e] dark:hover:bg-zinc-200 transition"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>
      </header>

      <div className="border-b border-gray-200 px-4 py-2 dark:border-zinc-800 md:hidden print:hidden">
        <label className="sr-only" htmlFor="mobile-page-section">Page section</label>
        <select
          id="mobile-page-section"
          value={activeTab}
          onChange={(event) => setActiveTab(event.target.value as ActiveTab)}
          className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-xs text-gray-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
        >
          <option value="overview">Overview</option>
          <option value="bays">EVSE Ports</option>
          <option value="guide">How It Works</option>
          <option value="methodology">Model Notes</option>
        </select>
      </div>

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-5 sm:px-6 space-y-5">
        {activeTab === 'overview' && (
          <section className="flex flex-wrap items-end justify-between gap-4 border-b border-gray-200 pb-4 dark:border-zinc-800">
            <div className="max-w-3xl">
              <h2 className="text-base font-semibold text-gray-900 dark:text-zinc-100">
                See how EV charging changes a site's grid demand
              </h2>
              <p className="mt-1 text-xs leading-5 text-gray-600 dark:text-zinc-400">
                Choose a preset or edit the site inputs. Then compare peak grid demand, energy
                delivered, and waiting vehicles across three charging strategies.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className="text-xs font-medium text-sky-700 underline decoration-sky-300 underline-offset-4 hover:text-sky-900 dark:text-sky-400 dark:decoration-sky-800 dark:hover:text-sky-300"
            >
              How to use this tool
            </button>
          </section>
        )}

        {(activeTab === 'overview' || activeTab === 'bays') && (
          <>
        {/* Engineering Feasibility Verdict */}
        <section
          className={`rounded-lg border px-4 py-3 text-xs ${
            engineeringVerdict.tone === 'pass'
              ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-200'
              : engineeringVerdict.tone === 'warn'
                ? 'border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-red-950 dark:text-red-200'
                : 'border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-gray-800 dark:text-zinc-200'
          }`}
        >
          <span className="font-semibold">{engineeringVerdict.title}: </span>
          <span className="opacity-90">{engineeringVerdict.body}</span>
        </section>

        <div className="rounded-md border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 px-4 py-2.5 text-[11px] leading-relaxed text-amber-950 dark:text-amber-200">
          Screening estimate · {siteProfile ? 'measured 15-minute site profile' : 'synthetic archetype site profile'} · {vehicleSessions ? vehicleSessions.length + ' imported vehicle sessions' : config.numVehicles + ' modeled vehicle sessions'} · Static transformer limit; validate designs with site and utility data.
        </div>

        {/* Unified Horizontal Summary Strip */}
        <section className="rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-gray-200 dark:divide-zinc-800">
          <div className="p-4">
            <div className="text-xs font-medium text-gray-500 dark:text-zinc-400">
              Peak margin to entered limit
            </div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-gray-900 dark:text-zinc-100">
              {result.transformerActiveCapKw - activeMetrics.peakGridImportKw >= 0
                ? `${(result.transformerActiveCapKw - activeMetrics.peakGridImportKw).toFixed(1)} kW`
                : `${(activeMetrics.peakGridImportKw - result.transformerActiveCapKw).toFixed(1)} kW over`}
            </div>
            <div className="mt-0.5 text-[11px] text-gray-500 dark:text-zinc-500">
              Static screening threshold · not a thermal rating
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs font-medium text-gray-500 dark:text-zinc-400">
              Peak vs entered static limit
            </div>
            <div className="mt-1 flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-semibold text-gray-900 dark:text-zinc-100">
                {activeMetrics.peakTransformerUtilPct.toFixed(1)}%
              </span>
              <span className="text-xs font-medium text-red-600 dark:text-red-400">
                vs {result.uncontrolled.peakTransformerUtilPct.toFixed(0)}% unctrl
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-gray-500 dark:text-zinc-500">
              {activeMetrics.limitExceedanceIntervals === 0
                ? '0 modeled cap exceedances'
                : `${activeMetrics.limitExceedanceIntervals} overload intervals`}
            </div>
          </div>

          <div className="p-4">
            <div className="text-xs font-medium text-gray-500 dark:text-zinc-400">
              Fleet Energy Delivered
            </div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-gray-900 dark:text-zinc-100">
              {activeMetrics.fulfillmentPct.toFixed(1)}%
            </div>
            <div className="mt-0.5 text-[11px] tabular-nums text-gray-500 dark:text-zinc-500">
              {activeMetrics.totalEvEnergyDeliveredKwh.toFixed(0)} /{' '}
              {activeMetrics.totalEvEnergyRequestedKwh.toFixed(0)} kWh by departure
            </div>
          </div>

          <div className="p-4">
            <div className="text-xs font-medium text-gray-500 dark:text-zinc-400">
              Solar-to-EV &amp; Grid CO₂
            </div>
            <div className="mt-1 flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-semibold text-emerald-700 dark:text-emerald-400">
                {activeMetrics.solarToEvKwh.toFixed(0)} kWh
              </span>
              <span className="text-xs text-gray-600 dark:text-zinc-400">
                {activeMetrics.dailyCo2Kg.toFixed(1)} kg CO₂
              </span>
            </div>
            <div className="mt-0.5 text-[11px] tabular-nums text-gray-500 dark:text-zinc-500">
              Daily charging cost: ${activeMetrics.dailyEnergyCostUsd.toFixed(2)}
            </div>
          </div>
        </section>
          </>
        )}

        {/* Main Split Layout */}
        <div className={activeTab === 'guide' ? 'grid gap-5' : 'grid gap-5 lg:grid-cols-12'}>
          {activeTab !== 'guide' && (
            <div className="lg:col-span-3 print:hidden">
              <ParameterPanel config={config} onChange={setConfig} />
              <ProfileImportPanel
                siteProfile={siteProfile}
                vehicleSessions={vehicleSessions}
                onSiteProfileChange={setSiteProfile}
                onVehicleSessionsChange={setVehicleSessions}
              />
            </div>
          )}

          <div className={activeTab === 'guide' ? 'w-full' : 'space-y-5 lg:col-span-9 print:col-span-12'}>
            {activeTab === 'guide' ? (
              <GuidePanel
                onBackToOverview={() => setActiveTab('overview')}
                onOpenMethodology={() => setActiveTab('methodology')}
              />
            ) : activeTab === 'methodology' ? (
              <MethodologyPanel
                minPilotKwPerEv={result.minPilotKwPerEv}
                transformerActiveCapKw={result.transformerActiveCapKw}
              />
            ) : (
              <>
                {activeTab === 'overview' && (
                  <SiteTopologyVisual
                    point={selectedPoint}
                    transformerKva={config.transformerKva}
                    solarPvKwp={config.solarPvKwp}
                    activeDlmView={activeDlmView}
                    numChargers={config.numChargers}
                  />
                )}

                {activeTab === 'bays' && (
                  <SingleLineSchematic
                    point={selectedPoint}
                    transformerKva={config.transformerKva}
                    powerFactor={config.powerFactor}
                    solarPvKwp={config.solarPvKwp}
                    chargerPowerKw={config.chargerPowerKw}
                    activeDlmView={activeDlmView}
                    showBayMatrix
                  />
                )}

                <LoadProfileChart
                  intervals={result.intervals}
                  transformerCapKw={result.transformerActiveCapKw}
                  selectedStep={selectedStep}
                  onSelectStep={setSelectedStep}
                  activeDlmView={activeDlmView}
                  onToggleDlmView={setActiveDlmView}
                  isDark={isDark}
                />

                {/* Strategy Comparison Table */}
                <div className="rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
                      Control Strategy Comparison
                    </h2>
                    <span className="text-xs tabular-nums text-gray-500 dark:text-zinc-400">
                      IEC 61851 6 A reference: {result.minPilotKwPerEv.toFixed(2)} kW/EV
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-zinc-800 text-gray-500 dark:text-zinc-400">
                          <th className="py-2 pr-3 font-medium">Strategy</th>
                          <th className="px-2 py-2 font-medium">Peak Grid</th>
                          <th className="px-2 py-2 font-medium">TX Util</th>
                          <th className="px-2 py-2 font-medium">Overload</th>
                          <th className="px-2 py-2 font-medium">Delivered</th>
                          <th className="px-2 py-2 font-medium">Solar→EV</th>
                          <th className="px-2 py-2 font-medium">Cost/Day</th>
                          <th className="pl-2 py-2 font-medium text-right">Limit exceedance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/80 tabular-nums">
                        {strategies.map((s) => {
                          const isOverloaded = s.exceedsStaticLimit;
                          return (
                            <tr
                              key={s.strategy}
                              className="hover:bg-gray-50 dark:hover:bg-zinc-800/40"
                            >
                              <td className="py-2.5 pr-3 font-medium text-gray-900 dark:text-zinc-100">
                                {s.label}
                              </td>
                              <td className="px-2 py-2.5 text-gray-700 dark:text-zinc-300">
                                {s.peakGridImportKw.toFixed(1)} kW
                              </td>
                              <td
                                className={`px-2 py-2.5 font-semibold ${
                                  isOverloaded
                                    ? 'text-red-600 dark:text-red-400'
                                    : 'text-sky-700 dark:text-sky-400'
                                }`}
                              >
                                {s.peakTransformerUtilPct.toFixed(1)}%
                              </td>
                              <td className="px-2 py-2.5">
                                {s.limitExceedanceIntervals > 0 ? (
                                  <span className="rounded bg-red-50 dark:bg-red-950/60 px-1.5 py-0.5 text-[11px] font-medium text-red-700 dark:text-red-300">
                                    {s.limitExceedanceIntervals} ({(s.limitExceedanceIntervals * 0.25).toFixed(1)}h)
                                  </span>
                                ) : (
                                  <span className="rounded bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                                    0 exceedances
                                  </span>
                                )}
                              </td>
                              <td className="px-2 py-2.5 text-gray-700 dark:text-zinc-300">
                                {s.fulfillmentPct.toFixed(1)}%
                              </td>
                              <td className="px-2 py-2.5 text-emerald-700 dark:text-emerald-400">
                                {s.solarToEvKwh.toFixed(1)} kWh
                              </td>
                              <td className="px-2 py-2.5 text-gray-700 dark:text-zinc-300">
                                ${s.dailyEnergyCostUsd.toFixed(2)}
                              </td>
                                </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* CGN Footer */}
      <footer className="mt-8 border-t border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 text-xs text-gray-500 dark:text-zinc-400">
          <div className="flex items-center gap-2.5">
            <img src={logoSrc} alt="CGN Logo" className="h-5 w-5 object-contain" />
            <span className="font-semibold text-gray-800 dark:text-zinc-200">CGN</span>
            <span>·</span>
            <span>Built by Çağan Aydınoğlu</span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="./guide/"
              className="font-medium text-gray-700 dark:text-zinc-300 hover:text-[#0F2942] dark:hover:text-white transition"
            >
              Engineering guide
            </a>
            <a
              href="https://github.com/caganaydinoglu"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-gray-700 dark:text-zinc-300 hover:text-[#0F2942] dark:hover:text-white transition"
            >
              GitHub
            </a>
            <span className="text-gray-300 dark:text-zinc-700">|</span>
            <span>IEC 61851 · IEC 60076</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
