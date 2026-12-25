# US pack: ICD-to-CCSR mapping compared with the official HCUP file (2026-12-25)

**What this is:** a comparison by Claude of our 141-row mapping (`US_ICD_TO_CCSR`) with the official HCUP file, for the owner to sign. **It is not a certified coding review.**

**Status:** the owner signed off six corrections on 2026-12-25 and they are applied: D64, T63, I77, I12, G58 and I11. All other rows are unchanged. The tables below and the CSV describe the mapping **before** the corrections; "Now" means the old link.

## Summary

| Result | Rows | Meaning |
|---|---|---|
| Agree | 86 | every full code under the 3-character code is in our category |
| Split | 43 | several categories, ours is one of them |
| Wrong | 12 | our category is not among them |

- **Of the 12 wrong rows, 5 need a change** (D64, T63, G58, I12, I77). In the other 7 the engine's disease *name* belongs to a different ICD code, and our category fits the name (A49, C70, F00, F06, G61, R23, J91).
- **Of the 43 split rows, 2 have a proposed change** (I11, C91) and 1 stays open (K26). The others keep our category.
- **Priority rows:** A40, I10, J06, M17, I50 and I21 agree. F32 and N39 are split, but the code matching the name is in our category. A49 is wrong by code and right by name.
- **Only D64 has a noticeable effect today.** The other proposed rows had 0 to 5 stays each in the 3,854 stays of seeds 70-79.

## Rows for sign-off, by effect

Stays are those of seeds 70-79 (`docs/us-tier-mix-seeds70-79.json`, by principal diagnosis). "Suppressed" death rates are used as 0 by the seam.

| Row | Engine name | Now | Proposal | Mean stay (d) | Death rate (%) | Stays | Reason | Certainty | Owner |
|---|---|---|---|---|---|---|---|---|---|
| D64 | Anemia unspecified | BLD001 | BLD003 | 3.6 to 4.8 | 0.51 to 1.64 | 40 | D64.9 is in BLD003; no D64 code is in BLD001 | high | signed off 2026-12-25 |
| T63 | Snake bite envenomation | INJ021 | INJ023 | 6.1 to 3.9 | 3.03 to 2.85 | 5 | snake venom is a toxic effect, INJ023 | high | signed off 2026-12-25 |
| I77 | Other disorders of arteries | CIR026 | CIR032 | 6.1 to 5.9 | 1.83 to 2.19 | 2 | I77.9 is in CIR032 | high | signed off 2026-12-25 |
| I12 | Hypertensive renal disease | CIR008 | GEN003 | 3.5 to 6.4 | 0.25 to 2.60 | 0 | both I12 codes are chronic kidney disease | high | signed off 2026-12-25 |
| G58 | Mononeuritis multiplex | NVS015 | NVS017 | 9.2 to 3.0 | 1.04 to suppressed | 0 | G58.7 is in NVS017 | high | signed off 2026-12-25 |
| I11 | Hypertensive heart disease | CIR008 | CIR019 | 3.5 to 5.8 | 0.25 to 2.67 | 0 | I11.0 (with heart failure) is CIR019, I11.9 is CIR008; an inpatient stay is more likely the first (my judgement, no published split) | medium | signed off 2026-12-25 |
| C91 | Lymphoid leukemia | NEO059 | blend of NEO059, 061, 063, 064 | 17.0 to 13.31 | 3.40 to 5.58 | 0 | the name does not say acute or chronic; weighted by discharges, death rate without the suppressed NEO063 | low | |
| K26 | Duodenal ulcer | DIG005 | keep, open | 5.8 (DIG021: 4.6) | 1.66 (DIG021: 2.87) | 9 | the 4 bleeding codes are DIG021; many admissions probably are bleeding ulcers, but no published split | low | |

A blend needs a code change: the mapping holds one category per row today.

## Rows where the engine's name and its ICD code disagree

Proposal: keep our category, because it fits the disease the engine describes. The codes themselves could be corrected in a separate change; they are also used for DRG and protocols.

