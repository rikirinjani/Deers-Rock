# @deers-rock/adapter-indonesia

The Indonesian country pack for the Deer's Rock hospital simulation, and the default of the engine: identity (NIK, addresses), case mix, calendar, formulary, shifts, staffing, emergency demand, stay outcomes, referral network, payers (BPJS, Jasa Raharja, private, self-pay), claims, INA-CBG tariffs and prices in rupiah.

It implements the contracts of `@deers-rock/core/contracts` and imports only `@deers-rock/core`. The base drug catalogue and the diagnosis list are in core, because the US pack builds on them too.

```ts
import { IndonesiaPriceBook, INA_CBG, lookupCbgTariff } from "@deers-rock/adapter-indonesia";
```

The app registers this pack as the default when it starts (`src/locale/registry.ts` and `src/engine/billing/registry.ts`). `configureCountry("ID")` goes back to it after another country was selected.

Many numbers are placeholders without a source; they are frozen as the reference for regression tests. Do not use them as evidence about Indonesian hospitals.
