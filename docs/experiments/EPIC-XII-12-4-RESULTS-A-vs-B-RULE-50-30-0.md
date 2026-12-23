# Epic XII 12.4: Kelas 2 vs Kelas 2 + Kelas 3 layout comparison (as in the example) - RULE-AWARE ROUTING (BPJS tier mix K3/K2/K1 = 50/30/0, Kelas 1 reserved for the K1 tier)

> **SCENARIO AND SENSITIVITY OUTPUT, NOT A FORECAST.** The model is not validated against any real hospital. Read the assumptions below before any number.

## Reading of the example
- **A:** 10 Kelas 2 rooms x 2 beds = 20 Kelas 2 beds.
- **B:** 5 Kelas 2 rooms x 2 + 10 Kelas 3 rooms x 4 = 10 Kelas 2 beds + 40 Kelas 3 beds. **B has 2.5 times A's Kelas 2/3 beds**, so this comparison mixes the class mix with extra capacity; the bed-matched variant (results for C) isolates the mix.
- Each layout is a standalone general ward; the rest of the hospital is not simulated.
- 28 simulated days per run, the first 7 dropped as warm-up; 20 seeds (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20); arrival rates 1, 2, 3, 4, 4.5, 5, 5.5, 6, 8, 10, 14 per day. With about 5-day stays, beds demanded is about 5 x the rate (A has 20 beds, B has 50).
- Same demand in both layouts, paired by seed and rate (checked: arrival digests are identical). Deltas are B minus A.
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
| 1 | B | 10.4 (6.0 to 14.2)% | 23 (12 to 30) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 115.8 (58.5 to 187.8) | 90.5 (42.7 to 149.5) |
| 2 | A | 47.0 (33.2 to 73.6)% | 42 (28 to 66) | 0 (0 to 0) | 0 (0 to 0) | 24 (13 to 34) | 213.0 (161.4 to 361.0) | 151.1 (106.3 to 263.5) |
| 2 | B | 18.8 (13.3 to 28.9)% | 42 (28 to 65) | 0 (0 to 1) | 0 (0 to 0) | 0 (0 to 0) | 211.1 (160.8 to 356.7) | 160.2 (113.9 to 276.9) |
| 3 | A | 73.1 (54.3 to 87.1)% | 62 (46 to 76) | 0 (0 to 6) | 0 (0 to 5) | 36 (19 to 42) | 344.4 (278.3 to 469.8) | 256.0 (180.4 to 358.4) |
| 3 | B | 29.1 (21.7 to 36.6)% | 62 (46 to 80) | 0 (0 to 3) | 0 (0 to 2) | 0 (0 to 0) | 345.1 (276.3 to 458.4) | 270.5 (195.5 to 369.3) |
| 4 | A | 90.1 (71.1 to 97.9)% | 75 (64 to 85) | 7 (0 to 28) | 5 (0 to 25) | 41 (30 to 53) | 433.1 (366.8 to 523.4) | 318.2 (247.6 to 400.1) |
| 4 | B | 37.1 (28.4 to 46.5)% | 79 (61 to 98) | 3 (0 to 11) | 2 (0 to 9) | 0 (0 to 0) | 444.1 (360.9 to 534.3) | 345.8 (259.0 to 429.4) |
| 4.5 | A | 94.7 (76.9 to 99.8)% | 81 (71 to 85) | 12 (0 to 38) | 11 (0 to 33) | 44 (31 to 55) | 454.1 (395.2 to 581.0) | 332.9 (277.9 to 450.8) |
| 4.5 | B | 40.6 (30.9 to 49.6)% | 87 (66 to 104) | 6 (0 to 17) | 4 (0 to 13) | 0 (0 to 0) | 492.5 (434.1 to 583.8) | 376.9 (321.5 to 471.7) |
| 5 | A | 98.4 (87.1 to 100.0)% | 83 (77 to 87) | 20 (0 to 48) | 17 (0 to 40) | 46 (33 to 54) | 484.9 (420.3 to 583.9) | 354.4 (288.0 to 452.1) |
| 5 | B | 44.8 (34.2 to 53.0)% | 95 (71 to 112) | 6 (1 to 23) | 5 (0 to 20) | 0 (0 to 0) | 536.0 (448.2 to 646.3) | 420.8 (333.1 to 522.0) |
| 5.5 | A | 99.0 (96.5 to 100.0)% | 84 (77 to 87) | 30 (1 to 61) | 24 (1 to 50) | 47 (37 to 55) | 483.1 (435.8 to 592.4) | 353.5 (303.5 to 460.5) |
| 5.5 | B | 48.7 (37.8 to 54.8)% | 102 (77 to 117) | 13 (3 to 28) | 7 (2 to 23) | 0 (0 to 0) | 565.3 (497.8 to 688.1) | 446.0 (377.2 to 551.1) |
| 6 | A | 99.7 (97.1 to 100.0)% | 85 (76 to 88) | 37 (14 to 76) | 30 (13 to 66) | 46 (36 to 57) | 485.9 (402.4 to 569.3) | 353.8 (270.1 to 437.1) |
| 6 | B | 51.2 (40.9 to 58.0)% | 110 (84 to 126) | 17 (5 to 29) | 11 (3 to 23) | 0 (0 to 0) | 620.5 (545.1 to 752.2) | 487.4 (415.2 to 606.7) |
| 8 | A | 100.0 (99.2 to 100.0)% | 84 (79 to 89) | 82 (61 to 101) | 65 (47 to 89) | 46 (39 to 52) | 490.6 (458.5 to 579.9) | 358.9 (326.2 to 447.6) |
| 8 | B | 62.5 (54.5 to 72.4)% | 132 (114 to 152) | 35 (20 to 44) | 24 (12 to 34) | 0 (0 to 0) | 751.0 (666.7 to 882.5) | 590.6 (510.5 to 707.4) |
| 10 | A | 100.0 (100.0 to 100.0)% | 82 (77 to 89) | 122 (98 to 148) | 100 (81 to 124) | 44 (39 to 54) | 501.9 (428.3 to 575.4) | 369.6 (296.0 to 443.1) |
| 10 | B | 73.8 (64.2 to 83.4)% | 153 (133 to 174) | 50 (41 to 64) | 36 (26 to 46) | 0 (0 to 0) | 880.3 (817.4 to 1061.4) | 691.4 (642.0 to 863.1) |
| 14 | A | 100.0 (100.0 to 100.0)% | 81 (78 to 87) | 204 (187 to 231) | 167 (150 to 194) | 45 (38 to 51) | 463.1 (426.5 to 553.0) | 330.8 (294.2 to 420.7) |
| 14 | B | 92.6 (85.3 to 98.4)% | 196 (176 to 209) | 94 (78 to 114) | 65 (49 to 82) | 2 (0 to 4) | 1122.2 (1026.8 to 1242.7) | 899.8 (805.0 to 1007.4) |

