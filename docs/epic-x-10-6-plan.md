# Epic X, M10.6: Productization — plan

**Status:** steps 1 and 2 done 2026-12-25; ADR-027 Amendment 2 accepted by the owner the same day. Step 3 done 2026-12-26. Step 4 done the same day except the app/API config field. What remains: see "Left after steps 3 and 4". **Decision (owner, 2026-11-04):** npm workspaces plus TypeScript project references (option A); the single-package subpath-export option is rejected. **Depends on:** 10.5c (package move starts after calibration, so the `us-*` files are not edited in two places at once).

## Steps

| # | Output | Size |
|---|---|---|
| 1 | ADR-027 amendment: workspaces + project references, package boundaries, versioning, "uncalibrated" labelling | S |
| 2 | Contracts and the types they need into `packages/core/src/contracts` (`@deers-rock/core/contracts`), re-exported by `src/locale/contracts.ts` and `src/engine/billing/contracts.ts`; delete the drift test | M |
| 3 | **Done.** Adapters into packages: Indonesian pack to `adapter-indonesia` (also closes the 10.2 leftovers: `ina-cbg.ts`, `price-tables.ts`, 205-drug catalogue behind a price/catalogue seam), US pack to `adapter-us` | M |
| 4 | **Done, except the config field.** Both `registry.ts` files into core, without the Indonesian default; `configureCountry("US" \| "ID")`: locale + billing adapter selected together, the app sets the default; app/API config field | S |
| 5 | Package metadata, exports, semver, README per package; CI build from a clean clone; private registry first | S |
| 6 | Demo script (US and Indonesian world side by side) and client guide | S |

**How steps 3 and 4 were done**
- Core now holds the running code that both packs and the engine share: random numbers, counters, reference year, base drug catalogue, diagnosis list and the 15 country slots. Each exists once per process (`tests/core-single-instance.test.ts`).
- `packages/adapter-indonesia` holds the Indonesian pack: identity and region data, referral geography, payers, claims, INA-CBG tariffs, prices, calendar, shifts and the other locale parts. `packages/adapter-us` holds the US pack. Both import core only.
- `src/locale/registry.ts` and `src/engine/billing/registry.ts` stay in `src`, but only register the Indonesian pack as the default. `configureCountry` is in `src/locale/configure-country.ts`.
- The AI coder and the layout money model need case tariffs outside billing. They read them through core (`getCaseTariff`). Since 2026-12-26 this is a country slot: INA-CBG in Indonesia, MS-DRG in the US. The layout money model needs INA-CBG packages and refuses to run in US worlds.
- Build, lint, CI and the runtime image build the packages first. Tests read them from source.

**Left after steps 3 and 4**
- Step 4: a country setting in the app and API. Today only code can call `configureCountry`.
- Steps 5 and 6.
- Indonesian parts that were still active in US worlds: labels, FHIR currency and SIRS were fixed on 2026-12-26, then INA-CBG in the AI coder and the "BPJS Kesehatan" fallback in `finance.ts`. Others remain (separate work).
- The base drug catalogue and diagnosis list in core are Indonesian data (names, `costIdr`). The US pack is computed from them.
- The older `AdapterRegistry` class stays in core, because `packages/adapter-khanza` and the procedure-code test use it. `adapter-khanza` does not compile (see ROADMAP 10.6).

**Separate owner decision:** the rename of the `…Idr` fields (see Preconditions). It is not part of any step.

Gate after every move: E1 hashes (`1a246b56…`, `0e17da3a…` since 2026-12-27, when "admitted" ED visits were first closed; `285fee83…`, `d7374513…` earlier that day, after two billing bugs were fixed; `f98b3854…`, `27662330…` from 2026-12-24; before that `084024be…`, `068b07b2…`), three finance-golden hashes, full vitest suite, all byte-identical for the Indonesian default. US check since 2026-12-25: `src/experiment/us-baseline.ts --seed 7 --patients 50`, SHA-256 of the result as compact JSON without `wallSeconds`, with `--ticks 7200` (about half a minute) and `--ticks 14400` (about two minutes, includes deaths). Current values for both countries are in `docs/us-calibration-targets.md`, "Current reference values". Since 2026-12-28 (the admission order no longer depends on the encounter limit) two of the finance values and all four US values are new; the E1 values are unchanged. History: until 2026-12-26 the US values were `7ab08d36d155405e` and `eb0d91803baa1ab4`; from 2026-12-26 to 2026-12-27 these two needed `--random-disasters`.

## End-to-end test plan

The Khanza path proves the Indonesian pipeline against a real external system (synthetic data loaded into Khanza, then audited). The same idea for the packages, in three layers:

1. **Packaging E2E (no external system, automated in CI).** Clean clone, `npm pack` each package, install the tarballs into an empty consumer project (not the monorepo), `configureCountry("US")`, run a 14-day world, and assert: it runs, the output hashes equal the monorepo run for the same seed (proves the packaging changed nothing), and no Indonesian residue appears in a US run (IDR amounts, Indonesian labels, BPJS/JR payers). Repeat for `"ID"` against the frozen Indonesian baselines.
2. **Interface E2E (US analogue of the Khanza load) - decided: OpenEMR + FHIR (owner, 2026-11-04; no client or US system exists).** (a) HAPI FHIR server in Docker as validator: the adapter exports patients, encounters, ICD-10-CM diagnoses, medications and observations as FHIR R4 bundles, the server accepts or rejects them; cheap, runs in CI. (b) Load the same bundles into OpenEMR (Docker on the VPS, like Khanza) through its FHIR/REST API, not direct SQL, and audit counts and per-patient diagnoses/medications. (c) Claims: export X12 837 (and 835 for paid claims), check with a public X12 validator, compare DRG, payer and amounts with the simulator (claim-parity analogue). Limits: no CPT (professional claims use ICD-10-PCS/HCPCS II); passing shows standard-conformant data, not clinical accuracy; OpenEMR version and API details to be taken from its docs when built. Heavy runs go to the VPS/cloud, not the laptop.
3. **Real-system E2E (only with a client).** No client exists today; if one appears with a US test environment, load the synthetic output and audit it the way `khanza-r5` is audited.

Preconditions: step A showed the earlier payer-mix and IDR-ambulance concerns were a measurement artifact and a field name, not defects (see the 10.5c plan, section 8). Layer 1's residue check must therefore read payers from encounters, and the `costIdr` / `ambulanceChargedIdr` names are still to become currency-neutral. That changes API keys and the E1 summary hash, so it is a deliberate re-baseline and needs its own owner decision.

## Risks

- An import-path change can shift a hash: the byte-identical gate runs after every move.
- A public publish of placeholder numbers would mislead: all packages stay private (`"private": true`) and the US package stays labelled "uncalibrated" until the owner decides otherwise.
- CPT is not included unless a client asks for it.
