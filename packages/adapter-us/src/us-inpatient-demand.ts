/**
 * US inpatient admission volume (Epic X, US fix 4): admissions per staffed bed from national totals.
 *
 * Source: 33,553,725 admissions divided by 775,297 staffed beds of US community hospitals (AHA Annual Survey 2024,
 * docs/us-calibration-targets.md T-CAP-4) = about 43.3 admissions per staffed bed per year. Community hospitals,
 * because the US length of stay and case mix come from HCUP, which covers community hospitals. All US hospitals
 * (T-CAP-2 / T-CAP-1) would give about 39.3.
 *
 * It stands for all inpatient admissions, whatever their route (ED, elective, transfer). It is not tuned to occupancy
 * (T-OCC-1 is a validation target), and no split by bed-size class is sourced: every size gets the same per-bed rate.
 *
 * Deterministic constants: no RNG, no clock.
 */
import type { IInpatientDemand } from "@deers-rock/core/contracts";

export const US_COMMUNITY_ADMISSIONS_2024 = 33_553_725;
export const US_COMMUNITY_STAFFED_BEDS_2024 = 775_297;
const TICKS_PER_DAY = 1440;
const DAYS_PER_YEAR = 365;

/** Inpatient admissions per staffed bed per day. */
export const US_ADMISSIONS_PER_BED_PER_DAY = US_COMMUNITY_ADMISSIONS_2024 / US_COMMUNITY_STAFFED_BEDS_2024 / DAYS_PER_YEAR;

export class USInpatientDemand implements IInpatientDemand {
  config = { countryCode: "US", displayName: "United States" };
  admissionBatchProbability(totalBeds: number, meanBatch: number): number {
    return Math.min(1, (US_ADMISSIONS_PER_BED_PER_DAY * totalBeds) / TICKS_PER_DAY / meanBatch);
  }
}
