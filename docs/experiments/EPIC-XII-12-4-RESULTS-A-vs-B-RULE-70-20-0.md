# Epic XII 12.4: Kelas 2 vs Kelas 2 + Kelas 3 layout comparison (as in the example) - RULE-AWARE ROUTING (BPJS tier mix K3/K2/K1 = 70/20/0, Kelas 1 reserved for the K1 tier)

> **SCENARIO AND SENSITIVITY OUTPUT, NOT A FORECAST.** The model is not validated against any real hospital. Read the assumptions below before any number.

## Reading of the example
- **A:** 10 Kelas 2 rooms x 2 beds = 20 Kelas 2 beds.
- **B:** 5 Kelas 2 rooms x 2 + 10 Kelas 3 rooms x 4 = 10 Kelas 2 beds + 40 Kelas 3 beds. **B has 2.5 times A's Kelas 2/3 beds**, so this comparison mixes the class mix with extra capacity; the bed-matched variant (results for C) isolates the mix.
- Each layout is a standalone general ward; the rest of the hospital is not simulated.
- 28 simulated days per run, the first 7 dropped as warm-up; 20 seeds (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20); arrival rates 1, 2, 3, 4, 4.5, 5, 5.5, 6, 8, 10, 14 per day. With about 5-day stays, beds demanded is about 5 x the rate (A has 20 beds, B has 50).
- Same demand in both layouts, paired by seed and rate (checked: arrival digests are identical). Deltas are B minus A.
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
| 1 | B | 10.4 (6.0 to 14.2)% | 23 (12 to 30) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 115.8 (58.5 to 187.8) | 92.6 (44.1 to 152.2) |
| 2 | A | 47.0 (33.2 to 73.6)% | 42 (28 to 66) | 0 (0 to 0) | 0 (0 to 0) | 28 (18 to 47) | 213.0 (161.4 to 361.0) | 151.1 (106.3 to 263.5) |
| 2 | B | 18.8 (13.3 to 29.5)% | 42 (28 to 66) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 211.1 (160.8 to 361.0) | 163.5 (118.5 to 286.6) |
| 3 | A | 73.1 (54.3 to 87.1)% | 62 (46 to 76) | 0 (0 to 6) | 0 (0 to 5) | 41 (27 to 52) | 344.4 (278.3 to 469.8) | 256.0 (180.4 to 358.4) |
| 3 | B | 29.3 (21.7 to 38.0)% | 62 (46 to 83) | 0 (0 to 1) | 0 (0 to 1) | 0 (0 to 0) | 350.5 (276.4 to 471.5) | 277.8 (198.6 to 382.3) |
| 4 | A | 90.1 (71.1 to 97.9)% | 75 (64 to 85) | 7 (0 to 28) | 5 (0 to 25) | 50 (41 to 67) | 433.1 (366.8 to 523.4) | 318.2 (247.6 to 400.1) |
| 4 | B | 37.9 (28.5 to 50.9)% | 82 (64 to 109) | 0 (0 to 4) | 0 (0 to 3) | 0 (0 to 0) | 452.7 (381.0 to 566.5) | 358.1 (278.7 to 460.2) |
| 4.5 | A | 94.7 (76.9 to 99.8)% | 81 (71 to 85) | 12 (0 to 38) | 11 (0 to 33) | 54 (43 to 64) | 454.1 (395.2 to 581.0) | 332.9 (277.9 to 450.8) |
| 4.5 | B | 42.4 (31.2 to 56.3)% | 91 (70 to 118) | 1 (0 to 7) | 0 (0 to 4) | 0 (0 to 0) | 501.4 (453.5 to 612.1) | 388.5 (359.3 to 497.2) |
| 5 | A | 98.4 (87.1 to 100.0)% | 83 (77 to 87) | 20 (0 to 48) | 17 (0 to 40) | 56 (46 to 64) | 484.9 (420.3 to 583.9) | 354.4 (288.0 to 452.1) |
| 5 | B | 47.6 (35.5 to 61.8)% | 101 (76 to 128) | 2 (0 to 9) | 1 (0 to 5) | 0 (0 to 0) | 568.5 (485.4 to 693.9) | 449.1 (368.7 to 570.1) |
| 5.5 | A | 99.0 (96.5 to 100.0)% | 84 (77 to 87) | 30 (1 to 61) | 24 (1 to 50) | 56 (49 to 67) | 483.1 (435.8 to 592.4) | 353.5 (303.5 to 460.5) |
| 5.5 | B | 51.0 (39.9 to 65.0)% | 110 (83 to 134) | 4 (0 to 11) | 2 (0 to 6) | 0 (0 to 0) | 633.3 (553.7 to 727.5) | 502.5 (423.6 to 593.8) |
| 6 | A | 99.7 (97.1 to 100.0)% | 85 (76 to 88) | 37 (14 to 76) | 30 (13 to 66) | 57 (48 to 69) | 485.9 (402.4 to 569.3) | 353.8 (270.1 to 437.1) |
| 6 | B | 54.9 (45.6 to 69.0)% | 118 (94 to 144) | 5 (0 to 14) | 3 (0 to 7) | 0 (0 to 0) | 695.4 (613.4 to 811.6) | 546.0 (471.7 to 657.4) |
| 8 | A | 100.0 (99.2 to 100.0)% | 84 (79 to 89) | 82 (61 to 101) | 65 (47 to 89) | 57 (48 to 65) | 490.6 (458.5 to 579.9) | 358.9 (326.2 to 447.6) |
| 8 | B | 70.8 (63.0 to 82.4)% | 149 (133 to 173) | 14 (7 to 22) | 7 (3 to 15) | 0 (0 to 2) | 861.1 (740.2 to 974.9) | 682.0 (578.1 to 790.6) |
| 10 | A | 100.0 (100.0 to 100.0)% | 82 (77 to 89) | 122 (98 to 148) | 100 (81 to 124) | 54 (48 to 64) | 501.9 (428.3 to 575.4) | 369.6 (296.0 to 443.1) |
| 10 | B | 84.9 (75.6 to 92.2)% | 182 (158 to 195) | 27 (20 to 43) | 16 (10 to 30) | 1 (0 to 6) | 1023.7 (912.5 to 1154.1) | 810.2 (718.0 to 931.0) |
| 14 | A | 100.0 (100.0 to 100.0)% | 81 (78 to 87) | 204 (187 to 231) | 167 (150 to 194) | 56 (45 to 59) | 463.1 (426.5 to 553.0) | 330.8 (294.2 to 420.7) |
| 14 | B | 99.3 (95.4 to 100.0)% | 209 (202 to 214) | 80 (61 to 103) | 53 (31 to 74) | 11 (2 to 18) | 1206.0 (1102.4 to 1284.6) | 964.0 (865.6 to 1043.7) |