## Paired difference B minus A at default money settings

| rate/day | margin (M IDR) | diverted | BPJS diverted | occupancy (points) |
|---|---|---|---|---|
| 1 | 5.1 (3.0 to 11.1) | 0 (0 to 0) | 0 (0 to 0) | -15.6 (-21.3 to -9.1) |
| 2 | 10.0 (6.6 to 15.7) | 0 (0 to 1) | 0 (0 to 0) | -28.2 (-44.7 to -19.9) |
| 3 | 14.7 (-3.6 to 41.3) | 0 (-3 to 2) | 0 (-3 to 2) | -43.9 (-51.2 to -32.6) |
| 4 | 22.9 (-16.9 to 73.1) | -2 (-17 to 5) | -4 (-16 to 3) | -51.7 (-58.2 to -42.7) |
| 4.5 | 39.8 (-4.2 to 104.9) | -5 (-21 to 0) | -6 (-20 to 0) | -53.4 (-58.5 to -46.0) |
| 5 | 73.2 (27.7 to 112.7) | -13 (-25 to 2) | -12 (-21 to 2) | -52.9 (-56.3 to -47.0) |
| 5.5 | 98.5 (34.0 to 181.2) | -18 (-33 to 4) | -16 (-28 to 4) | -50.7 (-58.7 to -45.2) |
| 6 | 126.2 (65.0 to 256.1) | -25 (-47 to -3) | -22 (-43 to -4) | -48.0 (-56.8 to -42.0) |
| 8 | 220.9 (172.7 to 361.8) | -47 (-66 to -28) | -42 (-56 to -23) | -37.5 (-45.5 to -27.6) |
| 10 | 324.7 (273.2 to 525.4) | -70 (-87 to -48) | -65 (-80 to -43) | -26.2 (-35.8 to -16.6) |
| 14 | 539.7 (433.8 to 680.7) | -114 (-127 to -94) | -107 (-119 to -85) | -7.4 (-14.7 to -1.6) |

