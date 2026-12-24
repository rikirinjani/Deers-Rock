# Epic XII 12.4: Kelas 2 vs Kelas 2 + Kelas 3 layout comparison (as in the example) - RULE-AWARE ROUTING (BPJS tier mix K3/K2/K1 = 85/10/0, Kelas 1 reserved for the K1 tier)

> **SCENARIO AND SENSITIVITY OUTPUT, NOT A FORECAST.** The model is not validated against any real hospital. Read the assumptions below before any number.

## Reading of the example
- **A:** 10 Kelas 2 rooms x 2 beds = 20 Kelas 2 beds.
- **B:** 5 Kelas 2 rooms x 2 + 10 Kelas 3 rooms x 4 = 10 Kelas 2 beds + 40 Kelas 3 beds. **B has 2.5 times A's Kelas 2/3 beds**, so this comparison mixes the class mix with extra capacity; the bed-matched variant (results for C) isolates the mix.
- Each layout is a standalone general ward; the rest of the hospital is not simulated.
- 28 simulated days per run, the first 7 dropped as warm-up; 20 seeds (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20); arrival rates 1, 2, 3, 4, 4.5, 5, 5.5, 6, 8, 10, 14 per day. With about 5-day stays, beds demanded is about 5 x the rate (A has 20 beds, B has 50).
- Same demand in both layouts, paired by seed and rate (checked: arrival digests are identical). Deltas are B minus A.
- Routing: RULE-AWARE. BPJS Kesehatan members are split by entitlement tier, K3 (PBI included) / K2 / K1 = 85/10/0 as relative weights (**UNSOURCED placeholder mix**; tier = zero-rng hash of the patient id). Each tier uses its own class first and is moved ONE class up when its class is full (K3 to K2, K2 to K1, K1 stays in K1, no VIP), the hospital absorbs the cost. Voluntary upgrade is out of scope. Other payers follow DEFAULT_ROUTING. The rules come from secondary sources (news), not primary text. No layout has Kelas 1 beds, so the K1 tier (a share of BPJS Kesehatan demand) is placed nowhere and is diverted in every layout: it removes demand equally from A, B and C. In layout A (no Kelas 3) the K3 tier is placed in K2 as a forced upgrade.

## Assumptions and unsourced inputs (read first)
- costPerBedDayIdr / costRatioOfListRate (default 0.6 of the list room price): no hospital cost data
- nonRoomCostPerAdmissionIdr (default 0) and nonRoomRevenuePerNonPackageAdmissionIdr (default 0): no source; they decide whether a BPJS package admission pays
- fixedCostPerAvailableBedDayIdr (default 0 in the model; the break-even section sweeps 0 to 200k IDR): no hospital cost data
- spillRule default hospital-absorbs: Indonesian rules on temporary placement in a higher class are not verified
- bpjsClaimPaidShare default 1: denial and delay rates are not applied
- refitCostIdr and closure windows: no renovation cost source
- BPJS Kesehatan entitlement tier mix (Kelas 3 incl. PBI / Kelas 2 / Kelas 1) in the rule-aware routing: placeholder shares, no source
- routing table (scenario-routing.ts DEFAULT_ROUTING): BPJS entitlement by member tier, KRIS reform, upgrade rules unverified
- arrivalsPerDay default 19 and waitLimitMinutes default 1440: calibration comment only, not hospital data
- beds per room by class (rooms to beds): no source
- room list price (350000 IDR x class multiplier) and INA-CBG tariffs: engine tables, not checked against current Kemenkes tariffs
- stay length 3-7 days regardless of class: not calibrated
- Ancillary revenue and cost do NOT cancel between layouts (they admit different patients). A package payer earns the whole INA-CBG tariff against only a bed-day cost unless a non-room cost per admission is set; that tilts margin toward the layout admitting more package patients. The sensitivity section varies it.
- **Rule-aware routing page.** Compare with the spill-allowed and strict pages; the tier mix is a placeholder, see the three mixes run.
- Money settings that change margin most: cost per bed-day by class (ratio of the list price or flat) and the spilled-up BPJS rule. Non-room cost and revenue per admission are second order here.
- Default money settings for the main table: cost = 0.6 x list room price per occupied bed-day, no non-room cost or revenue, spilled-up BPJS absorbed by the hospital, all BPJS claims paid.