## Paired difference B minus A at default money settings

| rate/day | margin (M IDR) | diverted | BPJS diverted | occupancy (points) |
|---|---|---|---|---|
| 1 | 6.6 (4.3 to 11.4) | 0 (0 to 0) | 0 (0 to 0) | -15.6 (-21.3 to -9.1) |
| 2 | 12.9 (9.0 to 23.1) | 0 (0 to 0) | 0 (0 to 0) | -28.2 (-44.2 to -19.9) |
| 3 | 19.9 (3.0 to 60.6) | 0 (-6 to 1) | 0 (-5 to 1) | -43.7 (-50.0 to -32.6) |
| 4 | 30.7 (20.3 to 121.5) | -6 (-28 to 1) | -5 (-25 to 0) | -50.8 (-56.1 to -42.6) |
| 4.5 | 65.5 (23.3 to 174.1) | -10 (-36 to 0) | -10 (-33 to 0) | -51.9 (-56.1 to -43.5) |
| 5 | 99.9 (42.1 to 218.2) | -17 (-45 to 0) | -16 (-39 to 0) | -50.6 (-54.5 to -38.2) |
| 5.5 | 146.3 (72.2 to 225.9) | -25 (-53 to 0) | -21 (-44 to 0) | -47.9 (-56.6 to -35.0) |
| 6 | 175.3 (116.5 to 335.6) | -32 (-68 to -12) | -28 (-60 to -11) | -44.6 (-52.0 to -31.0) |
| 8 | 320.5 (215.3 to 434.9) | -65 (-89 to -50) | -57 (-82 to -41) | -29.2 (-37.0 to -17.6) |
| 10 | 443.1 (367.6 to 593.3) | -95 (-115 to -74) | -85 (-106 to -64) | -15.1 (-24.4 to -7.8) |
| 14 | 619.9 (525.3 to 728.9) | -127 (-135 to -118) | -119 (-124 to -109) | -0.7 (-4.6 to 0.0) |