| Row | Engine name | What the code means in ICD-10-CM | Code that fits the name | If the code decided instead | Stays |
|---|---|---|---|---|---|
| A49 | Bacterial sepsis unspecified | bacterial infection, unspecified site | A41.9 | INF003: stay 7.5 to 8.0 d, deaths 8.66 to 6.23 % | 96 |
| C70 | Malignant neoplasm of thyroid | cancer of the meninges | C73 | NEO048: stay 3.4 to 7.3 d, deaths 1.34 to 2.06 % | 28 |
| J91 | Pleural effusion in conditions classified elsewhere | same, but not allowed as principal diagnosis | J90 | no category | 10 |
| G61 | Bell's palsy | inflammatory polyneuropathy | G51.0 | NVS015: stay 3.0 to 9.2 d, deaths suppressed to 1.04 % | 6 |
| R23 | Pulmonary nodule | other skin changes | R91.1 | SYM014: stay 4.5 to 2.3 d, deaths 0.74 % to suppressed | 3 |
| F00 | Alzheimer's disease | not in ICD-10-CM | G30.9 | no category | 1 |
| F06 | Delirium | other mental disorders | F05 | several MBD categories | 1 |

## Split rows kept, worth knowing

- **S72 (66 stays):** the literal name, "fracture of femur", would be INJ005 (5.9 d, 0.65 %). Kept as INJ006 (5.8 d, 1.54 %) because the US pack uses S72 as hip fracture (age weighting, DRG 521/522).
- **E11 (62 stays):** the literal name points to E11.9, END002. Kept as END003: END002 has 845 discharges with stay and death rate suppressed, END003 has 712,050.
- **A39 (2 stays):** A39.9 is INF003 as mapped, but meningococcal sepsis (A39.2 to A39.4) is septicemia.
- **T14 (4 stays):** an open wound of an unspecified region has no ICD-10-CM code; T14.8 and T14.90 are INJ027.

## Method

- **Source:** AHRQ HCUP, CCSR for ICD-10-CM Diagnoses, **v2024.1** (released 2024-03-06, valid through September 2024, so it covers all 2023 discharges). `https://hcup-us.ahrq.gov/toolssoftware/ccsr/DXCCSR_v2024-1.zip`, SHA-256 `4eb273236da332e97ed4b52fbc7b4dc2f1a13ca862b111734393e0cc3fdbf793`, downloaded 2026-12-25. No sign-in, form or acceptance of terms was asked. User guide and change log are in the zip.
- **Cross-check:** v2023.1 (`https://hcup-us.ahrq.gov/toolssoftware/ccsr/DXCCSR_v2023-1.zip`, SHA-256 `83fef8c9bafd68e34db532517de178d0ee4ad7adbd5aa002f2227a8216b7429d`). No code under our 141 rows changed category between the two; v2024.1 only adds 33 codes. One of them (E20.811) moves E20 from agree to split.
- **Field used:** the default category for the principal diagnosis of inpatient data. `XXX000` means not acceptable as principal diagnosis.
- **Name code:** for the split and wrong rows I chose the full code closest to the engine's disease name. That choice is my reading.
- **Values:** only the published 2023 values in `docs/us-hcup-ccsr-2022-2023.csv`.
- **All 141 rows:** `docs/us-ccsr-mapping-review.csv`, with code counts per category. The raw HCUP files are not in the repo.

## Limits

- **Code counts are not patient volume.** Injury codes multiply by side, fracture type and encounter: S72 has 2,466 codes, most of them for later encounters that are rarely admitted. A rare variant counts as much as a common one.
- **HCUP publishes volume per category, not per code.** A category's discharges include codes outside our 3-character row, so discharge-weighted blends are rough. For S72 and K26 they would mislead (INJ005 covers the whole lower limb, DIG021 all digestive bleeding), so I give none.
- **HCUPnet's CCSR version is not stated in our export.** The two versions checked give the same categories for our rows.
- "Agree" compares codes only. I read the names of the agreeing rows but did not check them one by one against full codes.

## Effect on the category hold-out

- **The list was not redrawn.** It was drawn on the mapping before the 2026-12-25 corrections.
- With the six applied corrections, the mapped set goes from 111 to 110 categories and the eligible set from 84 to 83: BLD001, CIR008, INJ021 and NVS015 leave; BLD003, CIR032 and INJ023 join. With the C91 blend too, it is 113 mapped and 85 eligible.
- **One held-out category, NVS015, is no longer used:** only G58 mapped to it. The other 21 stay mapped and eligible.
- The same rule and seed on the changed set would give a different list, because the draw depends on the sorted eligible list. Keeping the drawn list and noting NVS015 as empty avoids a second draw.

## Sign-off

| Decision | Owner | Date |
|---|---|---|
| Accept the 5 high-certainty changes (D64, T63, I77, I12, G58) | signed off, applied | 2026-12-25 |
| I11 to heart failure (CIR019) | signed off, applied | 2026-12-25 |
| C91: blend, or keep NEO059 | open; unchanged | |
| K26: keep DIG005, or use DIG021 | open; unchanged | |
| Keep our category for the 7 name-and-code conflicts | not part of this sign-off; unchanged | |
