# ADR-027: International Adapter Architecture — US Healthcare

**Status:** Accepted  
**Date:** 2026-10-09  
**Supersedes:** None  
**Related:** ADR-004 (Bounded State), ADR-015 (Finance), ADR-018 (AI Coder)

## Context

Deer's Rock currently targets Indonesian public hospitals (RSUD Type C) with:
- BPJS Kesehatan as dominant payer (80%+)
- INA-CBG tariff system (Permenkes 28/2020)
- Indonesian patient identity (NIK, RT/RW addresses)
- Puskesmas referral chain
- E-Catalogue formulary (205 drugs)

An international client requires a **US hospital simulation** with fundamentally different:
- Insurance landscape (Medicare, Medicaid, Private, TRICARE, VA)
- Billing codes (CPT for procedures, HCPCS for supplies)
- Payment model (MS-DRG instead of fixed tariffs)
- Patient responsibility (deductible + copay + coinsurance)
- Claims process (clearinghouse, EOB, prior authorization)

The question is **how to structure adapters** to support multiple countries without duplicating core logic.

## Decision

### Package Structure: Separate npm Packages (Monorepo)

```
Deers-Rock/
├── packages/
│   ├── core/                  # @deers-rock/core — shared engine
│   │   └── src/
│   │       ├── engine/        # world, markov, clock, event-queue
│   │       ├── patient/       # schema, generator
│   │       ├── agent/         # system, types
│   │       ├── referral/      # base referral logic
│   │       └── ...
│   ├── adapter-indonesia/     # @deers-rock/adapter-indonesia
│   │   └── src/
│   │       ├── payer/         # BPJS, JR, private
│   │       ├── tariff/        # INA-CBG
│   │       ├── formulary/     # E-Catalogue
│   │       └── identity/      # NIK generator
│   ├── adapter-us/            # @deers-rock/adapter-us
│   │   └── src/
│   │       ├── payer/         # Medicare, Medicaid, Private
│   │       ├── tariff/        # MS-DRG
│   │       ├── formulary/     # FDA-approved drugs
│   │       └── identity/      # MRN generator
│   └── app/                   # @deers-rock/app — web server
├── kaggle/
└── docs/
```

### Interface Contracts (Core Abstractions)

```typescript
// packages/core/src/adapters/payer-system.ts
export interface IPayerSystem {
  assignPayer(patient: Patient, rng: () => number): PayerAssignment;
  submitClaim(encounter: Encounter, tariff: TariffEntry): Claim;
  adjudicate(claim: Claim): AdjudicationResult;
  getCoverageRatio(payer: string): number;
}

// packages/core/src/adapters/tariff-system.ts
export interface ITariffSystem {
  lookupTariff(icd10: string, cpt?: string, severity?: SeverityLevel): TariffEntry;
  inferSeverity(diagnoses: Diagnosis[]): SeverityLevel;
  calculatePatientResponsibility(total: number, tariff: TariffEntry, payer: PayerAssignment): FinancialBreakdown;
}

// packages/core/src/adapters/formulary.ts
export interface IFormulary {
  getDrug(code: string): DrugRecord;
  getDrugPrice(code: string, payer: string): number;
  getEssentialDrugs(): string[];
}

// packages/core/src/adapters/identity.ts
export interface IIdentityGenerator {
  generatePatientId(): string;
  generateEncounterId(): string;
  generateBedId(): string;
  generateAgentId(): string;
  formatNationalId(patient: Patient): string;  // NIK for ID, MRN for US
}
```

### Migration Strategy

1. **Phase 1** (this sprint): Define interfaces, extract Indonesia to adapter package
2. **Phase 2** (next sprint): Build US adapter (Medicare/MS-DRG)
3. **Phase 3**: Migrate core engine to use interfaces
4. **Phase 4**: Publish to npm as separate packages

## US-Specific Requirements

### Payer Mix (US Hospital, 2024 benchmarks)
| Payer | Share | Notes |
|-------|-------|-------|
| **Private Insurance** | 40-50% | Employer-sponsored, negotiated rates |
| **Medicare** | 20-25% | Age 65+, disability, ESRD |
| **Medicaid** | 15-20% | Low-income, state-administered |
| **Self-pay** | 5-10% | Uninsured, out-of-network |
| **TRICARE/VA** | 2-5% | Military, veterans |

### Billing Differences vs Indonesia

| Aspect | Indonesia | United States |
|--------|-----------|---------------|
| **Diagnosis codes** | ICD-10-WM | ICD-10-CM |
| **Procedure codes** | CBG group | CPT-4 + HCPCS Level II |
| **Payment model** | Fixed tariff per CBG | MS-DRG (severity-adjusted) |
| **Patient responsibility** | Co-pay (10-20%) | Deductible + Copay + Coinsurance |
| **Claims submission** | Direct to BPJS | Clearinghouse → Payer |
| **Prior authorization** | Rare | Common for procedures |
| **Charge master** | Standardized | Hospital-specific pricing |
| **EOB** | Simple statement | Complex Explanation of Benefits |