## Results at default money settings (median, min to max across seeds)

| rate/day | layout | occupancy | admitted | diverted | BPJS diverted | spilled up | revenue (M IDR) | margin (M IDR) |
|---|---|---|---|---|---|---|---|---|
| 1 | A | 26.0 (15.1 to 35.6)% | 23 (12 to 30) | 0 (0 to 0) | 0 (0 to 0) | 16 (9 to 25) | 115.9 (59.7 to 188.8) | 84.9 (39.7 to 142.7) |
| 1 | B | 10.4 (6.0 to 14.2)% | 23 (12 to 30) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 115.8 (58.5 to 187.8) | 93.5 (44.6 to 153.1) |
| 2 | A | 47.0 (33.2 to 73.6)% | 42 (28 to 66) | 0 (0 to 0) | 0 (0 to 0) | 32 (21 to 53) | 213.0 (161.4 to 361.0) | 151.1 (106.3 to 263.5) |
| 2 | B | 18.8 (13.3 to 29.5)% | 42 (28 to 66) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 211.1 (160.8 to 361.0) | 165.7 (119.5 to 289.7) |
| 3 | A | 73.1 (54.3 to 87.1)% | 62 (46 to 76) | 0 (0 to 6) | 0 (0 to 5) | 47 (35 to 58) | 344.4 (278.3 to 469.8) | 256.0 (180.4 to 358.4) |
| 3 | B | 29.3 (21.7 to 38.0)% | 62 (46 to 83) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 351.1 (276.4 to 471.5) | 285.1 (201.9 to 385.5) |
| 4 | A | 90.1 (71.1 to 97.9)% | 75 (64 to 85) | 7 (0 to 28) | 5 (0 to 25) | 58 (51 to 71) | 433.1 (366.8 to 523.4) | 318.2 (247.6 to 400.1) |
| 4 | B | 38.3 (28.5 to 51.1)% | 82 (64 to 109) | 0 (0 to 1) | 0 (0 to 0) | 0 (0 to 0) | 452.7 (381.9 to 575.1) | 361.9 (282.2 to 469.1) |
| 4.5 | A | 94.7 (76.9 to 99.8)% | 81 (71 to 85) | 12 (0 to 38) | 11 (0 to 33) | 61 (55 to 69) | 454.1 (395.2 to 581.0) | 332.9 (277.9 to 450.8) |
| 4.5 | B | 43.3 (31.2 to 57.2)% | 92 (70 to 120) | 0 (0 to 2) | 0 (0 to 1) | 0 (0 to 0) | 501.4 (453.5 to 633.2) | 394.6 (367.3 to 516.7) |
| 5 | A | 98.4 (87.1 to 100.0)% | 83 (77 to 87) | 20 (0 to 48) | 17 (0 to 40) | 63 (57 to 71) | 484.9 (420.3 to 583.9) | 354.4 (288.0 to 452.1) |
| 5 | B | 48.6 (35.5 to 63.0)% | 103 (76 to 131) | 0 (0 to 3) | 0 (0 to 1) | 0 (0 to 0) | 577.7 (487.6 to 718.2) | 459.0 (377.4 to 590.6) |
| 5.5 | A | 99.0 (96.5 to 100.0)% | 84 (77 to 87) | 30 (1 to 61) | 24 (1 to 50) | 63 (52 to 74) | 483.1 (435.8 to 592.4) | 353.5 (303.5 to 460.5) |
| 5.5 | B | 52.6 (40.4 to 67.6)% | 114 (85 to 141) | 0 (0 to 4) | 0 (0 to 2) | 0 (0 to 0) | 640.9 (574.8 to 764.9) | 511.6 (445.8 to 626.7) |
| 6 | A | 99.7 (97.1 to 100.0)% | 85 (76 to 88) | 37 (14 to 76) | 30 (13 to 66) | 66 (55 to 75) | 485.9 (402.4 to 569.3) | 353.8 (270.1 to 437.1) |
| 6 | B | 56.9 (46.7 to 71.7)% | 123 (97 to 151) | 0 (0 to 6) | 0 (0 to 2) | 0 (0 to 1) | 708.6 (623.9 to 839.7) | 561.7 (485.0 to 690.1) |
| 8 | A | 100.0 (99.2 to 100.0)% | 84 (79 to 89) | 82 (61 to 101) | 65 (47 to 89) | 64 (53 to 71) | 490.6 (458.5 to 579.9) | 358.9 (326.2 to 447.6) |
| 8 | B | 76.5 (67.1 to 85.5)% | 162 (143 to 182) | 4 (0 to 9) | 2 (0 to 3) | 1 (0 to 6) | 921.9 (812.1 to 1057.6) | 729.5 (638.6 to 864.4) |
| 10 | A | 100.0 (100.0 to 100.0)% | 82 (77 to 89) | 122 (98 to 148) | 100 (81 to 124) | 62 (53 to 70) | 501.9 (428.3 to 575.4) | 369.6 (296.0 to 443.1) |
| 10 | B | 92.0 (82.6 to 96.8)% | 193 (178 to 205) | 13 (4 to 25) | 6 (1 to 13) | 7 (0 to 15) | 1085.2 (1046.0 to 1239.9) | 860.8 (816.1 to 1016.1) |
| 14 | A | 100.0 (100.0 to 100.0)% | 81 (78 to 87) | 204 (187 to 231) | 167 (150 to 194) | 63 (53 to 69) | 463.1 (426.5 to 553.0) | 330.8 (294.2 to 420.7) |
| 14 | B | 100.0 (98.9 to 100.0)% | 210 (204 to 216) | 77 (53 to 106) | 47 (26 to 69) | 20 (13 to 27) | 1213.5 (1158.0 to 1319.7) | 971.8 (917.0 to 1077.2) |