With few seeds and a few dozen arrivals per run, lean on the min-to-max range, not on the median.

## Sensitivity: does the sign of the margin difference survive the unsourced inputs?

Cell = median paired margin difference B minus A in M IDR; * = seeds disagree on the sign. Rows are money settings recomputed from the same runs.

| setting | rate 1 | rate 2 | rate 3 | rate 4 | rate 4.5 | rate 5 | rate 5.5 | rate 6 | rate 8 | rate 10 | rate 14 | break-even rate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| cost 0.4 x list / non-room cost 0M / non-room rev 0M / absorb | 4.4 | 8.1 | 12.9* | 24.2 | 61.5 | 97.5 | 148.1 | 178.1 | 334.2 | 470.8 | 656.3 | none in range |
| cost 0.4 x list / non-room cost 0M / non-room rev 1M / absorb | 4.4 | 8.1 | 12.9* | 24.8 | 62.0 | 98.5 | 149.5 | 179.1 | 339.3 | 475.8 | 666.1 | none in range |
| cost 0.4 x list / non-room cost 1M / non-room rev 0M / absorb | 4.4 | 8.1 | 12.9* | 19.7 | 46.8 | 79.0 | 117.6 | 148.1 | 274.7 | 374.4 | 527.3 | none in range |
| cost 0.4 x list / non-room cost 1M / non-room rev 1M / absorb | 4.4 | 8.1 | 12.9* | 20.2 | 47.3 | 80.0 | 120.6 | 149.1 | 279.5 | 380.3 | 536.6 | none in range |
| cost 0.4 x list / non-room cost 3M / non-room rev 0M / absorb | 4.4 | 8.1 | 12.9* | 16.9* | 23.3* | 48.9* | 68.5* | 85.5 | 134.0 | 195.1 | 268.7 | none in range |
| cost 0.4 x list / non-room cost 3M / non-room rev 1M / absorb | 4.4 | 8.1 | 12.9* | 16.9* | 24.8* | 49.4* | 70.0* | 86.5 | 138.5 | 203.3 | 278.7 | none in range |
| cost 0.6 x list / non-room cost 0M / non-room rev 0M / absorb | 6.6 | 12.9 | 19.9 | 30.7 | 65.5 | 99.9 | 146.3 | 175.3 | 320.5 | 443.1 | 619.9 | none in range |
| cost 0.6 x list / non-room cost 0M / non-room rev 1M / absorb | 6.6 | 12.9 | 19.9 | 31.2 | 66.0 | 100.9 | 149.0 | 176.3 | 326.5 | 448.1 | 629.7 | none in range |
| cost 0.6 x list / non-room cost 1M / non-room rev 0M / absorb | 6.6 | 12.9 | 19.9 | 26.8 | 51.9 | 81.4 | 117.3 | 145.3 | 257.0 | 349.8 | 490.9 | none in range |
| cost 0.6 x list / non-room cost 1M / non-room rev 1M / absorb | 6.6 | 12.9 | 19.9 | 26.8 | 52.4 | 82.4 | 119.1 | 146.3 | 262.5 | 356.8 | 500.2 | none in range |
| cost 0.6 x list / non-room cost 3M / non-room rev 0M / absorb | 6.6 | 12.9 | 19.9 | 24.1* | 29.0 | 51.3* | 63.1* | 81.0 | 119.9 | 170.5 | 232.3 | none in range |
| cost 0.6 x list / non-room cost 3M / non-room rev 1M / absorb | 6.6 | 12.9 | 19.9 | 24.1* | 29.8 | 52.3* | 67.1* | 82.8 | 125.9 | 178.8 | 242.3 | none in range |
| cost 0.8 x list / non-room cost 0M / non-room rev 0M / absorb | 9.0 | 17.6 | 27.6 | 37.1 | 69.4 | 102.3 | 143.6 | 172.4 | 308.6 | 416.8 | 583.5 | none in range |
| cost 0.8 x list / non-room cost 0M / non-room rev 1M / absorb | 9.0 | 17.6 | 27.6 | 37.6 | 69.9 | 103.3 | 147.5 | 173.4 | 315.1 | 423.3 | 593.3 | none in range |
| cost 0.8 x list / non-room cost 1M / non-room rev 0M / absorb | 9.0 | 17.6 | 27.6 | 34.6 | 56.9 | 85.5 | 116.2 | 142.4 | 239.3 | 325.7 | 454.5 | none in range |
| cost 0.8 x list / non-room cost 1M / non-room rev 1M / absorb | 9.0 | 17.6 | 27.6 | 34.6 | 57.4 | 85.0 | 118.2 | 143.4 | 244.9 | 333.2 | 463.8 | none in range |
| cost 0.8 x list / non-room cost 3M / non-room rev 0M / absorb | 9.0 | 17.6 | 27.6 | 31.2* | 36.1 | 53.3* | 60.1* | 77.1 | 107.7 | 145.9 | 195.9 | none in range |
| cost 0.8 x list / non-room cost 3M / non-room rev 1M / absorb | 9.0 | 17.6 | 27.6 | 31.2* | 36.1 | 54.3* | 62.5* | 80.1 | 113.7 | 152.7 | 205.9 | none in range |
| cost flat 250k / non-room cost 0M / non-room rev 0M / absorb | 0.0 | -1.0 | -0.7* | 5.6* | 35.8* | 69.9 | 114.5 | 144.4 | 286.5 | 400.8 | 572.8 | 1.0/day |
| cost flat 250k / non-room cost 0M / non-room rev 1M / absorb | 0.0 | -1.0 | -0.7* | 6.1* | 36.3* | 70.9 | 117.5 | 145.4 | 293.0 | 406.5 | 582.7 | 1.0/day |
| cost flat 250k / non-room cost 1M / non-room rev 0M / absorb | 0.0 | -1.0 | -0.7* | 3.2* | 23.7* | 51.4 | 86.0 | 114.4 | 217.3 | 310.0 | 443.8 | 1.0/day |
| cost flat 250k / non-room cost 1M / non-room rev 1M / absorb | 0.0 | -1.0 | -0.7* | 3.2* | 24.2* | 52.4 | 88.0 | 115.4 | 222.8 | 317.0 | 453.2 | 1.0/day |
| cost flat 250k / non-room cost 3M / non-room rev 0M / absorb | 0.0 | -1.0 | -1.1* | -1.9* | 4.6* | 21.5* | 31.4* | 49.8* | 84.5 | 129.6 | 185.2 | 1.0/day |
| cost flat 250k / non-room cost 3M / non-room rev 1M / absorb | 0.0 | -1.0 | -1.1* | -1.9* | 4.8* | 22.1* | 33.7* | 51.5* | 90.5 | 137.2 | 195.2 | 1.0/day |
| cost flat 350k / non-room cost 0M / non-room rev 0M / absorb | 0.0 | -1.0 | -0.7* | 3.5* | 29.5* | 60.7 | 96.2 | 128.6 | 252.5 | 356.1 | 510.3 | 1.0/day |
| cost flat 350k / non-room cost 0M / non-room rev 1M / absorb | 0.0 | -1.0 | -0.7* | 3.8* | 30.0* | 61.7 | 100.7 | 129.6 | 258.0 | 362.6 | 520.1 | 1.0/day |
| cost flat 350k / non-room cost 1M / non-room rev 0M / absorb | 0.0 | -1.0 | -1.0* | 2.5* | 18.0* | 45.6* | 72.0* | 98.6 | 187.4 | 263.7 | 381.3 | 1.0/day |
| cost flat 350k / non-room cost 1M / non-room rev 1M / absorb | 0.0 | -1.0 | -1.0* | 2.5* | 19.0* | 45.1* | 74.0* | 99.6 | 193.9 | 271.3 | 390.6 | 1.0/day |
| cost flat 350k / non-room cost 3M / non-room rev 0M / absorb | 0.0 | -1.0 | -1.1* | -2.1* | 1.5* | 12.0* | 14.1* | 32.8* | 55.7* | 83.5* | 122.6 | 1.0/day |
| cost flat 350k / non-room cost 3M / non-room rev 1M / absorb | 0.0 | -1.0 | -1.1* | -2.1* | 2.0* | 12.0* | 17.5* | 35.8* | 61.7* | 91.2 | 132.6 | 1.0/day |

