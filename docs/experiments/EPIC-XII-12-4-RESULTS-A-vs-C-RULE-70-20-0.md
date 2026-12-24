# Epic XII 12.4 sensitivity: bed-matched comparison (same capacity) - RULE-AWARE ROUTING (BPJS tier mix K3/K2/K1 = 70/20/0, Kelas 1 reserved for the K1 tier)

> **SCENARIO AND SENSITIVITY OUTPUT, NOT A FORECAST.** The model is not validated against any real hospital. Read the assumptions below before any number.

## Reading of the example
- **A:** 10 Kelas 2 rooms x 2 beds = 20 Kelas 2 beds.
- **C (bed-matched):** 10 Kelas 2 beds + 10 Kelas 3 beds, the same capacity as A. Only the class mix differs from A. (Not the owner's example; a sensitivity run.)
- Each layout is a standalone general ward; the rest of the hospital is not simulated.
- 28 simulated days per run, the first 7 dropped as warm-up; 20 seeds (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20); arrival rates 1, 2, 3, 4, 4.5, 5, 5.5, 6, 8, 10, 14 per day. With about 5-day stays, beds demanded is about 5 x the rate (A has 20 beds, B has 50).
- Same demand in both layouts, paired by seed and rate (checked: arrival digests are identical). Deltas are C minus A.
- Routing: RULE-AWARE. BPJS Kesehatan members are split by entitlement tier, K3 (PBI included) / K2 / K1 = 70/20/0 as relative weights (**UNSOURCED placeholder mix**; tier = zero-rng hash of the patient id). Each tier uses its own class first and is moved ONE class up when its class is full (K3 to K2, K2 to K1, K1 stays in K1, no VIP), the hospital absorbs the cost. Voluntary upgrade is out of scope. Other payers follow DEFAULT_ROUTING. The rules come from secondary sources (news), not primary text. No layout has Kelas 1 beds, so the K1 tier (a share of BPJS Kesehatan demand) is placed nowhere and is diverted in every layout: it removes demand equally from A, B and C. In layout A (no Kelas 3) the K3 tier is placed in K2 as a forced upgrade.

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
| 1 | A | 26.0 (15.1 to 35.6)% | 23 (12 to 30) | 0 (0 to 0) | 0 (0 to 0) | 14 (8 to 23) | 115.9 (59.7 to 188.8) | 84.9 (39.7 to 142.7) |
| 1 | C | 26.0 (15.1 to 35.6)% | 23 (12 to 30) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 115.8 (58.5 to 187.8) | 92.6 (44.1 to 152.2) |
| 2 | A | 47.0 (33.2 to 73.6)% | 42 (28 to 66) | 0 (0 to 0) | 0 (0 to 0) | 28 (18 to 47) | 213.0 (161.4 to 361.0) | 151.1 (106.3 to 263.5) |
| 2 | C | 47.0 (33.2 to 73.6)% | 42 (28 to 66) | 0 (0 to 0) | 0 (0 to 0) | 1 (0 to 11) | 211.1 (160.8 to 361.0) | 162.7 (118.5 to 281.9) |
| 3 | A | 73.1 (54.3 to 87.1)% | 62 (46 to 76) | 0 (0 to 6) | 0 (0 to 5) | 41 (27 to 52) | 344.4 (278.3 to 469.8) | 256.0 (180.4 to 358.4) |
| 3 | C | 72.7 (54.3 to 87.2)% | 61 (46 to 77) | 1 (0 to 6) | 1 (0 to 3) | 9 (0 to 19) | 342.0 (277.2 to 451.8) | 265.7 (196.9 to 360.6) |
| 4 | A | 90.1 (71.1 to 97.9)% | 75 (64 to 85) | 7 (0 to 28) | 5 (0 to 25) | 50 (41 to 67) | 433.1 (366.8 to 523.4) | 318.2 (247.6 to 400.1) |
| 4 | C | 88.3 (71.1 to 97.8)% | 75 (64 to 83) | 7 (0 to 27) | 6 (0 to 22) | 14 (6 to 26) | 414.7 (364.6 to 504.7) | 321.4 (265.6 to 407.6) |
| 4.5 | A | 94.7 (76.9 to 99.8)% | 81 (71 to 85) | 12 (0 to 38) | 11 (0 to 33) | 54 (43 to 64) | 454.1 (395.2 to 581.0) | 332.9 (277.9 to 450.8) |
| 4.5 | C | 93.7 (76.1 to 99.3)% | 80 (70 to 84) | 13 (0 to 37) | 9 (0 to 33) | 16 (5 to 25) | 446.5 (367.3 to 558.0) | 345.3 (271.7 to 452.5) |
| 5 | A | 98.4 (87.1 to 100.0)% | 83 (77 to 87) | 20 (0 to 48) | 17 (0 to 40) | 56 (46 to 64) | 484.9 (420.3 to 583.9) | 354.4 (288.0 to 452.1) |
| 5 | C | 97.0 (84.3 to 99.2)% | 82 (74 to 87) | 22 (2 to 48) | 15 (2 to 39) | 20 (9 to 26) | 472.5 (421.8 to 567.5) | 370.4 (312.6 to 460.0) |
| 5.5 | A | 99.0 (96.5 to 100.0)% | 84 (77 to 87) | 30 (1 to 61) | 24 (1 to 50) | 56 (49 to 67) | 483.1 (435.8 to 592.4) | 353.5 (303.5 to 460.5) |
| 5.5 | C | 98.1 (92.1 to 99.9)% | 84 (75 to 88) | 30 (5 to 59) | 23 (4 to 51) | 21 (11 to 28) | 484.8 (403.9 to 565.4) | 376.7 (293.9 to 457.6) |
| 6 | A | 99.7 (97.1 to 100.0)% | 85 (76 to 88) | 37 (14 to 76) | 30 (13 to 66) | 57 (48 to 69) | 485.9 (402.4 to 569.3) | 353.8 (270.1 to 437.1) |
| 6 | C | 98.7 (96.2 to 100.0)% | 84 (79 to 89) | 37 (15 to 71) | 28 (14 to 61) | 22 (15 to 27) | 494.3 (410.8 to 575.0) | 385.0 (303.5 to 466.3) |
| 8 | A | 100.0 (99.2 to 100.0)% | 84 (79 to 89) | 82 (61 to 101) | 65 (47 to 89) | 57 (48 to 65) | 490.6 (458.5 to 579.9) | 358.9 (326.2 to 447.6) |
| 8 | C | 99.9 (98.4 to 100.0)% | 84 (79 to 88) | 81 (59 to 99) | 63 (45 to 86) | 24 (16 to 31) | 485.1 (412.5 to 568.4) | 375.0 (302.3 to 458.3) |
| 10 | A | 100.0 (100.0 to 100.0)% | 82 (77 to 89) | 122 (98 to 148) | 100 (81 to 124) | 54 (48 to 64) | 501.9 (428.3 to 575.4) | 369.6 (296.0 to 443.1) |
| 10 | C | 100.0 (99.7 to 100.0)% | 83 (78 to 88) | 120 (95 to 146) | 96 (77 to 119) | 24 (20 to 31) | 494.5 (386.9 to 557.6) | 384.3 (276.7 to 447.4) |
| 14 | A | 100.0 (100.0 to 100.0)% | 81 (78 to 87) | 204 (187 to 231) | 167 (150 to 194) | 56 (45 to 59) | 463.1 (426.5 to 553.0) | 330.8 (294.2 to 420.7) |
| 14 | C | 100.0 (100.0 to 100.0)% | 83 (80 to 87) | 203 (187 to 230) | 161 (146 to 191) | 26 (18 to 31) | 487.8 (416.1 to 554.1) | 377.5 (305.8 to 443.9) |

## Paired difference C minus A at default money settings

| rate/day | margin (M IDR) | diverted | BPJS diverted | occupancy (points) |
|---|---|---|---|---|
| 1 | 6.6 (4.3 to 11.4) | 0 (0 to 0) | 0 (0 to 0) | 0.0 (-0.0 to 0.0) |
| 2 | 12.4 (9.0 to 18.4) | 0 (0 to 0) | 0 (0 to 0) | 0.0 (-0.0 to 0.0) |
| 3 | 15.3 (-5.3 to 19.5) | 0 (0 to 2) | 0 (-2 to 2) | -0.0 (-3.0 to 0.2) |
| 4 | 14.7 (-23.3 to 22.8) | 1 (-1 to 5) | 0 (-3 to 2) | -0.4 (-6.0 to 0.7) |
| 4.5 | 17.1 (-6.2 to 36.1) | 1 (-1 to 3) | -1 (-3 to 3) | -0.9 (-3.5 to 0.9) |
| 5 | 11.0 (-25.8 to 54.4) | 2 (-2 to 4) | -1 (-7 to 2) | -1.2 (-2.8 to 1.2) |
| 5.5 | 11.2 (-9.6 to 47.6) | 1 (-4 to 4) | -2 (-6 to 3) | -0.8 (-4.4 to 0.4) |
| 6 | 29.4 (-9.9 to 66.4) | 1 (-5 to 4) | -2 (-7 to 4) | -0.4 (-1.9 to 0.3) |
| 8 | 12.9 (-36.8 to 68.1) | 0 (-3 to 2) | -2 (-10 to 4) | -0.1 (-0.8 to 0.0) |
| 10 | 12.4 (-29.7 to 71.3) | -1 (-4 to 3) | -4 (-12 to 2) | 0.0 (-0.3 to 0.0) |
| 14 | 21.5 (-24.8 to 78.1) | -1 (-3 to 4) | -4 (-9 to 0) | 0.0 (-0.0 to 0.0) |

With few seeds and a few dozen arrivals per run, lean on the min-to-max range, not on the median.

## Sensitivity: does the sign of the margin difference survive the unsourced inputs?

Cell = median paired margin difference C minus A in M IDR; * = seeds disagree on the sign. Rows are money settings recomputed from the same runs.

| setting | rate 1 | rate 2 | rate 3 | rate 4 | rate 4.5 | rate 5 | rate 5.5 | rate 6 | rate 8 | rate 10 | rate 14 | break-even rate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| cost 0.4 x list / non-room cost 0M / non-room rev 0M / absorb | 4.4 | 8.0 | 9.4* | 7.5* | 9.7* | 3.1* | 3.8* | 21.8* | 5.5* | 5.1* | 14.1* | none in range |
| cost 0.4 x list / non-room cost 0M / non-room rev 1M / absorb | 4.4 | 8.0 | 9.4* | 7.5* | 9.4* | 2.3* | 2.2* | 18.8* | 5.5* | 2.2* | 13.1* | none in range |
| cost 0.4 x list / non-room cost 1M / non-room rev 0M / absorb | 4.4 | 8.0 | 9.9* | 8.5* | 11.3* | 4.6* | 5.4* | 22.3* | 6.2* | 2.2* | 12.1* | none in range |
| cost 0.4 x list / non-room cost 1M / non-room rev 1M / absorb | 4.4 | 8.0 | 9.9* | 8.5* | 10.9* | 2.8* | 4.2* | 19.3* | 6.4* | 0.5* | 11.1* | none in range |
| cost 0.4 x list / non-room cost 3M / non-room rev 0M / absorb | 4.4 | 8.0 | 10.1* | 10.4* | 14.5* | 5.3* | 11.4* | 24.1* | 8.9* | 3.4* | 10.2* | none in range |
| cost 0.4 x list / non-room cost 3M / non-room rev 1M / absorb | 4.4 | 8.0 | 10.1* | 10.0* | 13.4* | 5.6* | 9.9* | 22.0* | 10.4* | 2.2* | 9.2* | none in range |
| cost 0.6 x list / non-room cost 0M / non-room rev 0M / absorb | 6.6 | 12.4 | 15.3* | 14.7* | 17.1* | 11.0* | 11.2* | 29.4* | 12.9* | 12.4* | 21.5* | none in range |
| cost 0.6 x list / non-room cost 0M / non-room rev 1M / absorb | 6.6 | 12.4 | 15.3* | 14.7* | 16.6* | 10.0* | 9.8* | 26.4* | 12.9* | 9.5* | 20.5* | none in range |
| cost 0.6 x list / non-room cost 1M / non-room rev 0M / absorb | 6.6 | 12.4 | 15.4* | 15.8* | 19.1* | 12.5* | 13.4* | 29.9* | 13.6* | 9.5* | 19.5* | none in range |
| cost 0.6 x list / non-room cost 1M / non-room rev 1M / absorb | 6.6 | 12.4 | 15.4* | 15.8* | 18.1* | 10.5* | 11.9* | 26.9* | 13.8* | 7.8* | 18.5* | none in range |
| cost 0.6 x list / non-room cost 3M / non-room rev 0M / absorb | 6.6 | 12.4 | 15.9 | 16.7* | 22.0* | 12.8* | 19.4* | 31.8* | 16.3* | 10.8* | 17.5* | none in range |
| cost 0.6 x list / non-room cost 3M / non-room rev 1M / absorb | 6.6 | 12.4 | 15.9 | 16.8* | 20.9 | 13.2* | 17.9* | 29.7* | 17.8* | 9.6* | 16.5* | none in range |
| cost 0.8 x list / non-room cost 0M / non-room rev 0M / absorb | 9.0 | 16.8 | 20.9 | 21.8* | 25.0 | 18.9* | 18.6* | 37.0* | 20.3* | 19.8* | 28.8* | none in range |
| cost 0.8 x list / non-room cost 0M / non-room rev 1M / absorb | 9.0 | 16.8 | 20.9 | 21.5* | 23.7 | 17.6* | 17.4* | 34.0* | 20.3* | 16.9* | 27.8* | none in range |
| cost 0.8 x list / non-room cost 1M / non-room rev 0M / absorb | 9.0 | 16.8 | 21.0 | 22.3* | 27.0 | 20.4* | 21.4* | 37.5* | 21.0* | 16.9* | 26.8* | none in range |
| cost 0.8 x list / non-room cost 1M / non-room rev 1M / absorb | 9.0 | 16.8 | 21.0 | 22.2* | 25.9 | 18.1* | 19.9 | 34.5* | 21.2* | 15.2* | 25.8* | none in range |
| cost 0.8 x list / non-room cost 3M / non-room rev 0M / absorb | 9.0 | 16.8 | 21.6 | 23.4* | 29.5 | 20.3* | 27.2 | 39.6* | 23.7* | 18.2* | 24.9* | none in range |
| cost 0.8 x list / non-room cost 3M / non-room rev 1M / absorb | 9.0 | 16.8 | 21.6 | 23.4* | 28.1 | 21.1* | 25.9 | 37.4* | 25.2* | 16.9* | 23.9* | none in range |
| cost flat 250k / non-room cost 0M / non-room rev 0M / absorb | 0.0 | -0.9 | -1.6 | -5.2* | -2.5* | -10.5* | -10.5* | 7.7* | -9.2* | -9.6* | -0.6* | 1.0/day |
| cost flat 250k / non-room cost 0M / non-room rev 1M / absorb | 0.0 | -0.9 | -1.6 | -5.3* | -2.7* | -11.8* | -11.9* | 4.7* | -9.2* | -12.5* | -1.6* | 1.0/day |
| cost flat 250k / non-room cost 1M / non-room rev 0M / absorb | 0.0 | -0.9 | -1.2 | -4.3* | -1.3* | -9.0* | -7.8* | 8.2* | -8.4* | -12.5* | -2.6* | 1.0/day |
| cost flat 250k / non-room cost 1M / non-room rev 1M / absorb | 0.0 | -0.9 | -1.2 | -4.3* | -1.2* | -11.3* | -9.3* | 5.2* | -8.3* | -14.2* | -3.6* | 1.0/day |
| cost flat 250k / non-room cost 3M / non-room rev 0M / absorb | 0.0 | -0.9 | -1.1* | -2.3* | 1.4* | -7.6* | -1.9* | 10.2* | -5.8* | -11.2* | -4.5* | 1.0/day |
| cost flat 250k / non-room cost 3M / non-room rev 1M / absorb | 0.0 | -0.9 | -1.1* | -2.3* | 1.1* | -7.5* | -3.3* | 8.1* | -4.3* | -12.5* | -5.5* | 1.0/day |
| cost flat 350k / non-room cost 0M / non-room rev 0M / absorb | 0.0 | -0.9 | -1.4 | -4.3* | -1.9* | -9.6* | -9.6* | 8.2* | -9.2* | -9.6* | -0.6* | 1.0/day |
| cost flat 350k / non-room cost 0M / non-room rev 1M / absorb | 0.0 | -0.9 | -1.4 | -4.7* | -1.9* | -11.3* | -11.1* | 5.2* | -9.2* | -12.5* | -1.6* | 1.0/day |
| cost flat 350k / non-room cost 1M / non-room rev 0M / absorb | 0.0 | -0.9 | -1.2 | -3.9* | -0.5* | -8.2* | -6.6* | 8.7* | -8.4* | -12.5* | -2.6* | 1.0/day |
| cost flat 350k / non-room cost 1M / non-room rev 1M / absorb | 0.0 | -0.9 | -1.2 | -3.9* | -0.4* | -10.5* | -8.1* | 5.7* | -8.2* | -14.2* | -3.6* | 1.0/day |
| cost flat 350k / non-room cost 3M / non-room rev 0M / absorb | 0.0 | -0.9 | -1.1* | -2.4* | 1.9* | -6.8* | -1.7* | 10.8* | -5.7* | -11.1* | -4.5* | 1.0/day |
| cost flat 350k / non-room cost 3M / non-room rev 1M / absorb | 0.0 | -0.9 | -1.1* | -2.4* | 1.6* | -6.8* | -2.7* | 8.8* | -4.2* | -12.4* | -5.5* | 1.0/day |

**Reading:** hospital-absorbs: 12 of 30 settings cross zero, 11 materially (above +5M and below -5M IDR in different rates). Sign set seen across all cells: C better, tie, A better (positive = C better). Pay-difference rows are not run for rule-aware routing (a forced upgrade costs the member nothing).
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
| 1 | 0 | 0.3 (0.2 to 0.5) | 671 (387 to 1030) | 249 to 1341 |
| 2 | 0 | 0.6 (0.4 to 0.9) | 435 (294 to 602) | 169 to 871 |
| 3 | 0 | 0.7 (-0.3 to 0.9) | 458 (358 to never); never in 1 of 20 seeds | 186 to 917 |
| 4 | 0 | 0.7 (-1.1 to 1.1) | 540 (348 to never); never in 1 of 20 seeds | 223 to 1077 |
| 4.5 | 0 | 0.8 (-0.3 to 1.7) | 475 (226 to never); never in 2 of 20 seeds | 197 to 950 |
| 5 | 0 | 0.5 (-1.2 to 2.6) | 834 (156 to never); never in 5 of 20 seeds | 321 to 1538 |
| 5.5 | 0 | 0.5 (-0.5 to 2.3) | 764 (177 to never); never in 3 of 20 seeds | 315 to 1510 |
| 6 | 0 | 1.4 (-0.5 to 3.2) | 287 (127 to never); never in 3 of 20 seeds | 120 to 575 |
| 8 | 0 | 0.6 (-1.8 to 3.2) | 662 (125 to never); never in 3 of 20 seeds | 276 to 1325 |
| 10 | 0 | 0.6 (-1.4 to 3.4) | 700 (122 to never); never in 4 of 20 seeds | 292 to 1398 |
| 14 | 0 | 1.0 (-1.2 to 3.7) | 378 (104 to never); never in 5 of 20 seeds | 157 to 755 |

## Not covered
- Break-even results hold only for the stated placeholders; the fixed cost per bed-day, refit cost and downtime have no source, and the arrival grid is coarse (the crossing sits inside one bracket).
- Real tariffs, real costs, real BPJS entitlement; only the engine's tables and placeholder inputs above.
- Under the pay-difference rule, A's lead comes from every spilled-up BPJS patient paying the difference in a ward that has no Kelas 3.
- Break-even rates printed above come from a median crossing; where seeds disagree on the sign around the crossing (marked *), treat it as no reliable crossing.
- Refit cost and downtime during the conversion (supported by the engine, set to zero here).
- Anything outside this ward: referrals, ICU, the wider hospital's specialty mix.
