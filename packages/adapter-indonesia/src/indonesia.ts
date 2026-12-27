/**
 * Indonesian locale: wraps the existing identity generator and referral
 * geography (Epic X M10.5a). Name and phone hooks are left out on purpose: the
 * patient generator's built-in Indonesian lists stay authoritative.
 */
import type {
  IIdentityLocale, IReferralNetwork, ICaseMix, ICalendar, IFormulary, IProtocolSet, IShiftSchedule, IStaffing, IEdDemand, IInpatientDemand, IStayOutcomes,
  CalendarDate, CalendarEvent, DrugEntry, ClinicalAction, RosterPattern, ShiftSlot, Shift, AgentRole, Gender, Identity, ReferralFacility,
} from "@deers-rock/core/contracts";
import { ICD10_DIAGNOSES, dengueAgeFactor, ageFromBirthDate } from "@deers-rock/core";
import { indonesiaShiftAt, indonesiaRosteredShift } from "./indonesia-shifts.js";
import { indonesiaEvents } from "./indonesia-calendar.js";
import { generateIdentity, resetNikCounter } from "./indonesia-identity.js";
import { REFERRAL_FACILITIES } from "./indonesia-identity-data.js";
import { facilityTier, isEligibleSender, distanceKm } from "./indonesia-geo.js";

export class IndonesiaIdentityLocale implements IIdentityLocale {
  config = { countryCode: "ID", displayName: "Indonesia" };
  identity(gender: Gender, rng?: () => number): Identity { return generateIdentity(gender, rng); }
  resetCounters(): void { resetNikCounter(); }
  ageOf(identity: Identity): number { return ageFromBirthDate(identity.birthDate); }
  surgeonNames = ["Dr. Wijaya", "Dr. Santoso", "Dr. Kusuma", "Dr. Hidayat", "Dr. Pratama"] as const;
  recordSystems = { host: "rs-deers-rock.go.id", nationalId: "http://www.dinkes.go.id/nik", claimReference: "cbg" };
  statutoryReports = ["SIRS"] as const;
}

/** Puskesmas that take patients back after discharge (rujuk balik). */
const PUSKESMAS_FACILITIES = [
  { id: "PUSK-MKK-01", name: "Puskesmas Makassar Pusat" },
  { id: "PUSK-MKK-02", name: "Puskesmas Mariso" },
  { id: "PUSK-MKK-03", name: "Puskesmas Biringkanaya" },
  { id: "PUSK-SUL-01", name: "Puskesmas Palopo" },
  { id: "PUSK-SUL-02", name: "Puskesmas Watampone" },
] as const;

const FOLLOW_UP_REASONS: Readonly<Record<string, string>> = {
  "I10": "Hipertensi — kontrol tekanan darah rutin",
  "E11": "Diabetes tipe 2 — kontrol gula darah",
  "J45": "Asma — evaluasi inhaler dan kontrol pernapasan",
  "I50": "Gagal jantung — monitor berat badan dan edema",
  "I63": "Stroke iskemik — rehabilitasi lanjutan",
  "N18": "Penyakit ginjal kronis — monitoring fungsi ginjal",
};

/**
 * Sulawesi provinces linked to Makassar by the Trans-Sulawesi road. Senders
 * elsewhere (Kalimantan, Nusa Tenggara, Maluku, Papua) need a sea or air
 * transfer, which is not modelled: no road ambulance is sent.
 */
const ROAD_PROVINCES = new Set(["71", "72", "73", "74", "75", "76"]);

export class IndonesiaReferralNetwork implements IReferralNetwork {
  config = { countryCode: "ID", displayName: "Indonesia (Sistem Rujukan Berjenjang)" };
  facilities: readonly ReferralFacility[] = REFERRAL_FACILITIES;
  homeRegionCode = 73;
  homeDistrictCode = 71;
  fallbackTarget = "RSC-001";
  reasons = [
    "Kasus memerlukan penanganan spesialis",
    "Diagnosis masih belum jelas, diperlukan pemeriksaan lanjutan",
    "Membutuhkan tindakan bedah",
    "Perawatan intensif diperlukan",
    "Keterbatasan fasilitas penunjang diagnostik",
    "Pasien dengan komplikasi",
    "Rujukan berdasarkan Sistem Rujukan Berjenjang",
    "Kasus kegawatdaruratan yang memerlukan penanganan lebih lanjut",
  ] as const;
  diagnoses = ["I10", "E11", "J15", "N39", "I50", "J44", "M54", "K35", "S72", "I21"] as const;
  tier(type: string): number { return facilityTier(type); }
  isEligibleSender(regionCode: string): boolean { return isEligibleSender(regionCode); }
  distanceKm(regionCode: string): number { return distanceKm(regionCode); }
  reachableByRoad(regionCode: string): boolean { return ROAD_PROVINCES.has(regionCode); }
  letterNote(from: ReferralFacility, toFacility: string): string {
    return `Dirujuk dari ${from.name} (${from.type}) ke ${toFacility}`;
  }
  followUpFacilities = PUSKESMAS_FACILITIES;
  followUpReason(icdCategory: string): string {
    return FOLLOW_UP_REASONS[icdCategory] ?? `Follow-up untuk ${icdCategory} — kontrol rutin di Puskesmas`;
  }
}