**Reading:** hospital-absorbs: 12 of 30 settings cross zero, 0 materially (above +5M and below -5M IDR in different rates). Sign set seen across all cells: B better, tie, A better (positive = B better). Pay-difference rows are not run for rule-aware routing (a forced upgrade costs the member nothing).
**Break-even at default settings:** no crossing in the tested range. Where a crossing exists, compare it with the occupancy columns above: A's occupancy near the crossing is the occupancy at which the two layouts earn the same.

## Break-even analysis (scenario and sensitivity)

Money settings are the defaults of this page; the **fixed cost per available bed-day F** (staffing, utilities and upkeep of beds that exist whether occupied or not) is UNSOURCED, varied here and zero in the tables above. 20 paired seeds; margin difference = B minus A; margin(F) = margin(0) - F x open bed-days.

### 1. Break-even fixed cost per available bed-day

F* = margin difference at F = 0 divided by the extra open bed-days of the variant. Above F* the variant earns less than the baseline at that arrival rate; a negative F* means the variant is already behind with free beds.

| rate/day | extra open bed-days | margin diff at F=0 (M IDR) | F* (k IDR per bed-day), median (min to max) |
|---|---|---|---|
| 1 | 630 | 6.6 (4.3 to 11.4) | 10 (7 to 18) |
| 2 | 630 | 12.9 (9.0 to 23.1) | 20 (14 to 37) |
| 3 | 630 | 19.9 (3.0 to 60.6) | 32 (5 to 96) |
| 4 | 630 | 30.7 (20.3 to 121.5) | 49 (32 to 193) |
| 4.5 | 630 | 65.5 (23.3 to 174.1) | 104 (37 to 276) |
| 5 | 630 | 99.9 (42.1 to 218.2) | 159 (67 to 346) |
| 5.5 | 630 | 146.3 (72.2 to 225.9) | 232 (115 to 359) |
| 6 | 630 | 175.3 (116.5 to 335.6) | 278 (185 to 533) |
| 8 | 630 | 320.5 (215.3 to 434.9) | 509 (342 to 690) |
| 10 | 630 | 443.1 (367.6 to 593.3) | 703 (584 to 942) |
| 14 | 630 | 619.9 (525.3 to 728.9) | 984 (834 to 1157) |

