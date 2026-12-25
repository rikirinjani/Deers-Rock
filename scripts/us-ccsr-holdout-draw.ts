// Epic X: draws the 20 % CCSR category hold-out for the US stay outcomes (owner decision 2026-12-25) and writes
// src/locale/us-ccsr-holdout.ts. Offline tool, not part of the engine. The rule and the seed were fixed here before
// any simulated result was read by held-out status. The list is drawn ONCE: the script refuses to overwrite it.
//
//   npx tsx scripts/us-ccsr-holdout-draw.ts           draw and write (only when no list exists)
//   npx tsx scripts/us-ccsr-holdout-draw.ts --check   redraw in memory and compare with the stored list
//
// The list was drawn on the mapping BEFORE the 2026-12-25 corrections and is kept as drawn. MAPPING_AT_DRAW restores the
// six old links, so --check still repeats the original draw exactly; on the corrected mapping the rule gives another list.
//
// Rule: mapped = distinct CCSR categories in MAPPING_AT_DRAW; eligible = mapped categories whose 2023 mean length of stay
// AND death rate are both published (not suppressed), sorted by code; draw size = round(0.20 x number of MAPPED
// categories); Fisher-Yates shuffle of the eligible list with mulberry32(seed), first draw-size entries, sorted.
// Balance stop: if the drawn categories hold under 10 % or over 50 % of the eligible categories' 2023 discharges,
// nothing is written and the draw is reported instead of adjusted by hand.
import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { US_ICD_TO_CCSR } from "../src/locale/us-stay-outcomes.js";
import { US_HCUP_CCSR_2023 } from "../src/locale/us-hcup-ccsr.js";

/** US_ICD_TO_CCSR as it was at the draw (six links corrected afterwards, docs/us-ccsr-mapping-review.md). */
export const MAPPING_AT_DRAW: Readonly<Record<string, string>> = {
  ...US_ICD_TO_CCSR, D64: "BLD001", T63: "INJ021", I77: "CIR026", I12: "CIR008", G58: "NVS015", I11: "CIR008",
};
export const MAPPING_NOTE = "drawn on the mapping before the 2026-12-25 corrections";

export const HOLDOUT_SEED = 20261225;
export const HOLDOUT_FRACTION = 0.2;
export const HOLDOUT_DATE = "2026-12-25";
export const BALANCE_MIN = 0.1;
export const BALANCE_MAX = 0.5;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const discharges = (codes: string[]): number => codes.reduce((a, c) => a + (US_HCUP_CCSR_2023[c]!.discharges ?? 0), 0);

export function drawHoldout(seed = HOLDOUT_SEED) {
  const mapped = [...new Set(Object.values(MAPPING_AT_DRAW))].sort();
  const eligible = mapped.filter(c => { const s = US_HCUP_CCSR_2023[c]!; return s.los !== null && s.deathPct !== null; });
  const size = Math.round(HOLDOUT_FRACTION * mapped.length);
  const pool = [...eligible];
  const rand = mulberry32(seed);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j]!, pool[i]!]; }
  const codes = pool.slice(0, size).sort();
  const held = discharges(codes);
  const all = Object.keys(US_HCUP_CCSR_2023);
  return {
    codes, mapped: mapped.length, eligible: eligible.length, heldDischarges: held,
    shareOfEligible: held / discharges(eligible), shareOfMapped: held / discharges(mapped), shareOfAll: held / discharges(all),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = fileURLToPath(new URL("../src/locale/us-ccsr-holdout.ts", import.meta.url));
  const d = drawHoldout();
  const pct = (x: number): string => `${(100 * x).toFixed(1)} %`;
  console.log(`${d.codes.length} of ${d.eligible} eligible (${d.mapped} mapped) categories; share of 2023 discharges: ${pct(d.shareOfEligible)} of eligible, ${pct(d.shareOfMapped)} of mapped, ${pct(d.shareOfAll)} of all`);
  for (const c of d.codes) { const s = US_HCUP_CCSR_2023[c]!; console.log(`${c}\t${s.name}\t${s.discharges}\t${s.los}\t${s.deathPct}`); }
  if (process.argv.includes("--check")) {
    const { US_CCSR_HOLDOUT } = await import("../src/locale/us-ccsr-holdout.js");
    if (JSON.stringify(US_CCSR_HOLDOUT.codes) !== JSON.stringify(d.codes)) { console.error("stored list differs from the draw"); process.exit(1); }
    console.log(`stored list equals the draw (${MAPPING_NOTE})`);
  } else if (d.shareOfEligible < BALANCE_MIN || d.shareOfEligible > BALANCE_MAX) {
    console.error("STOP: draw is outside the balance limits; nothing written"); process.exit(1);
  } else if (existsSync(out)) {
    console.error("STOP: a list already exists; it is drawn once (use --check)"); process.exit(1);
  } else {
    const L = [
      "/**",
      " * Held-out CCSR categories for the US stay outcomes (Epic X, owner decision 2026-12-25).",
      " * GENERATED ONCE by scripts/us-ccsr-holdout-draw.ts; do not edit by hand and do not redraw.",
      " * Used only by the hold-out evaluation mode (USStayOutcomes option, OFF by default) and by comparison reports.",
      " */",
      "export const US_CCSR_HOLDOUT = {",
      `  date: "${HOLDOUT_DATE}",`,
      `  seed: ${HOLDOUT_SEED},`,
      `  rule: "round(${HOLDOUT_FRACTION} x mapped CCSR categories), first of a mulberry32 Fisher-Yates shuffle of the sorted mapped categories whose 2023 mean length of stay and death rate are both published",`,
      `  mapping: "${MAPPING_NOTE}",`,
      `  mapped: ${d.mapped},`,
      `  eligible: ${d.eligible},`,
      "  codes: [",
      ...d.codes.map(c => `    "${c}", // ${US_HCUP_CCSR_2023[c]!.name}`),
      "  ] as readonly string[],",
      "} as const;",
      "",
    ];
    writeFileSync(out, L.join("\n"));
    console.log("written");
  }
}
