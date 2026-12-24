# Epic XII 12.4 sensitivity: bed-matched comparison (same capacity) - RULE-AWARE ROUTING (BPJS tier mix K3/K2/K1 = 85/10/0, Kelas 1 reserved for the K1 tier)

> **SCENARIO AND SENSITIVITY OUTPUT, NOT A FORECAST.** The model is not validated against any real hospital. Read the assumptions below before any number.

## Reading of the example
- **A:** 10 Kelas 2 rooms x 2 beds = 20 Kelas 2 beds.
- **C (bed-matched):** 10 Kelas 2 beds + 10 Kelas 3 beds, the same capacity as A. Only the class mix differs from A. (Not the owner's example; a sensitivity run.)
- Each layout is a standalone general ward; the rest of the hospital is not simulated.
- 28 simulated days per run, the first 7 dropped as warm-up; 20 seeds (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20); arrival rates 1, 2, 3, 4, 4.5, 5, 5.5, 6, 8, 10, 14 per day. With about 5-day stays, beds demanded is about 5 x the rate (A has 20 beds, B has 50).
- Same demand in both layouts, paired by seed and rate (checked: arrival digests are identical). Deltas are C minus A.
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
| 1 | C | 26.0 (15.1 to 35.6)% | 23 (12 to 30) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 2) | 115.8 (58.5 to 188.8) | 93.5 (44.6 to 153.1) |
| 2 | A | 47.0 (33.2 to 73.6)% | 42 (28 to 66) | 0 (0 to 0) | 0 (0 to 0) | 32 (21 to 53) | 213.0 (161.4 to 361.0) | 151.1 (106.3 to 263.5) |
| 2 | C | 47.0 (33.2 to 73.6)% | 42 (28 to 66) | 0 (0 to 0) | 0 (0 to 0) | 2 (0 to 16) | 211.7 (160.8 to 361.0) | 164.2 (119.4 to 282.6) |
| 3 | A | 73.1 (54.3 to 87.1)% | 62 (46 to 76) | 0 (0 to 6) | 0 (0 to 5) | 47 (35 to 58) | 344.4 (278.3 to 469.8) | 256.0 (180.4 to 358.4) |
| 3 | C | 73.1 (54.3 to 87.6)% | 62 (46 to 76) | 0 (0 to 7) | 0 (0 to 3) | 13 (2 to 24) | 342.0 (277.2 to 468.0) | 275.3 (198.3 to 376.1) |
| 4 | A | 90.1 (71.1 to 97.9)% | 75 (64 to 85) | 7 (0 to 28) | 5 (0 to 25) | 58 (51 to 71) | 433.1 (366.8 to 523.4) | 318.2 (247.6 to 400.1) |
| 4 | C | 89.8 (69.8 to 97.7)% | 75 (64 to 84) | 7 (0 to 27) | 5 (0 to 21) | 19 (12 to 31) | 422.9 (366.3 to 519.1) | 329.6 (267.7 to 417.7) |
| 4.5 | A | 94.7 (76.9 to 99.8)% | 81 (71 to 85) | 12 (0 to 38) | 11 (0 to 33) | 61 (55 to 69) | 454.1 (395.2 to 581.0) | 332.9 (277.9 to 450.8) |
| 4.5 | C | 93.8 (76.1 to 99.2)% | 80 (70 to 85) | 12 (0 to 38) | 9 (0 to 32) | 22 (14 to 32) | 449.4 (395.6 to 558.3) | 346.9 (297.4 to 453.4) |
| 5 | A | 98.4 (87.1 to 100.0)% | 83 (77 to 87) | 20 (0 to 48) | 17 (0 to 40) | 63 (57 to 71) | 484.9 (420.3 to 583.9) | 354.4 (288.0 to 452.1) |
| 5 | C | 97.8 (86.1 to 99.9)% | 82 (76 to 87) | 20 (1 to 50) | 14 (1 to 41) | 26 (17 to 32) | 475.4 (420.3 to 587.9) | 368.6 (310.2 to 478.8) |
| 5.5 | A | 99.0 (96.5 to 100.0)% | 84 (77 to 87) | 30 (1 to 61) | 24 (1 to 50) | 63 (52 to 74) | 483.1 (435.8 to 592.4) | 353.5 (303.5 to 460.5) |
| 5.5 | C | 98.8 (95.2 to 99.9)% | 83 (77 to 86) | 30 (3 to 60) | 23 (2 to 52) | 26 (20 to 33) | 488.7 (405.6 to 577.2) | 379.5 (295.5 to 467.7) |
| 6 | A | 99.7 (97.1 to 100.0)% | 85 (76 to 88) | 37 (14 to 76) | 30 (13 to 66) | 66 (55 to 75) | 485.9 (402.4 to 569.3) | 353.8 (270.1 to 437.1) |
| 6 | C | 99.4 (96.9 to 100.0)% | 83 (78 to 88) | 38 (14 to 72) | 29 (11 to 62) | 27 (23 to 31) | 494.1 (425.1 to 584.4) | 384.6 (314.9 to 475.2) |
| 8 | A | 100.0 (99.2 to 100.0)% | 84 (79 to 89) | 82 (61 to 101) | 65 (47 to 89) | 64 (53 to 71) | 490.6 (458.5 to 579.9) | 358.9 (326.2 to 447.6) |
| 8 | C | 100.0 (98.9 to 100.0)% | 84 (79 to 91) | 82 (61 to 100) | 64 (44 to 88) | 29 (23 to 34) | 491.5 (424.2 to 599.2) | 381.3 (314.0 to 489.2) |
| 10 | A | 100.0 (100.0 to 100.0)% | 82 (77 to 89) | 122 (98 to 148) | 100 (81 to 124) | 62 (53 to 70) | 501.9 (428.3 to 575.4) | 369.6 (296.0 to 443.1) |
| 10 | C | 100.0 (99.8 to 100.0)% | 82 (78 to 90) | 121 (99 to 145) | 94 (78 to 119) | 30 (24 to 36) | 484.7 (397.7 to 567.5) | 374.5 (287.4 to 457.3) |
| 14 | A | 100.0 (100.0 to 100.0)% | 81 (78 to 87) | 204 (187 to 231) | 167 (150 to 194) | 63 (53 to 69) | 463.1 (426.5 to 553.0) | 330.8 (294.2 to 420.7) |
| 14 | C | 100.0 (100.0 to 100.0)% | 83 (80 to 88) | 204 (185 to 230) | 160 (143 to 187) | 30 (20 to 37) | 488.0 (408.6 to 569.4) | 377.8 (298.4 to 459.2) |