## Paired difference B minus A at default money settings

| rate/day | margin (M IDR) | diverted | BPJS diverted | occupancy (points) |
|---|---|---|---|---|
| 1 | 7.3 (4.9 to 12.5) | 0 (0 to 0) | 0 (0 to 0) | -15.6 (-21.3 to -9.1) |
| 2 | 14.7 (10.5 to 26.2) | 0 (0 to 0) | 0 (0 to 0) | -28.2 (-44.2 to -19.9) |
| 3 | 23.5 (17.6 to 63.7) | 0 (-6 to 0) | 0 (-5 to 0) | -43.7 (-50.0 to -32.6) |
| 4 | 41.3 (25.3 to 125.8) | -7 (-28 to 0) | -5 (-25 to 0) | -50.6 (-55.7 to -42.6) |
| 4.5 | 72.8 (29.8 to 179.5) | -12 (-38 to 0) | -11 (-33 to 0) | -51.6 (-55.2 to -42.6) |
| 5 | 110.6 (47.4 to 223.0) | -19 (-48 to 0) | -17 (-40 to 0) | -50.3 (-54.4 to -37.0) |
| 5.5 | 148.0 (80.3 to 249.8) | -30 (-60 to -1) | -24 (-50 to -1) | -46.1 (-56.1 to -32.4) |
| 6 | 198.8 (128.2 to 348.3) | -36 (-75 to -14) | -30 (-66 to -13) | -42.7 (-51.0 to -28.3) |
| 8 | 365.9 (275.9 to 497.6) | -79 (-99 to -57) | -65 (-88 to -45) | -23.5 (-32.9 to -14.5) |
| 10 | 512.3 (453.2 to 634.8) | -108 (-128 to -94) | -94 (-116 to -79) | -8.0 (-17.4 to -3.2) |
| 14 | 627.3 (529.6 to 773.4) | -130 (-136 to -119) | -122 (-132 to -115) | -0.0 (-1.1 to 0.0) |

With few seeds and a few dozen arrivals per run, lean on the min-to-max range, not on the median.

## Sensitivity: does the sign of the margin difference survive the unsourced inputs?

Cell = median paired margin difference B minus A in M IDR; * = seeds disagree on the sign. Rows are money settings recomputed from the same runs.

