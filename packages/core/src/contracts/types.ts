/**
 * Shared types the country-pack contracts are written in (Epic X M10.6). Types
 * only. The engine files that used to declare them re-export them from here.
 */

// ---- from src/identity/types.ts ----

export type Gender = "male" | "female";

export interface NIK {
  value: string;
  provinceCode: string;
  regencyCode: string;
  districtCode: string;
  birthDate: string;
  gender: Gender;
  serial: string;
}

export interface Address {
  street: string;
  rtRw: string;
  kelurahan: string;
  kecamatan: string;
  kabupatenKota: string;
  provinsi: string;
  provinceCode: string;
  regencyCode: string;
  districtCode: string;
  postalCode: string;
  isDomisili: boolean;
}

export interface Identity {
  nik: NIK;
  birthPlace: string;
  birthDate: string;
  gender: Gender;
  religion: Religion;
  maritalStatus: MaritalStatus;
  occupation: string;
  nationality: string;
  addressKtp: Address;
  addressDomisili: Address;
  /** Epic X M10.5a: set by non-Indonesian locales (absent = Indonesian). */
  locale?: "ID" | "US";
  /** US medical record number (also stored in nik.value, the national-ID slot). */
  mrn?: string;
}

export type Religion = "Islam" | "Kristen Protestan" | "Katolik" | "Hindu" | "Buddha" | "Khonghucu"
  // Epic X M10.5a (US locale)
  | "Christian" | "Jewish" | "Muslim" | "Unaffiliated" | "Other";

export type MaritalStatus = "Belum Kawin" | "Kawin" | "Cerai Hidup" | "Cerai Mati"
  // Epic X M10.5a (US locale)
  | "Single" | "Married" | "Divorced" | "Widowed";

export interface ReferralFacility {
  id: string;
  name: string;
  type: "Puskesmas" | "Klinik" | "RS Tipe D" | "RS Tipe C"
    // Epic X M10.5a (US transfer network)
    | "Rural Health Clinic" | "Urgent Care" | "Critical Access Hospital" | "Community Hospital"
    | "Regional Medical Center" | "Tertiary Referral Center" | "Level I Trauma Center";
  provinceCode: string;
  regencyCode: string;
  capacity: number;
  doctors: number;
  nurses: number;
  beds: number;
}

// ---- from src/patient/schema.ts ----

export type PayerType = "BPJS Kesehatan" | "BPJS Ketenagakerjaan" | "Jasa Raharja" | "Private Insurance" | "Self-pay"
  // Epic X M10.3 (US adapter)
  | "Medicare" | "Medicaid" | "TRICARE" | "VA";

export type RoomClass = "vvip" | "vip" | "kelas-1" | "kelas-2" | "kelas-3" | "icu" | "hcu" | "nicu" | "picu";

// ADR-015 D1/D7: "dialysis" and "radiotherapy" added (additive union growth —
// previously fully-simulated departments that billed zero; no consumer switches
// exhaustively on this union, grouping is by string).
/** The categories the engine really bills (`ChargeCategory` in src/patient/schema.ts); the contracts' `ChargeCategory` accepts any string. */
export type EngineChargeCategory = "lab" | "radiology" | "pharmacy" | "surgery" | "room" | "consult" | "emergency" | "respiratory" | "supply" | "administration" | "dialysis" | "radiotherapy" | "ambulance";

// ---- from src/patient/icd-pool.ts ----

export interface ICDMapping {
  code: string;
  name: string;
  minAge: number;
  maxAge: number;
  genders: Gender[];
  weight: number;
  /** Priority for primary diagnosis selection. Lower = higher priority. Derived from weight (inverse). */
  priority?: number;
}

// ---- from src/engine/calendar.ts ----

export interface CalendarDate {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
  dayOfWeek: number; // 0=Sun, 1=Mon, ...
  dayName: string;
  monthName: string;
  totalDays: number;
}