## Paired difference C minus A at default money settings

| rate/day | margin (M IDR) | diverted | BPJS diverted | occupancy (points) |
|---|---|---|---|---|
| 1 | 7.3 (4.9 to 12.4) | 0 (0 to 0) | 0 (0 to 0) | 0.0 (-0.0 to 0.0) |
| 2 | 13.9 (10.0 to 19.0) | 0 (0 to 0) | 0 (0 to 0) | 0.0 (-0.0 to 0.0) |
| 3 | 17.1 (8.7 to 22.4) | 0 (0 to 1) | 0 (-2 to 1) | -0.0 (-1.6 to 0.5) |
| 4 | 17.0 (4.5 to 32.6) | 0 (-1 to 2) | -1 (-4 to 1) | -0.2 (-1.6 to 0.3) |
| 4.5 | 16.7 (1.9 to 31.2) | 0 (-2 to 2) | -1 (-4 to 2) | -0.6 (-3.5 to 0.4) |
| 5 | 16.0 (-7.3 to 62.7) | 1 (-1 to 2) | -1 (-6 to 1) | -0.4 (-1.4 to 1.2) |
| 5.5 | 17.9 (-8.0 to 45.1) | 1 (-2 to 3) | -1 (-5 to 2) | -0.4 (-1.4 to 0.8) |
| 6 | 26.0 (-16.3 to 62.4) | 0 (-4 to 3) | -2 (-6 to 1) | -0.2 (-1.8 to 0.7) |
| 8 | 23.0 (-41.8 to 50.9) | 0 (-2 to 4) | -3 (-8 to 4) | -0.0 (-0.3 to 0.1) |
| 10 | 9.1 (-16.9 to 65.0) | 0 (-3 to 3) | -4 (-9 to 0) | 0.0 (-0.2 to 0.0) |
| 14 | 25.2 (-10.5 to 80.1) | -1 (-3 to 2) | -7 (-13 to 0) | 0.0 (-0.0 to 0.0) |