| setting | rate 1 | rate 2 | rate 3 | rate 4 | rate 4.5 | rate 5 | rate 5.5 | rate 6 | rate 8 | rate 10 | rate 14 | break-even rate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| cost 0.4 x list / non-room cost 0M / non-room rev 0M / absorb | 4.8 | 9.4 | 15.2 | 34.5 | 68.6 | 108.3 | 149.2 | 201.2 | 384.4 | 542.6 | 663.7 | none in range |
| cost 0.4 x list / non-room cost 0M / non-room rev 1M / absorb | 4.8 | 9.4 | 15.2 | 35.0 | 69.1 | 110.8 | 153.7 | 204.0 | 391.3 | 551.6 | 668.7 | none in range |
| cost 0.4 x list / non-room cost 1M / non-room rev 0M / absorb | 4.8 | 9.4 | 15.2 | 28.5 | 53.4 | 87.8 | 117.8 | 169.7 | 311.7 | 430.1 | 534.2 | none in range |
| cost 0.4 x list / non-room cost 1M / non-room rev 1M / absorb | 4.8 | 9.4 | 15.2 | 28.5 | 53.9 | 90.3 | 120.7 | 171.2 | 317.7 | 439.5 | 540.7 | none in range |
| cost 0.4 x list / non-room cost 3M / non-room rev 0M / absorb | 4.8 | 9.4 | 15.2 | 19.7* | 25.3 | 56.3* | 66.2* | 96.9 | 157.8 | 221.3 | 274.8 | none in range |
| cost 0.4 x list / non-room cost 3M / non-room rev 1M / absorb | 4.8 | 9.4 | 15.2 | 19.7* | 25.3 | 57.2 | 70.7* | 99.9 | 163.8 | 232.6 | 284.3 | none in range |
| cost 0.6 x list / non-room cost 0M / non-room rev 0M / absorb | 7.3 | 14.7 | 23.5 | 41.3 | 72.8 | 110.6 | 148.0 | 198.8 | 365.9 | 512.3 | 627.3 | none in range |
| cost 0.6 x list / non-room cost 0M / non-room rev 1M / absorb | 7.3 | 14.7 | 23.5 | 41.8 | 73.3 | 113.1 | 152.5 | 201.3 | 372.4 | 520.8 | 632.3 | none in range |
| cost 0.6 x list / non-room cost 1M / non-room rev 0M / absorb | 7.3 | 14.7 | 23.5 | 36.1 | 59.3 | 90.6 | 120.4 | 165.6 | 291.9 | 400.5 | 497.7 | none in range |
| cost 0.6 x list / non-room cost 1M / non-room rev 1M / absorb | 7.3 | 14.7 | 23.5 | 36.1 | 59.8 | 92.6 | 121.4 | 168.1 | 297.9 | 409.9 | 504.3 | none in range |
| cost 0.6 x list / non-room cost 3M / non-room rev 0M / absorb | 7.3 | 14.7 | 23.5 | 27.5* | 32.8 | 60.8* | 61.5* | 96.7 | 145.3 | 191.9 | 238.3 | none in range |
| cost 0.6 x list / non-room cost 3M / non-room rev 1M / absorb | 7.3 | 14.7 | 23.5 | 27.5* | 32.8 | 61.8 | 64.5 | 100.5 | 151.8 | 204.9 | 247.8 | none in range |
| cost 0.8 x list / non-room cost 0M / non-room rev 0M / absorb | 9.9 | 19.8 | 31.8 | 48.5 | 78.7 | 112.8 | 146.8 | 196.4 | 349.2 | 479.4 | 590.9 | none in range |
| cost 0.8 x list / non-room cost 0M / non-room rev 1M / absorb | 9.9 | 19.8 | 31.8 | 49.0 | 79.2 | 115.3 | 151.3 | 198.6 | 355.7 | 487.9 | 595.9 | none in range |
| cost 0.8 x list / non-room cost 1M / non-room rev 0M / absorb | 9.9 | 19.8 | 31.8 | 44.0 | 63.3 | 95.2 | 121.4 | 161.4 | 273.9 | 371.4 | 461.3 | none in range |
| cost 0.8 x list / non-room cost 1M / non-room rev 1M / absorb | 9.9 | 19.8 | 31.8 | 44.5 | 65.3 | 95.9 | 123.9 | 163.9 | 279.4 | 380.6 | 467.9 | none in range |
| cost 0.8 x list / non-room cost 3M / non-room rev 0M / absorb | 9.9 | 19.8 | 31.8 | 35.9* | 40.8 | 62.9* | 60.1* | 90.1 | 129.9 | 162.6 | 201.8 | none in range |
| cost 0.8 x list / non-room cost 3M / non-room rev 1M / absorb | 9.9 | 19.8 | 31.8 | 36.1* | 41.2 | 65.8 | 63.1 | 95.6 | 138.8 | 175.6 | 211.3 | none in range |
| cost flat 250k / non-room cost 0M / non-room rev 0M / absorb | 0.0 | -1.0 | -0.7* | 11.7* | 39.7 | 75.7 | 112.7 | 162.5 | 325.6 | 466.7 | 580.2 | 1.0/day |
| cost flat 250k / non-room cost 0M / non-room rev 1M / absorb | 0.0 | -1.0 | -0.7* | 11.7* | 40.2 | 78.7 | 117.2 | 165.3 | 332.1 | 475.2 | 585.2 | 1.0/day |
| cost flat 250k / non-room cost 1M / non-room rev 0M / absorb | 0.0 | -1.0 | -0.7* | 7.2* | 25.7* | 56.1 | 85.8 | 129.8 | 250.1 | 356.9 | 450.6 | 1.0/day |
| cost flat 250k / non-room cost 1M / non-room rev 1M / absorb | 0.0 | -1.0 | -0.7* | 7.2* | 26.7* | 57.3 | 87.2 | 132.3 | 255.6 | 366.1 | 457.2 | 1.0/day |
| cost flat 250k / non-room cost 3M / non-room rev 0M / absorb | 0.0 | -1.0 | -1.1* | -1.9* | 1.1* | 22.9* | 23.7* | 59.9* | 104.4 | 147.7 | 191.2 | 1.0/day |
| cost flat 250k / non-room cost 3M / non-room rev 1M / absorb | 0.0 | -1.0 | -1.1* | -1.9* | 1.6* | 23.9* | 26.7* | 64.8* | 112.7 | 160.7 | 200.7 | 1.0/day |
| cost flat 350k / non-room cost 0M / non-room rev 0M / absorb | 0.0 | -1.0 | -0.7* | 9.4* | 33.5* | 65.6 | 97.1 | 145.1 | 289.5 | 410.2 | 517.7 | 1.0/day |
| cost flat 350k / non-room cost 0M / non-room rev 1M / absorb | 0.0 | -1.0 | -0.7* | 9.4* | 34.0* | 67.1 | 101.6 | 147.6 | 296.0 | 418.7 | 522.7 | 1.0/day |
| cost flat 350k / non-room cost 1M / non-room rev 0M / absorb | 0.0 | -1.0 | -1.0* | 5.1* | 17.2* | 48.3* | 70.6* | 108.6 | 215.4 | 302.8 | 388.0 | 1.0/day |
| cost flat 350k / non-room cost 1M / non-room rev 1M / absorb | 0.0 | -1.0 | -1.0* | 5.1* | 19.2* | 48.8* | 73.1 | 113.0 | 221.1 | 314.8 | 394.7 | 1.0/day |
| cost flat 350k / non-room cost 3M / non-room rev 0M / absorb | 0.0 | -1.0 | -1.1* | -2.3* | -3.1* | 10.8* | 6.9* | 37.3* | 64.9 | 93.9 | 128.5 | 1.0/day |
| cost flat 350k / non-room cost 3M / non-room rev 1M / absorb | 0.0 | -1.0 | -1.1* | -2.3* | -1.9* | 13.1* | 9.9* | 42.8* | 75.4 | 106.5 | 138.0 | 1.0/day |

