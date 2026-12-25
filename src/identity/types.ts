import type { ReferralFacility } from "@deers-rock/core/contracts";
export type { Gender, NIK, Address, Identity, Religion, MaritalStatus, ReferralFacility } from "@deers-rock/core/contracts";

export interface ProvinceData {
  code: string;
  name: string;
  ibukota: string;
  kabupatenKota: RegencyData[];
}

export interface RegencyData {
  code: string;
  name: string;
  type: "Kabupaten" | "Kota";
  ibukota: string;
  districts: DistrictData[];
}

export interface DistrictData {
  code: string;
  name: string;
}

export interface ReferralLetter {
  id: string;
  patientId: string;
  fromFacility: string;
  fromType: ReferralFacility["type"];
  toFacility: string;
  reason: string;
  diagnosis: string;
  referralDate: number;
  status: "active" | "received" | "completed" | "returned";
  notes: string;
  /** Epic IX M9.3 (2026-10-27): how the patient travels, set when the letter is received. */
  transport?: "ambulance" | "self" | "sea_air";
  dispatchId?: string;
  /** Tick the patient reaches Deer's Rock; the visit is created at/after this. */
  arrivalTick?: number;
  /** Set on arrival: the referral visit's encounter (letter → completed). */
  encounterId?: string;
  /** The PAT-REF-* placeholder the letter carried before the real Patient existed. */
  placeholderPatientId?: string;
}