### 2. Break-even demand (arrivals per day where the two layouts earn the same margin)

Linear interpolation of the median paired margin difference between the tested rates. **Reliability rule:** reported as reliable only if the median curve has exactly one zero crossing and at least 80 percent of seeds have the median's sign at both bracketing rates; otherwise "no reliable crossing". The bootstrap resamples whole seeds (all rates together) 1000 times. The crossing falls inside one bracket of the rate grid, so read the rate to the grid's resolution only.

| F (k IDR per bed-day) | result | crossing (arrivals/day) | bracket | seeds agreeing at bracket | per-seed crossing min / median / max (n of seeds) | bootstrap 95% (share of resamples with one crossing) | occupancy at crossing: A / B | ahead below / above |
|---|---|---|---|---|---|---|---|---|
| 0 | **no reliable crossing**: no crossing in the tested range | - | - | - | - | - | - | B / B |
| 50 | **no reliable crossing**: seeds disagree at the bracketing rates (55% and 85% agree with the median sign, need 80%): no reliable crossing | 4.01 | 4 to 4.5 | 55% / 85% | 2.2 / 4.0 / 4.7 (20 of 20) | 3.19 to 4.21 (100%) | 90% / 38% | A / B |
| 100 | **no reliable crossing**: seeds disagree at the bracketing rates (70% and 55% agree with the median sign, need 80%): no reliable crossing | 4.46 | 4 to 4.5 | 70% / 55% | 3.0 / 4.4 / 5.3 (20 of 20) | 3.98 to 4.82 (100%) | 94% / 42% | A / B |
| 200 | **no reliable crossing**: seeds disagree at the bracketing rates (80% and 60% agree with the median sign, need 80%): no reliable crossing | 5.28 | 5 to 5.5 | 80% / 60% | 4.0 / 5.4 / 6.1 (20 of 20) | 5.07 to 5.75 (100%) | 99% / 50% | A / B |