**Reading:** hospital-absorbs: 12 of 30 settings cross zero, 0 materially (above +5M and below -5M IDR in different rates). Sign set seen across all cells: B better, tie, A better (positive = B better). Pay-difference rows are not run for rule-aware routing (a forced upgrade costs the member nothing).
**Break-even at default settings:** no crossing in the tested range. Where a crossing exists, compare it with the occupancy columns above: A's occupancy near the crossing is the occupancy at which the two layouts earn the same.

## Break-even analysis (scenario and sensitivity)

Money settings are the defaults of this page; the **fixed cost per available bed-day F** (staffing, utilities and upkeep of beds that exist whether occupied or not) is UNSOURCED, varied here and zero in the tables above. 20 paired seeds; margin difference = B minus A; margin(F) = margin(0) - F x open bed-days.

### 1. Break-even fixed cost per available bed-day

F* = margin difference at F = 0 divided by the extra open bed-days of the variant. Above F* the variant earns less than the baseline at that arrival rate; a negative F* means the variant is already behind with free beds.

| rate/day | extra open bed-days | margin diff at F=0 (M IDR) | F* (k IDR per bed-day), median (min to max) |
|---|---|---|---|
| 1 | 630 | 7.3 (4.9 to 12.5) | 12 (8 to 20) |
| 2 | 630 | 14.7 (10.5 to 26.2) | 23 (17 to 42) |
| 3 | 630 | 23.5 (17.6 to 63.7) | 37 (28 to 101) |
| 4 | 630 | 41.3 (25.3 to 125.8) | 66 (40 to 200) |
| 4.5 | 630 | 72.8 (29.8 to 179.5) | 116 (47 to 285) |
| 5 | 630 | 110.6 (47.4 to 223.0) | 175 (75 to 354) |
| 5.5 | 630 | 148.0 (80.3 to 249.8) | 235 (127 to 396) |
| 6 | 630 | 198.8 (128.2 to 348.3) | 316 (203 to 553) |
| 8 | 630 | 365.9 (275.9 to 497.6) | 581 (438 to 790) |
| 10 | 630 | 512.3 (453.2 to 634.8) | 813 (719 to 1008) |
| 14 | 630 | 627.3 (529.6 to 773.4) | 996 (841 to 1228) |

