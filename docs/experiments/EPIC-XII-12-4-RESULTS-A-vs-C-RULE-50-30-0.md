# Epic XII 12.4 sensitivity: bed-matched comparison (same capacity) - RULE-AWARE ROUTING (BPJS tier mix K3/K2/K1 = 50/30/0, Kelas 1 reserved for the K1 tier)

> **SCENARIO AND SENSITIVITY OUTPUT, NOT A FORECAST.** The model is not validated against any real hospital. Read the assumptions below before any number.

## Reading of the example
- **A:** 10 Kelas 2 rooms x 2 beds = 20 Kelas 2 beds.
- **C (bed-matched):** 10 Kelas 2 beds + 10 Kelas 3 beds, the same capacity as A. Only the class mix differs from A. (Not the owner's example; a sensitivity run.)
- Each layout is a standalone general ward; the rest of the hospital is not simulated.
- 28 simulated days per run, the first 7 dropped as warm-up; 20 seeds (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20); arrival rates 1, 2, 3, 4, 4.5, 5, 5.5, 6, 8, 10, 14 per day. With about 5-day stays, beds demanded is about 5 x the rate (A has 20 beds, B has 50).
- Same demand in both layouts, paired by seed and rate (checked: arrival digests are identical). Deltas are C minus A.
- Routing: RULE-AWARE. BPJS Kesehatan members are split by entitlement tier, K3 (PBI included) / K2 / K1 = 50/30/0 as relative weights (**UNSOURCED placeholder mix**; tier = zero-rng hash of the patient id). Each tier uses its own class first and is moved ONE class up when its class is full (K3 to K2, K2 to K1, K1 stays in K1, no VIP), the hospital absorbs the cost. Voluntary upgrade is out of scope. Other payers follow DEFAULT_ROUTING. The rules come from secondary sources (news), not primary text. No layout has Kelas 1 beds, so the K1 tier (a share of BPJS Kesehatan demand) is placed nowhere and is diverted in every layout: it removes demand equally from A, B and C. In layout A (no Kelas 3) the K3 tier is placed in K2 as a forced upgrade.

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
| 1 | A | 26.0 (15.1 to 35.6)% | 23 (12 to 30) | 0 (0 to 0) | 0 (0 to 0) | 12 (6 to 21) | 115.9 (59.7 to 188.8) | 84.9 (39.7 to 142.7) |
| 1 | C | 26.0 (15.1 to 35.6)% | 23 (12 to 30) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 115.8 (58.5 to 187.8) | 90.5 (42.7 to 149.5) |
| 2 | A | 47.0 (33.2 to 73.6)% | 42 (28 to 66) | 0 (0 to 0) | 0 (0 to 0) | 24 (13 to 34) | 213.0 (161.4 to 361.0) | 151.1 (106.3 to 263.5) |
| 2 | C | 47.0 (33.2 to 72.3)% | 42 (28 to 65) | 0 (0 to 1) | 0 (0 to 0) | 0 (0 to 4) | 211.1 (160.8 to 356.7) | 160.2 (113.9 to 276.0) |
| 3 | A | 73.1 (54.3 to 87.1)% | 62 (46 to 76) | 0 (0 to 6) | 0 (0 to 5) | 36 (19 to 42) | 344.4 (278.3 to 469.8) | 256.0 (180.4 to 358.4) |
| 3 | C | 72.4 (54.3 to 86.7)% | 61 (46 to 75) | 1 (0 to 8) | 1 (0 to 6) | 5 (0 to 9) | 342.0 (277.2 to 439.0) | 265.2 (196.3 to 349.3) |
| 4 | A | 90.1 (71.1 to 97.9)% | 75 (64 to 85) | 7 (0 to 28) | 5 (0 to 25) | 41 (30 to 53) | 433.1 (366.8 to 523.4) | 318.2 (247.6 to 400.1) |
| 4 | C | 86.3 (70.6 to 97.7)% | 73 (61 to 83) | 9 (0 to 28) | 7 (0 to 23) | 7 (2 to 16) | 412.0 (347.2 to 499.2) | 317.7 (249.6 to 400.3) |
| 4.5 | A | 94.7 (76.9 to 99.8)% | 81 (71 to 85) | 12 (0 to 38) | 11 (0 to 33) | 44 (31 to 55) | 454.1 (395.2 to 581.0) | 332.9 (277.9 to 450.8) |
| 4.5 | C | 92.8 (76.2 to 99.0)% | 79 (67 to 83) | 13 (0 to 39) | 11 (0 to 32) | 9 (1 to 20) | 444.4 (387.7 to 536.4) | 341.0 (291.9 to 432.2) |
| 5 | A | 98.4 (87.1 to 100.0)% | 83 (77 to 87) | 20 (0 to 48) | 17 (0 to 40) | 46 (33 to 54) | 484.9 (420.3 to 583.9) | 354.4 (288.0 to 452.1) |
| 5 | C | 95.7 (81.4 to 99.0)% | 81 (71 to 87) | 22 (3 to 50) | 17 (3 to 40) | 12 (1 to 21) | 465.3 (402.8 to 556.2) | 363.7 (301.3 to 449.8) |
| 5.5 | A | 99.0 (96.5 to 100.0)% | 84 (77 to 87) | 30 (1 to 61) | 24 (1 to 50) | 47 (37 to 55) | 483.1 (435.8 to 592.4) | 353.5 (303.5 to 460.5) |
| 5.5 | C | 97.5 (88.1 to 99.1)% | 82 (72 to 88) | 32 (7 to 64) | 24 (6 to 54) | 13 (5 to 21) | 479.0 (380.0 to 562.9) | 372.1 (270.7 to 455.7) |
| 6 | A | 99.7 (97.1 to 100.0)% | 85 (76 to 88) | 37 (14 to 76) | 30 (13 to 66) | 46 (36 to 57) | 485.9 (402.4 to 569.3) | 353.8 (270.1 to 437.1) |
| 6 | C | 98.2 (93.8 to 99.7)% | 82 (74 to 87) | 40 (15 to 72) | 31 (13 to 60) | 14 (5 to 23) | 479.6 (425.9 to 577.7) | 371.3 (315.9 to 467.9) |
| 8 | A | 100.0 (99.2 to 100.0)% | 84 (79 to 89) | 82 (61 to 101) | 65 (47 to 89) | 46 (39 to 52) | 490.6 (458.5 to 579.9) | 358.9 (326.2 to 447.6) |
| 8 | C | 99.8 (97.9 to 100.0)% | 83 (78 to 90) | 82 (60 to 101) | 66 (47 to 87) | 17 (9 to 23) | 488.8 (431.0 to 573.1) | 379.1 (320.8 to 463.5) |
| 10 | A | 100.0 (100.0 to 100.0)% | 82 (77 to 89) | 122 (98 to 148) | 100 (81 to 124) | 44 (39 to 54) | 501.9 (428.3 to 575.4) | 369.6 (296.0 to 443.1) |
| 10 | C | 99.9 (99.0 to 100.0)% | 84 (77 to 89) | 120 (96 to 146) | 97 (78 to 117) | 19 (14 to 28) | 498.3 (421.1 to 566.5) | 388.2 (310.8 to 456.5) |
| 14 | A | 100.0 (100.0 to 100.0)% | 81 (78 to 87) | 204 (187 to 231) | 167 (150 to 194) | 45 (38 to 51) | 463.1 (426.5 to 553.0) | 330.8 (294.2 to 420.7) |
| 14 | C | 100.0 (100.0 to 100.0)% | 83 (79 to 87) | 203 (187 to 228) | 162 (147 to 187) | 20 (12 to 26) | 486.1 (414.7 to 540.9) | 375.9 (304.4 to 430.7) |

## Paired difference C minus A at default money settings

| rate/day | margin (M IDR) | diverted | BPJS diverted | occupancy (points) |
|---|---|---|---|---|
| 1 | 5.1 (3.0 to 11.1) | 0 (0 to 0) | 0 (0 to 0) | 0.0 (-0.0 to 0.0) |
| 2 | 10.0 (6.6 to 14.0) | 0 (0 to 1) | 0 (0 to 0) | 0.0 (-1.3 to 0.0) |
| 3 | 13.7 (-9.1 to 17.9) | 0 (0 to 5) | 0 (0 to 3) | -0.4 (-6.3 to 0.0) |
| 4 | 7.5 (-10.7 to 20.8) | 2 (0 to 6) | 1 (-2 to 4) | -1.8 (-7.1 to -0.2) |
| 4.5 | 10.9 (-18.5 to 33.2) | 2 (-1 to 5) | 0 (-3 to 6) | -1.7 (-7.4 to 0.7) |
| 5 | 3.4 (-22.0 to 36.2) | 3 (-2 to 5) | -1 (-5 to 4) | -2.5 (-7.3 to -0.6) |
| 5.5 | 8.8 (-32.8 to 46.0) | 2 (-3 to 6) | -1 (-4 to 5) | -1.0 (-8.4 to -0.0) |
| 6 | 23.2 (-9.5 to 67.9) | 2 (-4 to 5) | -2 (-7 to 4) | -0.7 (-4.3 to 0.4) |
| 8 | 18.0 (-60.2 to 66.1) | 1 (-5 to 5) | -2 (-8 to 6) | -0.2 (-1.7 to 0.0) |
| 10 | 12.7 (-28.5 to 79.1) | 0 (-4 to 4) | -4 (-10 to 2) | -0.1 (-1.0 to 0.0) |
| 14 | 17.4 (-48.5 to 111.6) | 0 (-4 to 2) | -5 (-11 to 2) | 0.0 (-0.0 to 0.0) |

With few seeds and a few dozen arrivals per run, lean on the min-to-max range, not on the median.

## Sensitivity: does the sign of the margin difference survive the unsourced inputs?

Cell = median paired margin difference C minus A in M IDR; * = seeds disagree on the sign. Rows are money settings recomputed from the same runs.

| setting | rate 1 | rate 2 | rate 3 | rate 4 | rate 4.5 | rate 5 | rate 5.5 | rate 6 | rate 8 | rate 10 | rate 14 | break-even rate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| cost 0.4 x list / non-room cost 0M / non-room rev 0M / absorb | 3.4 | 6.3 | 8.2* | 0.1* | 3.8* | -5.4* | 0.9* | 15.4* | 10.6* | 5.3* | 10.1* | 4.7/day |
| cost 0.4 x list / non-room cost 0M / non-room rev 1M / absorb | 3.4 | 6.3 | 8.2* | -0.4* | 2.5* | -5.9* | 0.4* | 14.4* | 9.7* | 4.3* | 8.6* | 4.0/day |
| cost 0.4 x list / non-room cost 1M / non-room rev 0M / absorb | 3.4 | 6.3 | 8.8* | 2.6* | 5.1* | -4.4* | 5.4* | 16.7* | 11.1* | 4.9* | 10.1* | 4.8/day |
| cost 0.4 x list / non-room cost 1M / non-room rev 1M / absorb | 3.4 | 6.3 | 8.8* | 2.1* | 5.1* | -4.5* | 4.4* | 15.9* | 10.7* | 3.8* | 8.6* | 4.8/day |
| cost 0.4 x list / non-room cost 3M / non-room rev 0M / absorb | 3.4 | 6.3 | 9.2* | 9.6* | 9.1* | 0.9* | 9.7* | 17.0* | 12.2* | 6.2* | 10.1* | none in range |
| cost 0.4 x list / non-room cost 3M / non-room rev 1M / absorb | 3.4 | 6.3 | 9.2* | 10.1* | 8.6* | 1.9* | 7.2* | 16.5* | 13.5* | 4.7* | 8.6* | none in range |
| cost 0.6 x list / non-room cost 0M / non-room rev 0M / absorb | 5.1 | 10.0 | 13.7* | 7.5* | 10.9* | 3.4* | 8.8* | 23.2* | 18.0* | 12.7* | 17.4* | none in range |
| cost 0.6 x list / non-room cost 0M / non-room rev 1M / absorb | 5.1 | 10.0 | 13.7* | 7.0* | 9.4* | 2.4* | 8.3* | 22.2* | 17.1* | 11.7* | 15.9* | none in range |
| cost 0.6 x list / non-room cost 1M / non-room rev 0M / absorb | 5.1 | 10.0 | 13.8* | 10.0* | 12.6* | 4.1* | 13.8* | 24.2* | 18.5* | 12.3* | 17.4* | none in range |
| cost 0.6 x list / non-room cost 1M / non-room rev 1M / absorb | 5.1 | 10.0 | 13.8* | 9.5* | 12.7* | 3.9* | 11.8* | 23.3* | 18.1* | 11.2* | 15.9* | none in range |
| cost 0.6 x list / non-room cost 3M / non-room rev 0M / absorb | 5.1 | 10.0 | 14.4 | 16.4* | 16.5* | 8.9* | 17.6* | 24.3* | 19.6* | 13.6* | 17.4* | none in range |
| cost 0.6 x list / non-room cost 3M / non-room rev 1M / absorb | 5.1 | 10.0 | 14.4 | 16.9* | 16.0* | 9.6* | 15.1* | 24.3* | 21.1* | 12.1* | 15.9* | none in range |
| cost 0.8 x list / non-room cost 0M / non-room rev 0M / absorb | 6.9 | 13.6 | 18.7* | 14.9* | 18.3* | 12.1* | 17.3* | 30.9* | 25.3* | 20.0* | 24.8* | none in range |
| cost 0.8 x list / non-room cost 0M / non-room rev 1M / absorb | 6.9 | 13.6 | 18.7* | 14.4* | 17.0* | 11.1* | 17.1* | 29.9* | 24.4* | 19.0* | 23.3* | none in range |
| cost 0.8 x list / non-room cost 1M / non-room rev 0M / absorb | 6.9 | 13.6 | 18.9 | 17.4 | 20.1* | 12.0* | 21.2* | 31.7 | 25.8* | 19.6* | 24.8* | none in range |
| cost 0.8 x list / non-room cost 1M / non-room rev 1M / absorb | 6.9 | 13.6 | 18.9 | 16.9 | 20.3* | 12.0* | 19.5* | 30.7* | 25.4* | 18.5* | 23.3* | none in range |
| cost 0.8 x list / non-room cost 3M / non-room rev 0M / absorb | 6.9 | 13.6 | 20.0 | 23.2* | 24.0 | 16.9* | 25.2* | 31.7 | 26.9* | 21.1* | 24.8* | none in range |
| cost 0.8 x list / non-room cost 3M / non-room rev 1M / absorb | 6.9 | 13.6 | 20.0 | 23.7* | 23.3 | 17.4* | 23.2* | 31.9 | 28.8* | 19.6* | 23.3* | none in range |
| cost flat 250k / non-room cost 0M / non-room rev 0M / absorb | 0.0 | -1.0 | -1.8 | -11.2* | -9.3* | -18.0* | -11.7* | 1.4* | -4.1* | -9.4* | -4.6* | 1.0/day |
| cost flat 250k / non-room cost 0M / non-room rev 1M / absorb | 0.0 | -1.0 | -1.8 | -11.7* | -10.8* | -18.1* | -12.4* | 0.4* | -5.0* | -10.4* | -6.1* | 1.0/day |
| cost flat 250k / non-room cost 1M / non-room rev 0M / absorb | 0.0 | -1.0 | -1.4* | -8.7* | -8.1* | -16.2* | -7.4* | 2.3* | -3.6* | -9.7* | -4.6* | 1.0/day |
| cost flat 250k / non-room cost 1M / non-room rev 1M / absorb | 0.0 | -1.0 | -1.4* | -9.2* | -8.1* | -17.5* | -9.4* | 1.8* | -4.0* | -10.9* | -6.1* | 1.0/day |
| cost flat 250k / non-room cost 3M / non-room rev 0M / absorb | 0.0 | -1.0* | -1.1* | -3.0* | -3.8* | -12.6* | -3.4* | 2.9* | -2.5* | -8.3* | -4.6* | 1.0/day |
| cost flat 250k / non-room cost 3M / non-room rev 1M / absorb | 0.0 | -1.0* | -1.1* | -2.6* | -4.5* | -12.0* | -5.8* | 2.8* | -0.8* | -9.8* | -6.1* | 1.0/day |
| cost flat 350k / non-room cost 0M / non-room rev 0M / absorb | 0.0 | -1.0 | -1.7 | -10.0* | -9.1* | -16.1* | -9.8* | 2.0* | -4.0* | -9.4* | -4.6* | 1.0/day |
| cost flat 350k / non-room cost 0M / non-room rev 1M / absorb | 0.0 | -1.0 | -1.7 | -10.5* | -10.7* | -16.5* | -10.4* | 1.0* | -5.0* | -10.4* | -6.1* | 1.0/day |
| cost flat 350k / non-room cost 1M / non-room rev 0M / absorb | 0.0 | -1.0 | -1.3* | -7.5* | -7.2* | -14.2* | -7.0* | 2.5* | -3.5* | -9.7* | -4.6* | 1.0/day |
| cost flat 350k / non-room cost 1M / non-room rev 1M / absorb | 0.0 | -1.0 | -1.3* | -8.0* | -7.3* | -15.6* | -8.9* | 1.9* | -4.0* | -10.9* | -6.1* | 1.0/day |
| cost flat 350k / non-room cost 3M / non-room rev 0M / absorb | 0.0 | -1.0* | -1.1* | -2.1* | -3.0* | -11.6* | -3.0* | 3.0* | -2.4* | -8.2* | -4.6* | 1.0/day |
| cost flat 350k / non-room cost 3M / non-room rev 1M / absorb | 0.0 | -1.0* | -1.1* | -1.9* | -3.9* | -11.1* | -5.0* | 2.9* | -0.6* | -9.8* | -6.1* | 1.0/day |

**Reading:** hospital-absorbs: 16 of 30 settings cross zero, 2 materially (above +5M and below -5M IDR in different rates). Sign set seen across all cells: C better, A better, tie (positive = C better). Pay-difference rows are not run for rule-aware routing (a forced upgrade costs the member nothing).
**Break-even at default settings:** no crossing in the tested range. Where a crossing exists, compare it with the occupancy columns above: A's occupancy near the crossing is the occupancy at which the two layouts earn the same.

## Break-even analysis (scenario and sensitivity)

Money settings are the defaults of this page; the **fixed cost per available bed-day F** (staffing, utilities and upkeep of beds that exist whether occupied or not) is UNSOURCED, varied here and zero in the tables above. 20 paired seeds; margin difference = C minus A; margin(F) = margin(0) - F x open bed-days.

### 1. Break-even fixed cost per available bed-day

**None by construction:** C and A have the same number of open bed-days, so fixed cost cancels and the margin difference does not depend on F.

### 2. Break-even demand (arrivals per day where the two layouts earn the same margin)

Linear interpolation of the median paired margin difference between the tested rates. **Reliability rule:** reported as reliable only if the median curve has exactly one zero crossing and at least 80 percent of seeds have the median's sign at both bracketing rates; otherwise "no reliable crossing". The bootstrap resamples whole seeds (all rates together) 1000 times. The crossing falls inside one bracket of the rate grid, so read the rate to the grid's resolution only.

| F (k IDR per bed-day) | result | crossing (arrivals/day) | bracket | seeds agreeing at bracket | per-seed crossing min / median / max (n of seeds) | bootstrap 95% (share of resamples with one crossing) | occupancy at crossing: A / C | ahead below / above |
|---|---|---|---|---|---|---|---|---|
| 0 | **no reliable crossing**: no crossing in the tested range | - | - | - | - | - | - | C / C |

### 3. Refit payback (days to recover the refit)

Payback = (refit cost + downtime loss) / daily margin gain of C over A, per seed at the arrival rate shown; "never" where the gain is zero or negative. **Refit cost and downtime are UNSOURCED placeholders** (refit cost 50, 150, 300M IDR; downtime 14, 30, 60 days). The downtime loss is arithmetic (beds converted x downtime days x A's contribution per open bed-day), not a simulated closure; converted beds = 10. Central case = 150M IDR and 30 days, at the median daily gain, with the range over seeds; the last column is the range over the whole placeholder grid at the median gain.

| rate/day | F (k IDR) | daily gain (M IDR), median (min to max) | payback central, median (min to max over seeds) | payback over placeholder grid (median gain) |
|---|---|---|---|---|
| 1 | 0 | 0.2 (0.1 to 0.5) | 865 (400 to 1490) | 321 to 1730 |
| 2 | 0 | 0.5 (0.3 to 0.7) | 544 (387 to 825) | 211 to 1086 |
| 3 | 0 | 0.7 (-0.4 to 0.9) | 510 (391 to never); never in 3 of 20 seeds | 207 to 1018 |
| 4 | 0 | 0.4 (-0.5 to 1.0) | 1115 (381 to never); never in 4 of 20 seeds | 438 to 2117 |
| 4.5 | 0 | 0.5 (-0.9 to 1.6) | 772 (245 to never); never in 2 of 20 seeds | 309 to 1488 |
| 5 | 0 | 0.2 (-1.0 to 1.7) | 7302 (234 to never); never in 9 of 20 seeds | 1047 to 5022 |
| 5.5 | 0 | 0.4 (-1.6 to 2.2) | 965 (184 to never); never in 6 of 20 seeds | 399 to 1913 |
| 6 | 0 | 1.1 (-0.5 to 3.2) | 366 (124 to never); never in 3 of 20 seeds | 152 to 730 |
| 8 | 0 | 0.9 (-2.9 to 3.1) | 480 (129 to never); never in 4 of 20 seeds | 198 to 950 |
| 10 | 0 | 0.6 (-1.4 to 3.8) | 706 (110 to never); never in 3 of 20 seeds | 287 to 1371 |
| 14 | 0 | 0.8 (-2.3 to 5.3) | 475 (73 to never); never in 5 of 20 seeds | 193 to 931 |

## Not covered
- Break-even results hold only for the stated placeholders; the fixed cost per bed-day, refit cost and downtime have no source, and the arrival grid is coarse (the crossing sits inside one bracket).
- Real tariffs, real costs, real BPJS entitlement; only the engine's tables and placeholder inputs above.
- Under the pay-difference rule, A's lead comes from every spilled-up BPJS patient paying the difference in a ward that has no Kelas 3.
- Break-even rates printed above come from a median crossing; where seeds disagree on the sign around the crossing (marked *), treat it as no reliable crossing.
- Refit cost and downtime during the conversion (supported by the engine, set to zero here).
- Anything outside this ward: referrals, ICU, the wider hospital's specialty mix.
