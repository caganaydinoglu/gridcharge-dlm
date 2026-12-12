import React, { useState } from 'react';
import {
  SiteProfilePoint,
  VehicleSessionInput,
} from '../engine/dlmEngine';
import {
  parseSiteProfileCsv,
  parseVehicleSessionsCsv,
  SITE_PROFILE_TEMPLATE,
  VEHICLE_SESSIONS_TEMPLATE,
} from '../engine/csvImport';

interface ProfileImportPanelProps {
  siteProfile: SiteProfilePoint[] | null;
  vehicleSessions: VehicleSessionInput[] | null;
  onSiteProfileChange: (profile: SiteProfilePoint[] | null) => void;
  onVehicleSessionsChange: (sessions: VehicleSessionInput[] | null) => void;
}

export const ProfileImportPanel: React.FC<ProfileImportPanelProps> = ({
  siteProfile,
  vehicleSessions,
  onSiteProfileChange,
  onVehicleSessionsChange,
}) => {
  const [siteError, setSiteError] = useState('');
  const [vehicleError, setVehicleError] = useState('');

  const importSiteProfile = async (file?: File) => {
    setSiteError('');
    if (!file) return;
    try {
      onSiteProfileChange(parseSiteProfileCsv(await file.text()));
    } catch (error) {
      setSiteError(error instanceof Error ? error.message : 'Could not read this site profile.');
    }
  };

  const importVehicleSessions = async (file?: File) => {
    setVehicleError('');
    if (!file) return;
    try {
      onVehicleSessionsChange(parseVehicleSessionsCsv(await file.text()));
    } catch (error) {
      setVehicleError(error instanceof Error ? error.message : 'Could not read this vehicle schedule.');
    }
  };

  return (
    <details className="mt-4 rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
      <summary className="cursor-pointer px-4 py-3 text-xs font-semibold text-gray-700 dark:text-zinc-300">
        {siteProfile || vehicleSessions ? 'Measured data active · manage imports' : 'Import measured data (optional)'}
      </summary>
      <div className="border-t border-gray-100 dark:border-zinc-800 p-4 space-y-4">
        <p className="text-[11px] leading-relaxed text-gray-500 dark:text-zinc-400">
          Use measured 15-minute demand, PV, tariff, and carbon data plus actual vehicle sessions.
          Files are read locally for this page session. They are not uploaded or saved.
        </p>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="site-profile-csv" className="text-xs font-medium text-gray-700 dark:text-zinc-300">
            Site profile (96 rows)
          </label>
          {siteProfile && (
            <button type="button" onClick={() => onSiteProfileChange(null)} className="text-[11px] text-sky-700 dark:text-sky-400 hover:underline">
              Use modeled profile
            </button>
          )}
        </div>
        <input
          id="site-profile-csv"
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => void importSiteProfile(event.target.files?.[0])}
          className="block w-full text-[11px] text-gray-600 dark:text-zinc-400 file:mr-2 file:rounded file:border-0 file:bg-gray-100 dark:file:bg-zinc-800 file:px-2 file:py-1 file:text-[11px] file:font-medium"
        />
        <a
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent(SITE_PROFILE_TEMPLATE)}
          download="gridcharge-site-profile-template.csv"
          className="text-[11px] text-sky-700 dark:text-sky-400 hover:underline"
        >
          Download CSV template
        </a>
        {siteProfile && (
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
            Imported site data: {siteProfile.length} intervals · peak load {Math.max(...siteProfile.map((row) => row.buildingLoadKw)).toFixed(1)} kW
          </p>
        )}
        {siteError && <p role="alert" className="text-[11px] text-red-600 dark:text-red-400">{siteError}</p>}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="vehicle-sessions-csv" className="text-xs font-medium text-gray-700 dark:text-zinc-300">
            Vehicle sessions
          </label>
          {vehicleSessions && (
            <button type="button" onClick={() => onVehicleSessionsChange(null)} className="text-[11px] text-sky-700 dark:text-sky-400 hover:underline">
              Use modeled fleet
            </button>
          )}
        </div>
        <input
          id="vehicle-sessions-csv"
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => void importVehicleSessions(event.target.files?.[0])}
          className="block w-full text-[11px] text-gray-600 dark:text-zinc-400 file:mr-2 file:rounded file:border-0 file:bg-gray-100 dark:file:bg-zinc-800 file:px-2 file:py-1 file:text-[11px] file:font-medium"
        />
        <a
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent(VEHICLE_SESSIONS_TEMPLATE)}
          download="gridcharge-vehicle-sessions-template.csv"
          className="text-[11px] text-sky-700 dark:text-sky-400 hover:underline"
        >
          Download CSV template
        </a>
        {vehicleSessions && (
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
            Imported fleet: {vehicleSessions.length} sessions · {Math.max(...vehicleSessions.map((row) => row.energyNeedKwh)).toFixed(1)} kWh maximum requested per vehicle
          </p>
        )}
        {vehicleError && <p role="alert" className="text-[11px] text-red-600 dark:text-red-400">{vehicleError}</p>}
      </div>

      <p className="border-t border-gray-100 dark:border-zinc-800 pt-3 text-[10px] leading-relaxed text-gray-500 dark:text-zinc-500">
        Screening estimate only. The transformer limit remains a user-entered static assumption; this tool does not calculate transformer temperatures, protection coordination, or utility approval.
      </p>
      </div>
    </details>
  );
};