### MS-DRG vs INA-CBG

| Feature | INA-CBG (ID) | MS-DRG (US) |
|---------|--------------|-------------|
| **Groups** | ~1,500 | ~750 |
| **Severity** | SEP 0-4 (15 points) | MCC/CC adjustment |
| **Weight** | Fixed tariff (IDR) | Relative weight × base rate |
| **Calculation** | ICD-10 → CBG group | ICD-10-CM + CPT → DRG |
| **Payment** | Single rate per admission | Rate × DRG weight × adjustment |

### Key US Logic Changes

1. **Payer assignment**: Age-based (Medicare 65+, Medicaid by income, Private by employment)
2. **Tariff lookup**: MS-DRG table with relative weights
3. **Claim adjudication**: Deductible first, then copay/coinsurance
4. **Denial reasons**: Prior auth missing, medical necessity, out-of-network
5. **Revenue cycle**: Charge → Claim → Adjudication → Payment → EOB

## Consequences

### Positive
- Core engine stays clean and country-agnostic
- Each country adapter is independently testable
- New countries can be added without touching core
- Bundle size: users only install their country adapter

### Negative
- Initial migration effort: extract Indonesia to adapter
- Monorepo adds build complexity (workspace config)
- Cross-package testing needed
- Version coupling: core changes require adapter updates

### Trade-offs
- **For separate packages**: Isolation, independent releases, smaller bundles
- **Against separate packages**: More maintenance, version sync complexity
- **Mitigation**: Use npm workspaces for dev; version core as peerDep

## Implementation Plan

| Phase | Work | Effort |
|-------|------|--------|
| **1** | Define interface contracts in `packages/core/src/adapters/` | 1 day |
| **2** | Extract Indonesia payer/tariff/formulary to `adapter-indonesia` | 2 days |
| **3** | Build US payer (Medicare/Medicaid/Private) | 2 days |
| **4** | Build US tariff (MS-DRG lookup) | 2 days |
| **5** | Build US identity (MRN generator) | 0.5 day |
| **6** | Wire core to use adapters via dependency injection | 1 day |
| **7** | Add US integration tests | 1 day |
| **8** | Monorepo setup (npm workspaces) | 0.5 day |
| **Total** | | **~10 days** |

## References
- CMS MS-DRG Glossary: https://www.cms.gov/Medicare/Medicare-Fee-for-Service-Payment/AcuteInpatientPPS/MS-DRG-Classifications-and Software.html
- ICD-10-CM: https://www.cdc.gov/nchs/icd/icd10cm.htm
- CPT Codes: https://www.ama-assn.org/practice-management/cpt
- Medicare Payment Advisory Commission (MedPAC) reports

## Amendment 1 — Billing lifecycle contracts and pluggable procedure codes (2026-11-02, Epic X M10.1)

**Status:** Accepted (owner approved Epic X scope 2026-11-02: full US hospital simulation, single repo)

**Why:** The original `IPayerSystem.submitClaim → adjudicate` is a single step. The engine's Epic IX billing (`src/engine/finance.ts`) is a multi-stage lifecycle with a chart-coded gate, batch verification and a causal denial taxonomy. Interfaces must cover that before 10.2 can move the Indonesian rules behind them without behaviour change.

**Added (types only, `packages/core/src/adapters/`):**
- `billing.ts`: `ClaimStatus`, `DenialCode` (+ category, recoverable), `IChargePolicy` (rates, room-class multiplier, drug markup), `ClaimContext`, `ClaimDraft`, `VerificationOutcome`, `IClaimLifecycle` (`canSubmit`, `buildClaim`, `verify`, `denialTaxonomy`, cadence `verifyEveryTicks`/`batchSize`, `rngDrawsPerVerification`).
- `IAdapterConfig.currencyMinorUnits?` (IDR 0, USD 2).
- `procedure-codes.ts`: `IProcedureCodeProvider`, `NullProcedureCodeProvider`; `AdapterRegistry.procedureCodes({cptEnabled})` resolves CPT only if enabled and registered, else the public default (ICD-10-PCS + HCPCS II), else a null provider. CPT lives in a separate private package `@deers-rock/codes-cpt`, enabled only on client demand; no CPT data in this repo.

**Determinism rules:** adapters never use `Math.random` or the wall clock; RNG only via the supplied `rng`, with a draw count that is a pure function of inputs. 10.2 must keep frozen baselines (`vitals-v1`, `clinical-v1`) byte-identical.

