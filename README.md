# GridCharge Studio

**Zero-backend EV Dynamic Load Management (DLM) & Solar-Integrated Transformer Feasibility Studio.**

Built for mechanical, electrical, and energy systems engineers evaluating whether an existing building transformer can support EV charging infrastructure without an expensive switchgear/transformer upgrade.

---

## The Real-World Engineering Problem

Multi-unit residential buildings, corporate workplaces, and commercial fleets installing 10–40 EV chargers frequently hit **transformer capacity limits**. Upgrading a utility transformer and main switchgear is expensive (\$300–\$600/kVA) and takes months of permitting—even though most parked EVs dwell for 4–12 hours.

**GridCharge Studio** models 96 daily 15-minute intervals to compare:
1. **Uncontrolled (Dumb) Charging** — Immediate full-rate charging upon arrival, quantifying exact transformer overload intervals and required kVA upgrade.
2. **Equal-Share DLM** — Real-time power sharing behind the meter, respecting transformer continuous thermal limits and the **IEC 61851 6 A minimum pilot current** floor.
3. **Smart Solar + TOU DLM** — **Least-Laxity-First (LLF)** scheduling that prioritizes urgent departures, maximizes behind-the-meter Solar PV self-consumption, and defers non-urgent charging out of peak utility tariff windows.

---

## Engineering Models & Standards

- **IEC 60076 / NEC Continuous Thermal Derating:**
  $$P_{\text{cap}} = S_{\text{tx}} \times \cos(\varphi) \times \text{ContinuousLimit\%}$$
- **IEC 61851 6 A Minimum Pilot Signal:** Enforces 1.38 kW (1-phase 230 V) or 4.16 kW (3-phase 400 V) minimum allocation per active EV; excess vehicles are queued/rotated rather than under-supplied.
- **CC-CV Acceptance Taper:** Models battery charging acceptance taper above 80% SoC down to 25% of rated EVSE power, plus 90% AC-to-DC onboard charger efficiency.
- **15-Minute Utility Demand Resolution:** 96 intervals/day with Time-of-Use (TOU) tariff tiers, hourly grid carbon intensity ($g\text{CO}_2/\text{kWh}$), and full **CSV telemetry export**.

---

## Tech Stack

- **TypeScript + React 19 + Vite + Tailwind CSS v4**
- **Vitest** for physics engine unit tests

## Local Development

```bash
npm install
npm test
npm run build
npm run dev
```
