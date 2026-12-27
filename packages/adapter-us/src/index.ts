/**
 * @deers-rock/adapter-us: the US country pack (Epic X M10.6). `useUSLocale()` and `useUSAdapter()` select it.
 * It imports @deers-rock/core only, never the app or another adapter.
 */

/** ADR-027 Amendment 2: the numbers have open calibration gaps. Reports print this; it stays until the owner decides. */
export const US_CALIBRATION_STATUS = "uncalibrated";

// Locale
export * from "./us-locale.js";
export * from "./us-identity.js";
export * from "./us-labels.js";
export * from "./us-geography.js";
export * from "./us-network.js";
export * from "./us-casemix.js";
export * from "./us-calendar.js";
export * from "./us-formulary.js";
export * from "./us-drugs.js";
export * from "./us-protocols.js";
export * from "./us-shifts.js";
export * from "./us-staffing.js";
export * from "./us-ed-demand.js";
export * from "./us-inpatient-demand.js";
export * from "./us-stay-outcomes.js";

// Billing
export * from "./us-adapter.js";
export * from "./us-payer.js";
export * from "./us-claims.js";
export * from "./us-drg.js";
export * from "./us-case-tariff.js";
export * from "./us-prices.js";

// Reference data (HCUP, NADAC, measured risk tiers, category hold-out)
export * from "./us-hcup-ccsr.js";
export * from "./us-ccsr-holdout.js";
export * from "./us-tier-mix.js";
export * from "./us-nadac.js";