export interface InfluxModifier {
  icdCode: string;
  weightBoost: number;
  label: string;
}

export interface CalendarEvent {
  name: string;
  type: "holiday" | "seasonal" | "regular";
  influxMultiplier: number;
  influxModifiers: InfluxModifier[];
  emergencyComplaints: string[];
  description: string;
}

// ---- from src/engine/drug-catalog.ts ----

export type DrugCategory =
  | "antihypertensive" | "antidiabetic" | "antibiotic" | "antiviral"
  | "antifungal" | "anticoagulant" | "antiplatelet" | "statin"
  | "analgesic" | "antipyretic" | "nsaid" | "opioid"
  | "anticonvulsant" | "anxiolytic" | "antipsychotic" | "antidepressant"
  | "bronchodilator" | "corticosteroid" | "diuretic"
  | "antiemetic" | "ppi" | "h2blocker"
  | "antimalarial" | "antituberculous" | "antivenom" | "vaccine"
  | "electrolyte" | "fluid" | "blood_product"
  | "endocrine" | "antiarrhythmic" | "immunosuppressant" | "chemotherapy" | "anaesthetic" | "mucolytic" | "antispasmodic" | "other";

export type Route = "PO" | "IV" | "IM" | "SC" | "INH" | "PR" | "SL" | "TOP";

export interface DrugEntry {
  /** 3-letter generic code used throughout the engine */
  code: string;
  /** Indonesian INN name (e.g. "Losartan 50mg") */
  innName: string;
  category: DrugCategory;
  dose: string;
  route: Route;
  /** Central supply key (e.g. "MED-LOS") */
  supplyCode: string;
  /** Acquisition cost per unit in IDR (e-catalogue flat prices) */
  costIdr: number;
  /** Allergen groups for allergy checking */
  allergens: string[];
  /** Dose range in mg (or equivalent unit); null = use default per category */
  minMg?: number;
  maxMg?: number;
  maxDailyMg?: number;
  /** Clinical notes for contraindication engine */
  classTag?: string;
  /** US acquisition cost per unit in USD (US-only extension drugs; costIdr is 0 for them). */
  costUsd?: number;
}

// ---- from src/engine/clinical-knowledge.ts ----

export interface ClinicalAction {
  type: "lab" | "imaging" | "medication" | "consult" | "respiratory" | "diet" | "surgery" | "discharge";
  label: string;
  priority: number;
  detail?: string;
  /** Medication only: order this instead when the patient is allergic to the drug (US order sets). */
  ifAllergic?: { label: string; detail?: string };
}

// ---- from src/agent/types.ts ----

export type AgentRole =
  | "dokter_spesialis" | "dokter_umum" | "dokter_gigi"
  | "perawat" | "perawat_anestesi" | "bidan"
  | "apoteker" | "asisten_apoteker"
  | "radiografer" | "analis_lab" | "nutrisionis"
  | "fisioterapis" | "okupasi_terapis" | "psikolog"
  | "pekerja_sosial" | "rekam_medis" | "koder"
  | "kasir" | "staf_keuangan" | "staf_inventaris"
  | "petugas_kebersihan" | "petugas_keamanan" | "admin"
  | "sopir_ambulans"
  | "ahli_mikrobiologi" | "ahli_patologi" | "teknisi_cssd" | "teknisi_biomedik" | "perawat_ppi";

export type Shift = "pagi" | "siang" | "malam" | "libur";

// ---- from src/agent/roster.ts ----

export type RosterPattern = "rotating4" | "rotating3" | "oncall" | "day";

export interface ShiftSlot {
  /** Roster day index (day 0 = Monday 15 June 2026, starting 07:00). */
  rosterDay: number;
  /** 0 = Monday … 6 = Sunday. */
  dayOfWeek: number;
  shift: Exclude<Shift, "libur">;
  shiftIndex: number;
  /** Minutes elapsed since the running shift began. */
  minuteInShift: number;
}
