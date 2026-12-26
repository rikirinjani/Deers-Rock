/**
 * Diagnosis selection utility — shared between markov.ts and finance.ts
 * Avoids circular dependency by extracting the common logic.
 */
import type { Patient } from "../patient/schema.js";
/** Lives in packages/core (Epic X M10.6), because the payer rules of a country pack need it. */
export { getPrimaryDiagnosis } from "@deers-rock/core";

/**
 * Select primary diagnosis code using priority-based selection (ADR-021).
 * Lower priority number = higher importance. Ties broken by ICD code alphabetically.
 */
export function selectPrimaryDiagnosisCode(patient: Patient | undefined): string {
  if (!patient) return "UNKNOWN";
  const activeDx = patient.diagnoses.filter(d => d.active);
  if (activeDx.length === 0) {
    const fallback = patient.diagnoses[0];
    return fallback ? fallback.code : "UNKNOWN";
  }
  // Sort by priority (default 99 if not set), then by code for determinism
  activeDx.sort((a, b) => {
    const pa = a.priority ?? 99;
    const pb = b.priority ?? 99;
    if (pa !== pb) return pa - pb;
    return a.code < b.code ? -1 : a.code > b.code ? 1 : 0;
  });
  return activeDx[0]!.code;
}