**Unchanged at that time:** existing `IPayerSystem`/`ITariffSystem` signatures. They were removed with the skeleton adapters on 2026-12-26 (Amendment 2).

**Also fixed:** `packages/core/src/index.ts` re-exported from a non-existent `./src/adapters/` path, so core did not compile; now `./adapters/`.

## Amendment 2 — Package boundaries for productization (2026-12-25, Epic X M10.6)

**Status:** Accepted (owner, 2026-12-25). The tooling, npm workspaces plus TypeScript project references, was decided by the owner on 2026-11-04.

**Why:** The contracts existed twice, in `src` and in `packages/core`, kept equal by a test, because `src` could not import a workspace package. A country pack can only become a package when there is one contract to build against.

**Boundaries and import directions**

| Part | Holds | May import |
|---|---|---|
| `packages/core` | the contracts and the types they need; since step 3 also the registry state and the running code that packs and engine share | nothing from `src` or from an adapter |
| `packages/adapter-*` | one country pack each | core only, never `src` or another adapter |
| `src` | the engine and the app | core; adapters only where the country is chosen (one exception, below) |

**Exception (owner decision, 2026-12-26):** only `src/experiment/us-baseline.ts` and `src/experiment/us-ccsr-output.ts` may import US reference data directly from `@deers-rock/adapter-us`, because they are US-only experiments and not part of the engine. Any further file needs a new owner decision. `tests/core-single-instance.test.ts` checks this list.

**One declaration per type.** The contract types (45 in step 2, 50 after step 3) are declared once, in `packages/core/src/contracts/`. The engine files that used to declare them re-export them with `export type`, so engine imports stay as they were.

**One import path per module.** Another package is imported by its package name, never by a path into its `src`. Otherwise the same file can load twice and its state exists twice: a country set in one copy would not be seen in the other. One test still imports core's source by path (`tests/adapter-procedure-codes.test.ts`); it changes when the old registry goes.

**Contracts have their own entry, `@deers-rock/core/contracts`.** In step 2 core's main entry already had 18 of the same names, and three of them (`PayerType`, `Identity`, `IFormulary`) meant something different there. Those three went with the skeleton adapters in step 3; the billing contract types that the main entry still exports are the same declarations. New code uses the contracts entry.

**Registries (moved 2026-12-26, together with step 3).** Core holds the state without a default, so it depends on no pack. `src/locale/registry.ts` and `src/engine/billing/registry.ts` register the Indonesian pack as the default at start-up, and `configureCountry` selects locale and billing together.

**Solved in step 3:** the country packs used engine code at runtime. The random numbers, drug catalogue, diagnosis pool and world counters moved to core; the identity generator and its data moved into the Indonesian pack. Case tariffs that the engine needs outside billing (AI coder, layout money model) are a country slot in core since 2026-12-26: INA-CBG in the Indonesian pack, MS-DRG in the US pack, no INA-CBG in US worlds. A chart carries the fields of its own system: `cbgGroup`, `sep` and `tariffIdr` hold INA-CBG and rupiah only; other systems fill `system`, `group`, `amount` and `currency`. The layout money model is INA-CBG only and refuses to run in US worlds.

**Older `AdapterRegistry` and interfaces in core:** the interfaces (`interfaces.ts` and those in `system.ts`) were removed in step 3, when the real packs replaced the skeletons. The procedure-code provider is kept. The `AdapterRegistry` class in `system.ts` is still there, because the procedure-code test and `adapter-khanza` use it. New code does not use it.

**Names ending in `Idr`** (such as `costIdr`) moved unchanged. Renaming them changes API keys and a reference hash, so it is a separate owner decision.

**Build**
- The packages are built first (`tsc -b`, core before the packs), then the app with plain `tsc`. `npm run build` and `npm run lint` do both. `tsc -b --noEmit` does not work with this setup (TS6310).
- In step 2 all imports from core are type-only. The emitted JavaScript stays identical, and tests, `tsx` and the runtime image need no built package. Since step 3 the packages contain running code: CI, `tsx` and the runtime image need them built and installed. Tests read them from source and need no build.

**Versioning:** all `@deers-rock/*` packages share one version and are released together while below 1.0. Before the first release, an adapter names the exact core version it was built with, instead of today's `*`. A breaking contract change raises the minor version.

**"Uncalibrated" label:** before any release, the US package says "uncalibrated" in its package description, at the top of its README and in an exported constant that reports can print. `us-v1` is frozen but has open calibration gaps, so the label stays until the owner decides that these are closed.

**Private until the owner decides otherwise:** every package has `"private": true`, which makes `npm publish` refuse.

**Gate for every move:** the Indonesian hashes and the US check are unchanged. For a type-only move the emitted `.js` files are also byte-identical.
