/**
 * Held-out CCSR categories for the US stay outcomes (Epic X, owner decision 2026-12-25).
 * GENERATED ONCE by scripts/us-ccsr-holdout-draw.ts; do not edit by hand and do not redraw.
 * Used only by the hold-out evaluation mode (USStayOutcomes option, OFF by default) and by comparison reports.
 */
export const US_CCSR_HOLDOUT = {
  date: "2026-12-25",
  seed: 20261225,
  rule: "round(0.2 x mapped CCSR categories), first of a mulberry32 Fisher-Yates shuffle of the sorted mapped categories whose 2023 mean length of stay and death rate are both published",
  mapping: "drawn on the mapping before the 2026-12-25 corrections",
  mapped: 111,
  eligible: 84,
  codes: [
    "CIR011", // Coronary atherosclerosis/oth heart disease
    "CIR013", // Acute pulmonary embolism
    "CIR019", // Heart failure
    "DIG001", // Intestinal infection
    "DIG007", // Gastritis and duodenitis
    "DIG012", // Intestinal obstruction and ileus
    "DIG017", // Biliary tract disease
    "END009", // Obesity
    "END011", // Fluid and electrolyte disorders
    "GEN002", // Acute and unspecified renal failure
    "GEN012", // Hyperplasia of prostate
    "INF001", // Tuberculosis
    "INF002", // Septicemia
    "INF003", // Bacterial infections
    "INF006", // HIV infection
    "INF012", // Coronavirus disease  2019 (COVID-19)
    "INJ008", // TBI; concussion, init encounter
    "INJ019", // Burn and corrosion, init encounter
    "INJ022", // Poisoning by drugs, init encounter
    "NEO058", // Non-Hodgkin lymphoma
    "NVS015", // Polyneuropathies
    "RSP011", // Pleurisy/pleural effusion/pulmonary collapse
  ] as readonly string[],
} as const;
