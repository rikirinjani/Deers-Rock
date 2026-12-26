/**
 * US wording for engine texts and identifiers that are Indonesian (roles, specialties, clinics, outcomes, disaster
 * names). Display only: the engine keeps its own values, because it matches on some of them.
 * Descriptions leave out places, since the US home hospital has no named town.
 */

/** Medical specialties, as they appear on consults and staff records. */
const SPECIALTIES: Readonly<Record<string, string>> = {
  "Penyakit Dalam": "Internal Medicine", "Bedah Umum": "General Surgery", "Bedah Saraf": "Neurosurgery",
  "Bedah Plastik": "Plastic Surgery", "Bedah Vaskular": "Vascular Surgery", "Obstetri Ginekologi": "Obstetrics and Gynecology",
  "Anak": "Pediatrics", "Jantung": "Cardiology", "Saraf": "Neurology", "Mata": "Ophthalmology", "THT": "ENT",
  "Kulit Kelamin": "Dermatology", "Jiwa": "Psychiatry", "Paru": "Pulmonology", "Rehabilitasi Medik": "Rehabilitation Medicine",
  "Anestesi": "Anesthesiology", "Radiologi": "Radiology", "Patologi Klinik": "Clinical Pathology",
  "Patologi Anatomi": "Anatomic Pathology", "Forensik": "Forensic Medicine", "Gigi Mulut": "Dentistry",
  "Ortodonsia": "Orthodontics", "Gizi Klinik": "Clinical Nutrition", "Endokrinologi": "Endocrinology",
  "Onkologi": "Oncology", "Orthopedi": "Orthopedics", "Urologi": "Urology", "Tomun": "Toxicology",
};

const TEXTS: Readonly<Record<string, string>> = {
  ...SPECIALTIES,
  // Discharge outcomes
  "Sembuh (discharged well)": "Discharged alive",
  "Meninggal (died)": "Died",
  "Transfer (moved to another facility)": "Transferred to another facility",
  // Staff health and appointments
  "sakit berat — on sick leave": "severe illness — on sick leave",
  "Kontrol pasca rawat inap": "Follow-up after hospital stay",
  // Disasters
  "Gempa Bumi": "Earthquake",
  "Large earthquake strikes Makassar — mass casualties with crush injuries and fractures": "Large earthquake — mass casualties with crush injuries and fractures",
  "Kebakaran Hutan": "Wildfire",
  "Forest fires near Makassar — smoke inhalation and burn victims": "Wildfires nearby — smoke inhalation and burn victims",
  "Karamnya Kapal": "Ferry Sinking",
  "Passenger ferry sinks off Makassar strait — drowning, hypothermia, trauma": "Passenger ferry sinks — drowning, hypothermia, trauma",
  "Wabah Penyakit": "Disease Outbreak",
  "Kecelakaan Industri": "Industrial Accident",
  "Factory explosion in Makassar industrial zone — burns, trauma, chemical exposure": "Factory explosion — burns, trauma, chemical exposure",
  "Coastal wave hits Makassar waterfront — massive trauma, drowning, displacement": "Coastal wave — massive trauma, drowning, displacement",
  "Kecelakaan Massal": "Mass Casualty Collision",
  // Standard timeline scenarios
  "Lebaran Burns Surge": "Holiday Burns Surge",
};

const lookup = (table: Readonly<Record<string, string>>, key: string): string => (Object.hasOwn(table, key) ? table[key]! : key);

/** Longest names first, so "Bedah Saraf" is not read as "Bedah" plus "Saraf". */
const CONSULT = new RegExp(`\\bconsult:(${Object.keys(SPECIALTIES).sort((a, b) => b.length - a.length).join("|")})(?![\\w-])`, "g");

export function usDisplayText(text: string): string {
  if (Object.hasOwn(TEXTS, text)) return TEXTS[text]!;
  return text
    .replace(CONSULT, (_all, name: string) => `consult:${lookup(SPECIALTIES, name)}`)
    .replace(/^Kontrol(?= |$)/, "Follow-up")
    .replace(/^Room \(kelas-(\d)\)/, "Room (class $1)");
}

/** Dashboard and report pages: built-in Indonesian words, and engine identifiers shown as they are. */
export const US_UI_LABELS: Readonly<Record<string, string>> = {
  "Poli Rawat Jalan": "Outpatient Clinics", "Poli": "Clinic",
  "POLI-U": "General", "POLI-PD": "Internal Medicine", "POLI-BEDAH": "Surgery", "POLI-OG": "Obstetrics and Gynecology",
  "POLI-AK": "Pediatrics", "POLI-SYARAF": "Neurology", "POLI-JANTUNG": "Cardiology", "POLI-PARU": "Pulmonology",
  "sehat": "healthy", "lelah": "tired", "ringan": "mild illness", "berat": "severe illness",
  "dokter_spesialis": "specialist physician", "dokter_umum": "general physician", "dokter_gigi": "dentist",
  "perawat": "nurse", "perawat_anestesi": "nurse anesthetist", "bidan": "midwife", "apoteker": "pharmacist",
  "asisten_apoteker": "pharmacy technician", "radiografer": "radiographer", "analis_lab": "lab analyst",
  "nutrisionis": "dietitian", "fisioterapis": "physical therapist", "okupasi_terapis": "occupational therapist",
  "psikolog": "psychologist", "pekerja_sosial": "social worker", "rekam_medis": "medical records", "koder": "coder",
  "kasir": "cashier", "staf_keuangan": "finance staff", "staf_inventaris": "inventory staff",
  "petugas_kebersihan": "cleaning staff", "petugas_keamanan": "security staff", "sopir_ambulans": "ambulance driver",
  "ahli_mikrobiologi": "microbiologist", "ahli_patologi": "pathologist", "teknisi_cssd": "sterile supply technician",
  "teknisi_biomedik": "biomedical technician", "perawat_ppi": "infection control nurse",
};
