# @deers-rock/adapter-us

**Uncalibrated.** Some numbers come from public US sources, others are placeholders, and the calibration gaps are still open. Do not use the output as evidence about US hospitals. The code carries the same label as `US_CALIBRATION_STATUS`.

The US country pack for the Deer's Rock hospital simulation: patient identity, case mix, calendar, formulary, order sets, shifts, staffing, emergency demand, stay outcomes, transfer network, payers, claims, MS-DRG payment and prices. CPT codes are not included.

It implements the contracts of `@deers-rock/core/contracts` and imports only `@deers-rock/core`.

```ts
import { useUSLocale, useUSAdapter } from "@deers-rock/adapter-us";

useUSLocale();   // 10 locale slots
useUSAdapter();  // 4 billing slots
```

Call both before the world is created, never during a run. Inside the app, use `configureCountry("US")`, which does both.

Random disasters are off in US worlds. `useCalendar(new USCalendar(true))` after the calls above switches them on, as in results made before 2026-12-26.

Sources and open gaps: `docs/us-calibration-targets.md` in the repository.