### 2. Break-even demand (arrivals per day where the two layouts earn the same margin)

Linear interpolation of the median paired margin difference between the tested rates. **Reliability rule:** reported as reliable only if the median curve has exactly one zero crossing and at least 80 percent of seeds have the median's sign at both bracketing rates; otherwise "no reliable crossing". The bootstrap resamples whole seeds (all rates together) 1000 times. The crossing falls inside one bracket of the rate grid, so read the rate to the grid's resolution only.

| F (k IDR per bed-day) | result | crossing (arrivals/day) | bracket | seeds agreeing at bracket | per-seed crossing min / median / max (n of seeds) | bootstrap 95% (share of resamples with one crossing) | occupancy at crossing: A / B | ahead below / above |
|---|---|---|---|---|---|---|---|---|
| 0 | **no reliable crossing**: no crossing in the tested range | - | - | - | - | - | - | B / B |
| 50 | **no reliable crossing**: seeds disagree at the bracketing rates (80% and 70% agree with the median sign, need 80%): no reliable crossing | 3.45 | 3 to 4 | 80% / 70% | 2.1 / 3.5 / 4.5 (20 of 20) | 3.13 to 4.03 (100%) | 81% / 33% | A / B |
| 100 | **no reliable crossing**: seeds disagree at the bracketing rates (65% and 60% agree with the median sign, need 80%): no reliable crossing | 4.34 | 4 to 4.5 | 65% / 60% | 3.0 / 4.3 / 5.2 (20 of 20) | 3.93 to 4.71 (100%) | 93% / 42% | A / B |
| 200 | **no reliable crossing**: seeds disagree at the bracketing rates (70% and 75% agree with the median sign, need 80%): no reliable crossing | 5.21 | 5 to 5.5 | 70% / 75% | 4.0 / 5.2 / 6.0 (20 of 20) | 4.99 to 5.44 (100%) | 99% / 50% | A / B |

### 3. Refit payback (days to recover the refit)

