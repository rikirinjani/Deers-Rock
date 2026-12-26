/**
 * ICD-9-CM procedures by diagnosis, for the medical charts of every country (split from ina-cbg.ts,
 * Epic X M10.6). The Indonesian tariffs are in packages/adapter-indonesia.
 */

/**
 * ICD-9-CM procedure codes commonly performed for each diagnosis.
 * Expanded from 21 to ~40 entries to cover all surgical ICD codes.
 */
export const ICD9_PROCEDURES: { code: string; name: string; icdCodes: string[] }[] = [
  { code: "47.01", name: "Laparoscopic appendectomy", icdCodes: ["K35"] },
  { code: "51.23", name: "Laparoscopic cholecystectomy", icdCodes: ["K80"] },
  { code: "85.43", name: "Mastectomy", icdCodes: ["C50"] },
  { code: "60.29", name: "TURP (Transurethral prostatectomy)", icdCodes: ["N40"] },
  { code: "68.29", name: "Myomectomy", icdCodes: ["D25"] },
  { code: "81.54", name: "Total knee arthroplasty", icdCodes: ["M17"] },
  { code: "79.35", name: "Open reduction femur fx w internal fixation", icdCodes: ["S72"] },
  { code: "01.24", name: "Craniotomy", icdCodes: ["S06"] },
  { code: "86.22", name: "Debridement of wound", icdCodes: ["T20", "T14", "E11"] },
  { code: "86.28", name: "Skin graft", icdCodes: ["T20"] },
  { code: "99.10", name: "Thrombolytic therapy", icdCodes: ["I63", "I21"] },
  { code: "36.07", name: "Drug-eluting coronary stent insertion", icdCodes: ["I21"] },
  { code: "39.95", name: "Hemodialysis", icdCodes: ["N18", "N17"] },
  { code: "73.59", name: "Vaginal delivery", icdCodes: ["O80"] },
  { code: "74.1", name: "Cesarean section", icdCodes: ["O80", "O14", "O15"] },
  { code: "84.17", name: "Below knee amputation", icdCodes: ["E11", "T63"] },
  { code: "96.04", name: "Mechanical ventilation >96h", icdCodes: ["J44", "J15", "J18", "R57"] },
  { code: "20.01", name: "Myringotomy with tube insertion", icdCodes: ["H66"] },
  { code: "88.56", name: "Coronary angiography", icdCodes: ["I21", "I05", "I25"] },
  { code: "45.23", name: "Colonoscopy", icdCodes: ["C18", "K80"] },
  { code: "39.25", name: "AV fistula creation for dialysis", icdCodes: ["N18"] },
  { code: "86.59", name: "Wound closure", icdCodes: ["T14"] },
  { code: "84.10", name: "Partial amputation lower limb", icdCodes: ["E11", "T63"] },
  { code: "54.91", name: "Laparoscopic abdominoperineal resection", icdCodes: ["C18"] },
  { code: "17.11", name: "Closed [percutaneous] [needle] biopsy of breast", icdCodes: ["C50"] },
  { code: "34.04", name: "Thoracentesis", icdCodes: ["J90"] },
  { code: "87.44", name: "Computerized tomography of head", icdCodes: ["S06", "G40", "I63"] },
  { code: "88.38", name: " coronary angiography", icdCodes: ["I21", "I25"] },
  { code: "51.10", name: "Endoscopic retrograde cholangiopancreatography", icdCodes: ["K80", "K85"] },
  { code: "38.93", name: "Venous catheterization", icdCodes: ["A09", "A27", "A91", "R57", "E86"] },
  { code: "99.25", name: "Injection or infusion of cancer chemotherapeutic substance", icdCodes: ["C34", "C16", "C22", "C18", "C53", "C61", "C67", "C85", "C91"] },
  { code: "99.29", name: "Injection or infusion of other therapeutic or prophylactic substance", icdCodes: ["A01", "A15", "B50", "A91", "A27", "A82"] },
  { code: "96.71", name: "Continuous invasive mechanical ventilation <96 hours", icdCodes: ["J15", "J18", "J44", "R57"] },
  { code: "86.22", name: "Incision and drainage of skin and subcutaneous tissue", icdCodes: ["L03", "T14", "H66"] },
  { code: "59.81", name: "Insertion of indwelling urinary catheter", icdCodes: ["N39", "N10", "N20", "N40", "N17"] },
  { code: "96.07", name: "Insertion of endotracheal tube", icdCodes: ["J45", "J15", "J18", "R57", "A91"] },
  { code: "39.95", name: "Hemodialysis", icdCodes: ["N18", "N17", "E10", "E11"] },
  { code: "87.41", name: "Magnetic resonance imaging of brain", icdCodes: ["G40", "G43", "S06"] },
];

/**
 * Get procedure codes that could apply to a given diagnosis.
 */
export function getProceduresForDiagnosis(icdCode: string): { code: string; name: string }[] {
  return ICD9_PROCEDURES
    .filter(p => p.icdCodes.includes(icdCode))
    .map(p => ({ code: p.code, name: p.name }));
}