With few seeds and a few dozen arrivals per run, lean on the min-to-max range, not on the median.

## Sensitivity: does the sign of the margin difference survive the unsourced inputs?

Cell = median paired margin difference C minus A in M IDR; * = seeds disagree on the sign. Rows are money settings recomputed from the same runs.

| setting | rate 1 | rate 2 | rate 3 | rate 4 | rate 4.5 | rate 5 | rate 5.5 | rate 6 | rate 8 | rate 10 | rate 14 | break-even rate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| cost 0.4 x list / non-room cost 0M / non-room rev 0M / absorb | 4.8 | 8.7 | 11.0 | 9.9* | 9.2* | 8.9* | 10.3* | 18.7* | 15.6* | 1.7* | 17.8* | none in range |
| cost 0.4 x list / non-room cost 0M / non-room rev 1M / absorb | 4.8 | 8.7 | 11.0* | 9.9* | 8.1* | 8.4* | 7.2* | 17.5* | 15.6* | 0.2* | 15.3* | none in range |
| cost 0.4 x list / non-room cost 1M / non-room rev 0M / absorb | 4.8 | 8.7 | 11.0 | 10.2* | 10.2* | 10.2* | 11.8* | 19.0* | 15.1* | 2.7* | 17.3* | none in range |
| cost 0.4 x list / non-room cost 1M / non-room rev 1M / absorb | 4.8 | 8.7 | 11.0* | 10.2* | 9.0* | 9.2* | 8.2* | 17.5* | 15.1* | 1.2* | 14.5* | none in range |
| cost 0.4 x list / non-room cost 3M / non-room rev 0M / absorb | 4.8 | 8.7 | 11.0 | 11.3* | 12.2* | 11.7* | 14.7* | 19.0* | 14.1* | 4.2* | 12.5* | none in range |
| cost 0.4 x list / non-room cost 3M / non-room rev 1M / absorb | 4.8 | 8.7 | 11.0* | 11.0* | 11.0* | 10.7* | 11.2* | 17.5* | 13.8* | 1.7* | 9.5* | none in range |
| cost 0.6 x list / non-room cost 0M / non-room rev 0M / absorb | 7.3 | 13.9 | 17.1 | 17.0 | 16.7 | 16.0* | 17.9* | 26.0* | 23.0* | 9.1* | 25.2* | none in range |
| cost 0.6 x list / non-room cost 0M / non-room rev 1M / absorb | 7.3 | 13.9 | 17.1 | 17.0 | 15.6* | 15.5* | 14.5* | 24.6* | 23.0* | 7.6* | 22.7* | none in range |
| cost 0.6 x list / non-room cost 1M / non-room rev 0M / absorb | 7.3 | 13.9 | 17.1 | 17.4 | 17.7 | 17.3* | 19.4* | 26.1* | 22.5* | 10.1* | 24.7* | none in range |
| cost 0.6 x list / non-room cost 1M / non-room rev 1M / absorb | 7.3 | 13.9 | 17.1 | 17.4 | 16.2* | 16.3* | 15.5* | 24.6* | 22.5* | 8.6* | 21.8* | none in range |
| cost 0.6 x list / non-room cost 3M / non-room rev 0M / absorb | 7.3 | 13.9 | 17.1 | 18.0* | 19.7* | 18.9* | 21.8* | 26.1* | 21.5* | 11.5* | 19.8* | none in range |
| cost 0.6 x list / non-room cost 3M / non-room rev 1M / absorb | 7.3 | 13.9 | 17.1 | 17.6* | 18.5* | 18.0* | 18.5* | 24.6* | 21.2* | 9.0* | 16.8* | none in range |
| cost 0.8 x list / non-room cost 0M / non-room rev 0M / absorb | 9.9 | 19.0 | 23.1 | 24.0 | 24.1 | 23.2* | 25.4* | 33.2* | 30.3* | 16.5* | 32.5* | none in range |
| cost 0.8 x list / non-room cost 0M / non-room rev 1M / absorb | 9.9 | 19.0 | 23.1 | 24.0 | 23.2 | 22.7 | 21.8 | 31.7* | 30.3* | 15.0* | 30.0* | none in range |
| cost 0.8 x list / non-room cost 1M / non-room rev 0M / absorb | 9.9 | 19.0 | 23.1 | 24.4 | 25.1 | 24.4* | 26.9 | 33.2* | 29.8* | 17.4* | 32.0* | none in range |
| cost 0.8 x list / non-room cost 1M / non-room rev 1M / absorb | 9.9 | 19.0 | 23.1 | 24.4 | 23.7 | 23.4 | 23.0 | 31.7* | 29.8* | 15.9* | 29.2* | none in range |
| cost 0.8 x list / non-room cost 3M / non-room rev 0M / absorb | 9.9 | 19.0 | 23.2 | 24.9 | 27.1 | 26.0* | 28.9 | 33.2* | 28.8* | 18.9* | 27.2* | none in range |
| cost 0.8 x list / non-room cost 3M / non-room rev 1M / absorb | 9.9 | 19.0 | 23.2 | 24.5 | 26.3 | 25.3 | 26.0 | 31.7* | 28.5* | 16.4* | 24.2* | none in range |
| cost flat 250k / non-room cost 0M / non-room rev 0M / absorb | 0.0 | -0.9 | -1.1* | -3.1* | -4.7* | -5.5* | -4.0* | 4.3* | 0.9* | -13.0* | 3.1* | 1.0/day |
| cost flat 250k / non-room cost 0M / non-room rev 1M / absorb | 0.0 | -0.9 | -1.1* | -3.1* | -5.4* | -6.0* | -7.3* | 3.1* | 0.9* | -14.5* | 0.6* | 1.0/day |
| cost flat 250k / non-room cost 1M / non-room rev 0M / absorb | 0.0 | -0.9 | -1.1* | -2.7* | -3.7* | -4.2* | -2.5* | 4.6* | 0.4* | -12.0* | 2.6* | 1.0/day |
| cost flat 250k / non-room cost 1M / non-room rev 1M / absorb | 0.0 | -0.9 | -1.1* | -2.7* | -4.4* | -5.2* | -6.3* | 3.1* | 0.4* | -13.5* | -0.2* | 1.0/day |
| cost flat 250k / non-room cost 3M / non-room rev 0M / absorb | 0.0 | -0.9 | -1.1* | -2.2* | -1.7* | -2.7* | 0.3* | 4.6* | -0.6* | -10.5* | -2.2* | 1.0/day |
| cost flat 250k / non-room cost 3M / non-room rev 1M / absorb | 0.0 | -0.9 | -1.1* | -2.3* | -2.4* | -3.5* | -3.5* | 3.1* | -0.9* | -13.0* | -5.2* | 1.0/day |
| cost flat 350k / non-room cost 0M / non-room rev 0M / absorb | 0.0 | -0.9 | -1.1* | -2.6* | -4.3* | -5.6* | -3.8* | 4.3* | 0.9* | -12.9* | 3.1* | 1.0/day |
| cost flat 350k / non-room cost 0M / non-room rev 1M / absorb | 0.0 | -0.9 | -1.1* | -2.6* | -4.9* | -6.1* | -7.3* | 3.0* | 0.9* | -14.4* | 0.6* | 1.0/day |
| cost flat 350k / non-room cost 1M / non-room rev 0M / absorb | 0.0 | -0.9 | -1.1* | -2.5* | -3.3* | -4.4* | -2.3* | 4.5* | 0.4* | -11.9* | 2.6* | 1.0/day |
| cost flat 350k / non-room cost 1M / non-room rev 1M / absorb | 0.0 | -0.9 | -1.1* | -2.5* | -3.9* | -5.4* | -6.3* | 3.0* | 0.4* | -13.4* | -0.2* | 1.0/day |
| cost flat 350k / non-room cost 3M / non-room rev 0M / absorb | 0.0 | -0.9 | -1.1* | -2.0* | -1.3* | -2.8* | 0.4* | 4.5* | -0.6* | -10.5* | -2.2* | 1.0/day |
| cost flat 350k / non-room cost 3M / non-room rev 1M / absorb | 0.0 | -0.9 | -1.1* | -2.1* | -1.9* | -3.4* | -3.3* | 3.0* | -0.9* | -13.0* | -5.2* | 1.0/day |