### 3. Refit payback (days to recover the refit)

Payback = (refit cost + downtime loss) / daily margin gain of B over A, per seed at the arrival rate shown; "never" where the gain is zero or negative. **Refit cost and downtime are UNSOURCED placeholders** (refit cost 50, 150, 300M IDR; downtime 14, 30, 60 days). The downtime loss is arithmetic (beds converted x downtime days x A's contribution per open bed-day), not a simulated closure; converted beds = 10. Central case = 150M IDR and 30 days, at the median daily gain, with the range over seeds; the last column is the range over the whole placeholder grid at the median gain.

| rate/day | F (k IDR) | daily gain (M IDR), median (min to max) | payback central, median (min to max over seeds) | payback over placeholder grid (median gain) |
|---|---|---|---|---|
| 1 | 0 | 0.3 (0.2 to 0.5) | 671 (387 to 1030) | 249 to 1341 |
| 2 | 0 | 0.6 (0.4 to 1.1) | 420 (235 to 602) | 163 to 840 |
| 3 | 0 | 0.9 (0.1 to 2.9) | 352 (115 to 2321) | 143 to 704 |
| 4 | 0 | 1.5 (1.0 to 5.8) | 258 (65 to 390) | 107 to 517 |
| 4.5 | 0 | 3.1 (1.1 to 8.3) | 124 (47 to 350) | 52 to 249 |
| 5 | 0 | 4.8 (2.0 to 10.4) | 85 (39 to 201) | 35 to 169 |
| 5.5 | 0 | 7.0 (3.4 to 10.8) | 58 (37 to 117) | 24 to 116 |
| 6 | 0 | 8.3 (5.5 to 16.0) | 48 (25 to 73) | 20 to 97 |
| 8 | 0 | 15.3 (10.3 to 20.7) | 27 (20 to 40) | 11 to 53 |
| 10 | 0 | 21.1 (17.5 to 28.3) | 20 (15 to 24) | 8 to 39 |
| 14 | 0 | 29.5 (25.0 to 34.7) | 13 (11 to 15) | 5 to 26 |
| 1 | 100 | -2.7 (-2.8 to -2.5) | never (never to never); never in 20 of 20 seeds | never |
| 2 | 100 | -2.4 (-2.6 to -1.9) | never (never to never); never in 20 of 20 seeds | never |
| 3 | 100 | -2.1 (-2.9 to -0.1) | never (never to never); never in 20 of 20 seeds | never |
| 4 | 100 | -1.5 (-2.0 to 2.8) | never (136 to never); never in 14 of 20 seeds | never |
| 4.5 | 100 | 0.1 (-1.9 to 5.3) | 3309 (73 to never); never in 9 of 20 seeds | 1372 to 6612 |
| 5 | 100 | 1.8 (-1.0 to 7.4) | 229 (55 to never); never in 4 of 20 seeds | 96 to 459 |
| 5.5 | 100 | 4.0 (0.4 to 7.8) | 101 (52 to 921) | 42 to 203 |
| 6 | 100 | 5.3 (2.5 to 13.0) | 75 (31 to 158) | 31 to 151 |
| 8 | 100 | 12.3 (7.3 to 17.7) | 33 (23 to 56) | 14 to 66 |
| 10 | 100 | 18.1 (14.5 to 25.3) | 23 (16 to 29) | 10 to 46 |
| 14 | 100 | 26.5 (22.0 to 31.7) | 15 (12 to 18) | 6 to 29 |

## Not covered
- Break-even results hold only for the stated placeholders; the fixed cost per bed-day, refit cost and downtime have no source, and the arrival grid is coarse (the crossing sits inside one bracket).
- Real tariffs, real costs, real BPJS entitlement; only the engine's tables and placeholder inputs above.
- Under the pay-difference rule, A's lead comes from every spilled-up BPJS patient paying the difference in a ward that has no Kelas 3.
- Break-even rates printed above come from a median crossing; where seeds disagree on the sign around the crossing (marked *), treat it as no reliable crossing.
- Refit cost and downtime during the conversion (supported by the engine, set to zero here).
- Anything outside this ward: referrals, ICU, the wider hospital's specialty mix.