/** Indonesian case mix: the original pool; only dengue (A91) is age-weighted. */
export class IndonesiaCaseMix implements ICaseMix {
  config = { countryCode: "ID", displayName: "Indonesia" };
  diagnoses = ICD10_DIAGNOSES;
  ageWeight(code: string, age: number): number { return code === "A91" ? dengueAgeFactor(age) : 1; }
}

export class IndonesiaCalendar implements ICalendar {
  config = { countryCode: "ID", displayName: "Indonesia" };
  timeZoneLabel = "WITA";
  events(date: CalendarDate): CalendarEvent[] { return indonesiaEvents(date); }
}

/** Indonesian formulary: the whole catalogue, INN names as-is. */
export class IndonesiaFormulary implements IFormulary {
  config = { countryCode: "ID", displayName: "Indonesia" };
  isAvailable(_code: string): boolean { return true; }
  displayName(_code: string, innName: string): string { return innName; }
  extraDrugs: readonly DrugEntry[] = [];
  substitute(_code: string): string | undefined { return undefined; }
  extraInteractions = {};
  extraContraindications = [];
}

/** Indonesian protocol set: the shared protocols, no overrides. */
export class IndonesiaProtocolSet implements IProtocolSet {
  config = { countryCode: "ID", displayName: "Indonesia" };
  overrides(_code: string): readonly ClinicalAction[] | undefined { return undefined; }
}

/** Indonesian schedule: pagi/siang/malam (7/7/10 h). */
export class IndonesiaShiftSchedule implements IShiftSchedule {
  config = { countryCode: "ID", displayName: "Indonesia" };
  fatigueCriticalTicks = 720;
  fatigueWarnTicks = 420;
  officeMinutes = 420;
  officeOffDays: readonly number[] = [6];
  shiftAt(tick: number): ShiftSlot { return indonesiaShiftAt(tick); }
  rosteredShift(pattern: RosterPattern, team: number, rosterDay: number, dayOfWeek: number): Shift {
    return indonesiaRosteredShift(pattern, team, rosterDay, dayOfWeek);
  }
}

/**
 * Indonesian staffing: headcount = max(minimum, round(beds / ratio)) per role. These are the formulas the agent
 * generator used before the staffing seam (unsourced placeholders, frozen as the legacy reference).
 */
export const INDONESIA_STAFF_RULES: Readonly<Record<string, readonly [ratio: number, min: number]>> = {
  dokter_spesialis: [15, 8], dokter_umum: [25, 5], dokter_gigi: [150, 2], perawat: [3, 20], perawat_anestesi: [60, 2],
  bidan: [30, 4], apoteker: [40, 3], asisten_apoteker: [30, 3], radiografer: [50, 2], analis_lab: [35, 3],
  nutrisionis: [60, 2], fisioterapis: [80, 2], okupasi_terapis: [120, 1], psikolog: [200, 1], pekerja_sosial: [80, 2],
  rekam_medis: [40, 3], koder: [50, 2], kasir: [80, 2], staf_keuangan: [60, 2], staf_inventaris: [80, 2],
  petugas_kebersihan: [15, 4], petugas_keamanan: [30, 3], admin: [20, 4], sopir_ambulans: [100, 2],
};

export class IndonesiaStaffing implements IStaffing {
  config = { countryCode: "ID", displayName: "Indonesia" };
  headcount(role: AgentRole, totalBeds: number): number {
    const [ratio, min] = INDONESIA_STAFF_RULES[role] ?? [1000, 0];
    return Math.max(min, Math.round(totalBeds / ratio));
  }
}

/** Original stay model: 3-7 days uniform (one RNG draw), death probability straight from the risk tier. */
export class IndonesiaStayOutcomes implements IStayOutcomes {
  config = { countryCode: "ID", displayName: "Indonesia" };
  dischargeDelayMinutes(_icd: string, u: number): number { return 4320 + Math.floor(u * 5760); }
  deathProbability(_icd: string, tierProbability: number): number { return tierProbability; }
}

/** Original fixed ED cadence: one arrival every 3 ticks, regardless of hospital size. */
export class IndonesiaEdDemand implements IEdDemand {
  config = { countryCode: "ID", displayName: "Indonesia" };
  arrivalIntervalTicks(_totalBeds: number): number { return 3; }
}

/** Original fixed admission rate, regardless of hospital size (0.0033 x mean batch 4 = about 19 admissions a day). */
export class IndonesiaInpatientDemand implements IInpatientDemand {
  config = { countryCode: "ID", displayName: "Indonesia" };
  admissionBatchProbability(_totalBeds: number, _meanBatch: number): number { return 0.0033; }
}