With few seeds and a few dozen arrivals per run, lean on the min-to-max range, not on the median.

## Sensitivity: does the sign of the margin difference survive the unsourced inputs?

Cell = median paired margin difference B minus A in M IDR; * = seeds disagree on the sign. Rows are money settings recomputed from the same runs.

| setting | rate 1 | rate 2 | rate 3 | rate 4 | rate 4.5 | rate 5 | rate 5.5 | rate 6 | rate 8 | rate 10 | rate 14 | break-even rate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| cost 0.4 x list / non-room cost 0M / non-room rev 0M / absorb | 3.4 | 6.3 | 9.2* | 18.4* | 34.7* | 70.7 | 95.3 | 128.2 | 227.9 | 341.8 | 573.3 | none in range |
| cost 0.4 x list / non-room cost 0M / non-room rev 1M / absorb | 3.4 | 6.3 | 9.2* | 19.9* | 33.9* | 71.7 | 94.4 | 131.7 | 229.9 | 349.6 | 582.4 | none in range |
| cost 0.4 x list / non-room cost 1M / non-room rev 0M / absorb | 3.4 | 6.3 | 9.4* | 16.6* | 29.7* | 55.5 | 73.5 | 105.8 | 182.0 | 279.5 | 457.8 | none in range |
| cost 0.4 x list / non-room cost 1M / non-room rev 1M / absorb | 3.4 | 6.3 | 9.4* | 16.6* | 28.2* | 56.0 | 75.0 | 106.3 | 186.6 | 284.0 | 468.0 | none in range |
| cost 0.4 x list / non-room cost 3M / non-room rev 0M / absorb | 3.4 | 6.3 | 9.7* | 12.9* | 21.2* | 28.4* | 36.8* | 54.0 | 90.5 | 150.9 | 234.4 | none in range |
| cost 0.4 x list / non-room cost 3M / non-room rev 1M / absorb | 3.4 | 6.3 | 9.7* | 13.3* | 20.8* | 29.6* | 38.8* | 55.0 | 95.0 | 154.4 | 249.0 | none in range |
| cost 0.6 x list / non-room cost 0M / non-room rev 0M / absorb | 5.1 | 10.0 | 14.7* | 22.9* | 39.8* | 73.2 | 98.5 | 126.2 | 220.9 | 324.7 | 539.7 | none in range |
| cost 0.6 x list / non-room cost 0M / non-room rev 1M / absorb | 5.1 | 10.0 | 14.7* | 24.4* | 38.3* | 74.7 | 96.6 | 129.7 | 223.0 | 331.3 | 548.7 | none in range |
| cost 0.6 x list / non-room cost 1M / non-room rev 0M / absorb | 5.1 | 10.0 | 15.1* | 23.1* | 34.8* | 59.5 | 75.0 | 103.7 | 173.4 | 264.7 | 427.8 | none in range |
| cost 0.6 x list / non-room cost 1M / non-room rev 1M / absorb | 5.1 | 10.0 | 15.1* | 23.1* | 33.3* | 60.0 | 74.7 | 104.6 | 177.9 | 269.2 | 438.6 | none in range |
| cost 0.6 x list / non-room cost 3M / non-room rev 0M / absorb | 5.1 | 10.0 | 15.5 | 19.9* | 25.6* | 30.8 | 38.1* | 55.0 | 83.4 | 135.1 | 203.4 | none in range |
| cost 0.6 x list / non-room cost 3M / non-room rev 1M / absorb | 5.1 | 10.0 | 15.5 | 20.4* | 26.1* | 31.9 | 40.1* | 56.5 | 87.9 | 138.6 | 216.3 | none in range |
| cost 0.8 x list / non-room cost 0M / non-room rev 0M / absorb | 6.9 | 13.6 | 20.7 | 29.3* | 45.0 | 75.0 | 98.9 | 124.5 | 213.5 | 309.9 | 506.0 | none in range |
| cost 0.8 x list / non-room cost 0M / non-room rev 1M / absorb | 6.9 | 13.6 | 20.7 | 29.6* | 43.5 | 76.5 | 99.6 | 127.7 | 217.7 | 314.4 | 515.0 | none in range |
| cost 0.8 x list / non-room cost 1M / non-room rev 0M / absorb | 6.9 | 13.6 | 20.7 | 30.3* | 40.0 | 63.4 | 80.5 | 99.3 | 163.9 | 249.9 | 395.6 | none in range |
| cost 0.8 x list / non-room cost 1M / non-room rev 1M / absorb | 6.9 | 13.6 | 20.7 | 30.3* | 38.7 | 63.9 | 80.0 | 101.3 | 168.4 | 254.4 | 408.5 | none in range |
| cost 0.8 x list / non-room cost 3M / non-room rev 0M / absorb | 6.9 | 13.6 | 20.9 | 27.0* | 29.3* | 33.8 | 39.4* | 52.6 | 76.3 | 116.4 | 172.4 | none in range |
| cost 0.8 x list / non-room cost 3M / non-room rev 1M / absorb | 6.9 | 13.6 | 20.9 | 27.5* | 29.8 | 35.8 | 41.4* | 57.1 | 80.8 | 119.9 | 183.6 | none in range |
| cost flat 250k / non-room cost 0M / non-room rev 0M / absorb | 0.0 | -1.0 | -1.1* | 2.4* | 14.3* | 47.1 | 72.3 | 98.2 | 190.3 | 290.0 | 494.2 | 1.0/day |
| cost flat 250k / non-room cost 0M / non-room rev 1M / absorb | 0.0 | -1.0 | -1.1* | 2.4* | 13.5* | 48.6 | 71.5 | 101.5 | 193.6 | 294.7 | 503.2 | 1.0/day |
| cost flat 250k / non-room cost 1M / non-room rev 0M / absorb | 0.0 | -1.0 | -1.1* | 4.2* | 10.0* | 34.8* | 51.2* | 74.3 | 141.1 | 230.0 | 383.3 | 1.0/day |
| cost flat 250k / non-room cost 1M / non-room rev 1M / absorb | 0.0 | -1.0 | -1.1* | 4.2* | 9.9* | 35.3* | 50.7* | 76.3 | 145.6 | 234.5 | 395.2 | 1.0/day |
| cost flat 250k / non-room cost 3M / non-room rev 0M / absorb | 0.0 | -1.0* | -1.1* | -2.4* | 1.2* | 5.5* | 11.3* | 27.1* | 53.0* | 97.9 | 159.4 | 1.0/day |
| cost flat 250k / non-room cost 3M / non-room rev 1M / absorb | 0.0 | -1.0* | -1.1* | -2.1* | -0.1* | 6.9* | 13.3* | 30.8* | 57.5* | 101.4 | 171.3 | 1.0/day |
| cost flat 350k / non-room cost 0M / non-room rev 0M / absorb | 0.0 | -1.0 | -1.1* | 2.8* | 10.9* | 39.7 | 61.2 | 85.0 | 166.7 | 258.3 | 436.3 | 1.0/day |
| cost flat 350k / non-room cost 0M / non-room rev 1M / absorb | 0.0 | -1.0 | -1.1* | 2.8* | 10.4* | 40.4 | 62.7 | 87.8 | 171.2 | 262.8 | 446.8 | 1.0/day |
| cost flat 350k / non-room cost 1M / non-room rev 0M / absorb | 0.0 | -1.0 | -1.1* | 3.1* | 7.4* | 29.7* | 46.5* | 63.4 | 117.4 | 194.8 | 326.1 | 1.0/day |
| cost flat 350k / non-room cost 1M / non-room rev 1M / absorb | 0.0 | -1.0 | -1.1* | 3.1* | 7.4* | 30.2* | 47.8* | 62.4 | 121.9 | 200.8 | 341.1 | 1.0/day |
| cost flat 350k / non-room cost 3M / non-room rev 0M / absorb | 0.0 | -1.0* | -1.1* | -2.7* | -1.3* | -1.2* | 3.9* | 12.4* | 34.3* | 61.7* | 104.6 | 1.0/day |
| cost flat 350k / non-room cost 3M / non-room rev 1M / absorb | 0.0 | -1.0* | -1.1* | -2.5* | -1.9* | 0.8* | 4.1* | 16.8* | 37.3* | 66.2* | 114.1 | 1.0/day |