Payback = (refit cost + downtime loss) / daily margin gain of B over A, per seed at the arrival rate shown; "never" where the gain is zero or negative. **Refit cost and downtime are UNSOURCED placeholders** (refit cost 50, 150, 300M IDR; downtime 14, 30, 60 days). The downtime loss is arithmetic (beds converted x downtime days x A's contribution per open bed-day), not a simulated closure; converted beds = 10. Central case = 150M IDR and 30 days, at the median daily gain, with the range over seeds; the last column is the range over the whole placeholder grid at the median gain.

| rate/day | F (k IDR) | daily gain (M IDR), median (min to max) | payback central, median (min to max over seeds) | payback over placeholder grid (median gain) |
|---|---|---|---|---|
| 1 | 0 | 0.3 (0.2 to 0.6) | 608 (354 to 912) | 226 to 1216 |
| 2 | 0 | 0.7 (0.5 to 1.2) | 368 (207 to 517) | 143 to 737 |
| 3 | 0 | 1.1 (0.8 to 3.0) | 298 (110 to 396) | 121 to 595 |
| 4 | 0 | 2.0 (1.2 to 6.0) | 197 (63 to 313) | 79 to 384 |
| 4.5 | 0 | 3.5 (1.4 to 8.5) | 112 (45 to 273) | 46 to 224 |
| 5 | 0 | 5.3 (2.3 to 10.6) | 77 (38 to 179) | 32 to 153 |
| 5.5 | 0 | 7.0 (3.8 to 11.9) | 57 (34 to 105) | 24 to 114 |
| 6 | 0 | 9.5 (6.1 to 16.6) | 43 (24 to 66) | 18 to 85 |
| 8 | 0 | 17.4 (13.1 to 23.7) | 23 (17 to 31) | 10 to 47 |
| 10 | 0 | 24.4 (21.6 to 30.2) | 17 (14 to 19) | 7 to 34 |
| 14 | 0 | 29.9 (25.2 to 36.8) | 13 (10 to 15) | 5 to 26 |
| 1 | 100 | -2.7 (-2.8 to -2.4) | never (never to never); never in 20 of 20 seeds | never |
| 2 | 100 | -2.3 (-2.5 to -1.8) | never (never to never); never in 20 of 20 seeds | never |
| 3 | 100 | -1.9 (-2.2 to 0.0) | never (10616 to never); never in 19 of 20 seeds | never |
| 4 | 100 | -1.0 (-1.8 to 3.0) | never (126 to never); never in 13 of 20 seeds | never |
| 4.5 | 100 | 0.5 (-1.6 to 5.5) | 828 (70 to never); never in 8 of 20 seeds | 344 to 1657 |
| 5 | 100 | 2.3 (-0.7 to 7.6) | 181 (53 to never); never in 2 of 20 seeds | 74 to 356 |
| 5.5 | 100 | 4.0 (0.8 to 8.9) | 99 (45 to 489) | 41 to 199 |
| 6 | 100 | 6.5 (3.1 to 13.6) | 62 (30 to 130) | 26 to 125 |
| 8 | 100 | 14.4 (10.1 to 20.7) | 28 (20 to 40) | 12 to 56 |
| 10 | 100 | 21.4 (18.6 to 27.2) | 19 (15 to 22) | 8 to 39 |
| 14 | 100 | 26.9 (22.2 to 33.8) | 14 (11 to 17) | 6 to 29 |

## Not covered
- Break-even results hold only for the stated placeholders; the fixed cost per bed-day, refit cost and downtime have no source, and the arrival grid is coarse (the crossing sits inside one bracket).
- Real tariffs, real costs, real BPJS entitlement; only the engine's tables and placeholder inputs above.
- Under the pay-difference rule, A's lead comes from every spilled-up BPJS patient paying the difference in a ward that has no Kelas 3.
- Break-even rates printed above come from a median crossing; where seeds disagree on the sign around the crossing (marked *), treat it as no reliable crossing.
- Refit cost and downtime during the conversion (supported by the engine, set to zero here).
- Anything outside this ward: referrals, ICU, the wider hospital's specialty mix.