**Reading:** hospital-absorbs: 12 of 30 settings cross zero, 0 materially (above +5M and below -5M IDR in different rates). Sign set seen across all cells: C better, tie, A better (positive = C better). Pay-difference rows are not run for rule-aware routing (a forced upgrade costs the member nothing).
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
| 1 | 0 | 0.3 (0.2 to 0.6) | 608 (357 to 912) | 226 to 1216 |
| 2 | 0 | 0.7 (0.5 to 0.9) | 389 (285 to 539) | 151 to 778 |
| 3 | 0 | 0.8 (0.4 to 1.1) | 410 (312 to 801) | 167 to 819 |
| 4 | 0 | 0.8 (0.2 to 1.6) | 466 (243 to 1752) | 193 to 933 |
| 4.5 | 0 | 0.8 (0.1 to 1.5) | 490 (261 to 4267) | 203 to 978 |
| 5 | 0 | 0.8 (-0.3 to 3.0) | 529 (135 to never); never in 2 of 20 seeds | 220 to 1057 |
| 5.5 | 0 | 0.9 (-0.4 to 2.1) | 473 (187 to never); never in 3 of 20 seeds | 197 to 946 |
| 6 | 0 | 1.2 (-0.8 to 3.0) | 326 (136 to never); never in 4 of 20 seeds | 136 to 651 |
| 8 | 0 | 1.1 (-2.0 to 2.4) | 372 (168 to never); never in 3 of 20 seeds | 155 to 743 |
| 10 | 0 | 0.4 (-0.8 to 3.1) | 960 (134 to never); never in 5 of 20 seeds | 401 to 1918 |
| 14 | 0 | 1.2 (-0.5 to 3.8) | 322 (101 to never); never in 2 of 20 seeds | 134 to 645 |

## Not covered
- Break-even results hold only for the stated placeholders; the fixed cost per bed-day, refit cost and downtime have no source, and the arrival grid is coarse (the crossing sits inside one bracket).
- Real tariffs, real costs, real BPJS entitlement; only the engine's tables and placeholder inputs above.
- Under the pay-difference rule, A's lead comes from every spilled-up BPJS patient paying the difference in a ward that has no Kelas 3.
- Break-even rates printed above come from a median crossing; where seeds disagree on the sign around the crossing (marked *), treat it as no reliable crossing.
- Refit cost and downtime during the conversion (supported by the engine, set to zero here).
- Anything outside this ward: referrals, ICU, the wider hospital's specialty mix.