**Reading:** hospital-absorbs: 12 of 30 settings cross zero, 0 materially (above +5M and below -5M IDR in different rates). Sign set seen across all cells: B better, tie, A better (positive = B better). Pay-difference rows are not run for rule-aware routing (a forced upgrade costs the member nothing).
**Break-even at default settings:** no crossing in the tested range. Where a crossing exists, compare it with the occupancy columns above: A's occupancy near the crossing is the occupancy at which the two layouts earn the same.

## Break-even analysis (scenario and sensitivity)

Money settings are the defaults of this page; the **fixed cost per available bed-day F** (staffing, utilities and upkeep of beds that exist whether occupied or not) is UNSOURCED, varied here and zero in the tables above. 20 paired seeds; margin difference = B minus A; margin(F) = margin(0) - F x open bed-days.

### 1. Break-even fixed cost per available bed-day

F* = margin difference at F = 0 divided by the extra open bed-days of the variant. Above F* the variant earns less than the baseline at that arrival rate; a negative F* means the variant is already behind with free beds.

| rate/day | extra open bed-days | margin diff at F=0 (M IDR) | F* (k IDR per bed-day), median (min to max) |
|---|---|---|---|
| 1 | 630 | 5.1 (3.0 to 11.1) | 8 (5 to 18) |
| 2 | 630 | 10.0 (6.6 to 15.7) | 16 (10 to 25) |
| 3 | 630 | 14.7 (-3.6 to 41.3) | 23 (-6 to 66) |
| 4 | 630 | 22.9 (-16.9 to 73.1) | 36 (-27 to 116) |
| 4.5 | 630 | 39.8 (-4.2 to 104.9) | 63 (-7 to 167) |
| 5 | 630 | 73.2 (27.7 to 112.7) | 116 (44 to 179) |
| 5.5 | 630 | 98.5 (34.0 to 181.2) | 156 (54 to 288) |
| 6 | 630 | 126.2 (65.0 to 256.1) | 200 (103 to 406) |
| 8 | 630 | 220.9 (172.7 to 361.8) | 351 (274 to 574) |
| 10 | 630 | 324.7 (273.2 to 525.4) | 515 (434 to 834) |
| 14 | 630 | 539.7 (433.8 to 680.7) | 857 (689 to 1080) |

