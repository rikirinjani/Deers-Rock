/**
 * An encounter is billed at most once and the patient's share is collected at most once. The two markers
 * (claimFiledAt, patientShareCollectedAt) sit on the encounter: they are saved with it, they outlive the pruned
 * claim, charges and payments, and they go when cleanup.ts prunes the encounter. After that nothing can be
 * filed or collected, because billing and the cashier both need the encounter record.
 */
import type { HospitalState } from "../state-store.js";
import type { Encounter, InsuranceClaim } from "../../patient/schema.js";

/** True while the cashier still has to collect the patient's share of this claim. */
export function isPatientShareOpen(claim: InsuranceClaim, encounter: Encounter | undefined): boolean {
  return claim.status === "paid" && claim.patientResponsibility > 0
    && encounter !== undefined && encounter.patientShareCollectedAt === undefined;
}

/**
 * Billing markers for snapshots written before the markers existed; changes nothing in newer ones.
 *  - claim still there: filed. Its share counts as collected if a payment or a paid charge shows it, or if all
 *    charges are gone (only paid charges were pruned).
 *  - claim pruned, but a payment or a paid charge remains: filed and collected.
 *  - no trace left: looks the same as "not billed yet", so the encounter is billed once more at most.
 */
export function backfillBillingMarkers(state: HospitalState): HospitalState {
  const paidAt = new Map<string, number>();
  const hasCharges = new Set<string>();
  for (const c of state.charges.values()) {
    hasCharges.add(c.encounterId);
    if (c.paid) paidAt.set(c.encounterId, c.billedAt);
  }
  for (const p of state.payments.values()) paidAt.set(p.encounterId, p.paidAt);

  let encounters: Map<string, Encounter> | null = null;
  for (const enc of state.encounters.values()) {
    if (enc.status !== "discharged" || enc.claimFiledAt !== undefined) continue;
    const claim = state.insuranceClaims.get(`CLM-${enc.id}`);
    const collected = paidAt.get(enc.id);
    if (!claim && collected === undefined) continue;
    const marked: Encounter = { ...enc, claimFiledAt: claim?.submittedAt ?? collected! };
    if (collected !== undefined) marked.patientShareCollectedAt = collected;
    else if (claim && isPatientShareOpen(claim, enc) && !hasCharges.has(enc.id)) {
      marked.patientShareCollectedAt = claim.resolvedAt ?? claim.submittedAt;
    }
    if (encounters === null) encounters = new Map(state.encounters);
    encounters.set(enc.id, marked);
  }
  return encounters === null ? state : { ...state, encounters };
}
