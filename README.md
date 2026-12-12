# GridCharge DLM Screening Studio

A browser-based **scenario screening tool** for EV charging load management. Compare uncontrolled charging, equal-share dynamic load management, and a solar/TOU-aware dispatch heuristic against a user-entered site limit.

The default scenario uses illustrative building, solar, tariff, carbon, and vehicle profiles. For a site-specific screening run, import your own 15-minute site profile and vehicle sessions from CSV. Imported files are parsed locally in the browser; the app does not upload or store them.

## What it models

- 96 daily 15-minute intervals
- Building demand, PV output, energy price, and grid carbon intensity
- Vehicle arrival/departure, initial state of charge, energy requested, battery capacity, and vehicle charge-power limit
- Installed EVSE port count and selected port rating; vehicles wait when all ports are occupied
- Uncontrolled, equal-share, and least-laxity-first/TOU charging comparisons
- Estimated energy delivery, grid import, PV allocation, and EV energy cost
- A downloadable JSON scenario report with settings, imported data (if used), and interval results
- CSV export of interval results

## Use measured inputs

Open the **Import site data** panel and download either template.

### Site profile

Provide exactly 96 rows in chronological 15-minute order. Use local site clock time from 00:00 through 23:45.

~~~csv
time,building_kw,solar_kw,tariff_usd_per_kwh,carbon_g_per_kwh
00:00,92,0,0.09,420
00:15,90,0,0.09,420
~~~

All numeric fields must be finite and non-negative. The profile replaces the modeled building load, PV, tariff, and carbon series.

### Vehicle sessions

Use one row per vehicle session. Arrival and departure must land on 15-minute boundaries. A departure earlier than arrival means the vehicle leaves the following day. energy_need_kwh is energy requested by the battery; max_charge_kw is the vehicle's AC charge-power limit. The selected EVSE port rating limits it further.

~~~csv
id,arrival,departure,battery_kwh,initial_soc_pct,energy_need_kwh,max_charge_kw
EV-001,08:00,17:00,65,35,32,11
EV-002,08:15,16:30,60,25,28,7.4
~~~

A session stays connected to a port until its departure time, even if it finishes charging early. Sessions that arrive while all ports are occupied wait. The port count comes from the EVSE & Fleet controls.

## Model boundaries

This is an engineering **screening estimate**, not a transformer thermal study, protection-coordination study, interconnection application, utility approval, or construction design.

The entered transformer nameplate, power factor, and percentage form a user-defined static site-import threshold (kW). It is not a transformer thermal limit or a standards-based capacity assessment. The app does not estimate replacement size or upgrade savings. It does not calculate top-oil or winding hot-spot temperature, thermal ageing, ambient-temperature effects, prior loading, cooling class, harmonics, phase imbalance, voltage drop, or protective-device behavior. The UI labels results as modeled peaks and screening estimates for this reason.

With no imported profile, site, PV, tariff, and carbon inputs are synthetic archetype curves. The solar allocation and tariff dispatch are heuristics, not a site-optimized controller. Daily charging cost includes EV energy only; it excludes demand charges and building energy bills. Before sharing a JSON report, review its imported interval profile and vehicle-session parameters.

Use measured data for a first-pass comparison. Have a qualified electrical engineer validate the assumptions and results before using them to make equipment or safety decisions.

## Local development

~~~bash
npm install
npm test
npm run build
npm run dev
~~~

## Tech stack

TypeScript, React 19, Vite, Tailwind CSS v4, and Vitest.