### 2. Break-even demand (arrivals per day where the two layouts earn the same margin)

Linear interpolation of the median paired margin difference between the tested rates. **Reliability rule:** reported as reliable only if the median curve has exactly one zero crossing and at least 80 percent of seeds have the median's sign at both bracketing rates; otherwise "no reliable crossing". The bootstrap resamples whole seeds (all rates together) 1000 times. The crossing falls inside one bracket of the rate grid, so read the rate to the grid's resolution only.

| F (k IDR per bed-day) | result | crossing (arrivals/day) | bracket | seeds agreeing at bracket | per-seed crossing min / median / max (n of seeds) | bootstrap 95% (share of resamples with one crossing) | occupancy at crossing: A / B | ahead below / above |
|---|---|---|---|---|---|---|---|---|
| 0 | **no reliable crossing**: no crossing in the tested range | - | - | - | - | - | - | B / B |
| 50 | **no reliable crossing**: seeds disagree at the bracketing rates (60% and 70% agree with the median sign, need 80%): no reliable crossing | 4.25 | 4 to 4.5 | 60% / 70% | 2.6 / 4.1 / 5.1 (18 of 20) | 3.53 to 4.48 (100%) | 92% / 39% | A / B |
| 100 | **no reliable crossing**: seeds disagree at the bracketing rates (65% and 60% agree with the median sign, need 80%): no reliable crossing | 4.85 | 4.5 to 5 | 65% / 60% | 3.7 / 4.8 / 6.0 (19 of 20) | 4.37 to 5.16 (100%) | 97% / 44% | A / B |
| 200 | **no reliable crossing**: seeds disagree at the bracketing rates (80% and 50% agree with the median sign, need 80%): no reliable crossing | 6.00 | 5.5 to 6 | 80% / 50% | 5.1 / 6.0 / 7.1 (20 of 20) | 5.63 to 6.21 (100%) | 100% / 51% | A / B |

### 3. Refit payback (days to recover the refit)

Payback = (refit cost + downtime loss) / daily margin gain of B over A, per seed at the arrival rate shown; "never" where the gain is zero or negative. **Refit cost and downtime are UNSOURCED placeholders** (refit cost 50, 150, 300M IDR; downtime 14, 30, 60 days). The downtime loss is arithmetic (beds converted x downtime days x A's contribution per open bed-day), not a simulated closure; converted beds = 10. Central case = 150M IDR and 30 days, at the median daily gain, with the range over seeds; the last column is the range over the whole placeholder grid at the median gain.

| rate/day | F (k IDR) | daily gain (M IDR), median (min to max) | payback central, median (min to max over seeds) | payback over placeholder grid (median gain) |
|---|---|---|---|---|
| 1 | 0 | 0.2 (0.1 to 0.5) | 865 (400 to 1490) | 321 to 1730 |
| 2 | 0 | 0.5 (0.3 to 0.7) | 544 (345 to 825) | 211 to 1086 |
| 3 | 0 | 0.7 (-0.2 to 2.0) | 474 (169 to never); never in 1 of 20 seeds | 193 to 948 |
| 4 | 0 | 1.1 (-0.8 to 3.5) | 347 (108 to never); never in 1 of 20 seeds | 143 to 693 |
| 4.5 | 0 | 1.9 (-0.2 to 5.0) | 205 (78 to never); never in 1 of 20 seeds | 85 to 409 |
| 5 | 0 | 3.5 (1.3 to 5.4) | 116 (75 to 306) | 48 to 231 |
| 5.5 | 0 | 4.7 (1.6 to 8.6) | 86 (47 to 249) | 36 to 172 |
| 6 | 0 | 6.0 (3.1 to 12.2) | 67 (33 to 130) | 28 to 134 |
| 8 | 0 | 10.5 (8.2 to 17.2) | 39 (24 to 49) | 16 to 77 |
| 10 | 0 | 15.5 (13.0 to 25.0) | 27 (17 to 32) | 11 to 54 |
| 14 | 0 | 25.7 (20.7 to 32.4) | 15 (12 to 19) | 6 to 30 |
| 1 | 100 | -2.8 (-2.9 to -2.5) | never (never to never); never in 20 of 20 seeds | never |
| 2 | 100 | -2.5 (-2.7 to -2.3) | never (never to never); never in 20 of 20 seeds | never |
| 3 | 100 | -2.3 (-3.2 to -1.0) | never (never to never); never in 20 of 20 seeds | never |
| 4 | 100 | -1.9 (-3.8 to 0.5) | never (782 to never); never in 18 of 20 seeds | never |
| 4.5 | 100 | -1.1 (-3.2 to 2.0) | never (194 to never); never in 13 of 20 seeds | never |
| 5 | 100 | 0.5 (-1.7 to 2.4) | 873 (170 to never); never in 8 of 20 seeds | 347 to 1664 |
| 5.5 | 100 | 1.7 (-1.4 to 5.6) | 244 (71 to never); never in 4 of 20 seeds | 99 to 477 |
| 6 | 100 | 3.0 (0.1 to 9.2) | 136 (44 to 4137) | 56 to 268 |
| 8 | 100 | 7.5 (5.2 to 14.2) | 54 (29 to 78) | 23 to 108 |
| 10 | 100 | 12.5 (10.0 to 22.0) | 33 (19 to 41) | 14 to 66 |
| 14 | 100 | 22.7 (17.7 to 29.4) | 17 (13 to 22) | 7 to 34 |

## Not covered
- Break-even results hold only for the stated placeholders; the fixed cost per bed-day, refit cost and downtime have no source, and the arrival grid is coarse (the crossing sits inside one bracket).
- Real tariffs, real costs, real BPJS entitlement; only the engine's tables and placeholder inputs above.
- Under the pay-difference rule, A's lead comes from every spilled-up BPJS patient paying the difference in a ward that has no Kelas 3.
- Break-even rates printed above come from a median crossing; where seeds disagree on the sign around the crossing (marked *), treat it as no reliable crossing.
- Refit cost and downtime during the conversion (supported by the engine, set to zero here).
- Anything outside this ward: referrals, ICU, the wider hospital's specialty mix.
