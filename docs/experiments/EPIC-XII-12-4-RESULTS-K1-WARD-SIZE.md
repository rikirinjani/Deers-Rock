# Epic XII 12.4 follow-up: Kelas 1 ward size sweep

> **SCENARIO AND SENSITIVITY OUTPUT, NOT A FORECAST.** Not validated against any hospital. The tier mix, costs, tariffs, stay lengths and arrival rates are unsourced or unchecked inputs.

Layout A plus a Kelas 1 ward of 2, 4, 6, 8, 10, 12, 16, 20 beds (2 per room), reserved for the K1 tier of BPJS Kesehatan. 20 seeds, 28 days, first 7 dropped, arrival rates are for the whole ward block. K1-tier patients use no other class, so the ward does not affect the rest of the layout and **this sweep does not change any A versus B or C comparison**.

**Size rule (fixed before the results):** smallest tested size at which at least 80% of seeds divert at most 5% of K1-tier arrivals. Both thresholds are assumptions.

## Smallest ward meeting the size rule

| tier mix K3/K2/K1 | 1/day | 2/day | 3/day | 4/day | 4.5/day | 5/day | 5.5/day | 6/day | 8/day | 10/day | 14/day |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 50/30/20 | 4 | 4 | 6 | 6 | 6 | 8 | 8 | 8 | 10 | 12 | 16 |
| 70/20/10 | 2 | 4 | 4 | 4 | 6 | 6 | 6 | 6 | 6 | 8 | 10 |
| 85/10/5 | 2 | 2 | 2 | 2 | 2 | 4 | 4 | 4 | 4 | 4 | 6 |

## Tier mix 50/30/20

K1-tier arrivals counted, median per seed: 3 at 1/day, 6 at 2/day, 10 at 3/day, 13 at 4/day, 14 at 4.5/day, 16 at 5/day, 18 at 5.5/day, 19 at 6/day, 25 at 8/day, 33 at 10/day, 45 at 14/day.

K1-tier arrivals diverted, percent, median (min to max across seeds):

| Kelas 1 beds | 1/day | 2/day | 3/day | 4/day | 4.5/day | 5/day | 5.5/day | 6/day | 8/day | 10/day | 14/day |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 0 (0 to 40) | 25 (0 to 45) | 37 (0 to 56) | 46 (17 to 64) | 53 (27 to 67) | 57 (33 to 71) | 61 (44 to 72) | 64 (53 to 72) | 70 (63 to 81) | 76 (69 to 84) | 81 (77 to 88) |
| 4 | 0 (0 to 0) | 0 (0 to 13) | 0 (0 to 22) | 15 (0 to 33) | 19 (0 to 40) | 25 (0 to 39) | 28 (18 to 44) | 30 (24 to 44) | 41 (32 to 61) | 54 (41 to 67) | 63 (51 to 80) |
| 6 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 9) | 0 (0 to 12) | 0 (0 to 17) | 6 (0 to 19) | 11 (0 to 23) | 22 (8 to 39) | 34 (14 to 48) | 47 (31 to 67) |
| 8 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 4) | 0 (0 to 5) | 0 (0 to 11) | 6 (0 to 24) | 17 (3 to 28) | 32 (15 to 54) |
| 10 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 6) | 5 (0 to 16) | 18 (5 to 43) |
| 12 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 6) | 8 (0 to 32) |
| 16 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 10) |
| 20 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) |

Ward occupancy, percent, median:

| Kelas 1 beds | 1/day | 2/day | 3/day | 4/day | 4.5/day | 5/day | 5.5/day | 6/day | 8/day | 10/day | 14/day |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 39 | 57 | 79 | 84 | 86 | 90 | 92 | 93 | 98 | 97 | 100 |
| 4 | 21 | 37 | 57 | 66 | 71 | 78 | 84 | 87 | 92 | 97 | 99 |
| 6 | 14 | 24 | 39 | 52 | 60 | 66 | 72 | 73 | 84 | 94 | 97 |
| 8 | 11 | 18 | 29 | 39 | 45 | 52 | 57 | 60 | 74 | 85 | 94 |
| 10 | 9 | 15 | 23 | 31 | 36 | 42 | 46 | 49 | 63 | 79 | 90 |
| 12 | 7 | 12 | 19 | 26 | 30 | 35 | 38 | 41 | 54 | 69 | 83 |
| 16 | 5 | 9 | 15 | 19 | 22 | 26 | 29 | 31 | 41 | 52 | 71 |
| 20 | 4 | 7 | 12 | 16 | 18 | 21 | 23 | 24 | 32 | 42 | 58 |

Break-even fixed cost of the whole ward, k IDR per available bed-day, median (ward margin at default money settings divided by its bed-days; the ward loses money above this):

| Kelas 1 beds | 1/day | 2/day | 3/day | 4/day | 4.5/day | 5/day | 5.5/day | 6/day | 8/day | 10/day | 14/day |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 319 | 462 | 649 | 710 | 806 | 874 | 781 | 906 | 827 | 760 | 816 |
| 4 | 183 | 355 | 506 | 572 | 669 | 725 | 781 | 767 | 840 | 808 | 822 |
| 6 | 122 | 237 | 392 | 458 | 483 | 581 | 629 | 716 | 780 | 853 | 813 |
| 8 | 91 | 177 | 294 | 346 | 386 | 448 | 512 | 588 | 680 | 799 | 841 |
| 10 | 73 | 142 | 235 | 277 | 309 | 358 | 410 | 477 | 581 | 699 | 809 |
| 12 | 61 | 118 | 196 | 231 | 257 | 299 | 342 | 397 | 498 | 594 | 755 |
| 16 | 46 | 89 | 147 | 173 | 193 | 224 | 256 | 298 | 374 | 450 | 639 |
| 20 | 37 | 71 | 117 | 138 | 154 | 179 | 205 | 238 | 299 | 360 | 510 |

Break-even fixed cost of the beds added since the previous size, k IDR per added bed-day, median of paired seeds:

| Kelas 1 beds | 1/day | 2/day | 3/day | 4/day | 4.5/day | 5/day | 5.5/day | 6/day | 8/day | 10/day | 14/day |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | - | - | - | - | - | - | - | - | - | - | - |
| 4 | 0 | 157 | 333 | 414 | 404 | 589 | 624 | 697 | 887 | 955 | 855 |
| 6 | 0 | 0 | 0 | 220 | 165 | 268 | 406 | 485 | 634 | 860 | 719 |
| 8 | 0 | 0 | 0 | 0 | 0 | 0 | 63 | 186 | 401 | 607 | 750 |
| 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 79 | 331 | 512 |
| 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 85 | 406 |
| 16 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 150 |
| 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## Tier mix 70/20/10

K1-tier arrivals counted, median per seed: 2 at 1/day, 3 at 2/day, 6.5 at 3/day, 7 at 4/day, 8 at 4.5/day, 9 at 5/day, 10 at 5.5/day, 11 at 6/day, 13 at 8/day, 16.5 at 10/day, 21.5 at 14/day.

K1-tier arrivals diverted, percent, median (min to max across seeds):

| Kelas 1 beds | 1/day | 2/day | 3/day | 4/day | 4.5/day | 5/day | 5.5/day | 6/day | 8/day | 10/day | 14/day |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 0 (0 to 25) | 0 (0 to 33) | 15 (0 to 33) | 18 (0 to 45) | 25 (0 to 56) | 33 (0 to 55) | 40 (14 to 55) | 45 (14 to 67) | 46 (30 to 75) | 54 (43 to 72) | 65 (44 to 78) |
| 4 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 14) | 0 (0 to 18) | 0 (0 to 18) | 0 (0 to 22) | 10 (0 to 33) | 14 (0 to 50) | 21 (0 to 44) | 35 (7 to 48) |
| 6 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 25) | 3 (0 to 28) | 14 (0 to 39) |
| 8 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 7) | 0 (0 to 8) | 0 (0 to 17) |
| 10 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 9) |
| 12 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) |
| 16 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) |
| 20 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) |

Ward occupancy, percent, median:

| Kelas 1 beds | 1/day | 2/day | 3/day | 4/day | 4.5/day | 5/day | 5.5/day | 6/day | 8/day | 10/day | 14/day |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 22 | 39 | 56 | 66 | 67 | 74 | 72 | 75 | 84 | 88 | 94 |
| 4 | 11 | 19 | 34 | 42 | 44 | 49 | 55 | 59 | 64 | 76 | 89 |
| 6 | 7 | 13 | 23 | 29 | 31 | 36 | 37 | 42 | 50 | 62 | 77 |
| 8 | 5 | 10 | 17 | 22 | 23 | 27 | 28 | 32 | 38 | 50 | 65 |
| 10 | 4 | 8 | 14 | 17 | 19 | 21 | 22 | 25 | 30 | 40 | 53 |
| 12 | 4 | 6 | 11 | 14 | 16 | 18 | 19 | 21 | 25 | 33 | 44 |
| 16 | 3 | 5 | 9 | 11 | 12 | 13 | 14 | 16 | 19 | 25 | 33 |
| 20 | 2 | 4 | 7 | 9 | 9 | 11 | 11 | 13 | 15 | 20 | 27 |

Break-even fixed cost of the whole ward, k IDR per available bed-day, median (ward margin at default money settings divided by its bed-days; the ward loses money above this):

| Kelas 1 beds | 1/day | 2/day | 3/day | 4/day | 4.5/day | 5/day | 5.5/day | 6/day | 8/day | 10/day | 14/day |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 182 | 304 | 489 | 540 | 506 | 673 | 749 | 766 | 856 | 832 | 859 |
| 4 | 107 | 165 | 307 | 401 | 418 | 529 | 553 | 648 | 702 | 788 | 773 |
| 6 | 71 | 110 | 205 | 268 | 323 | 365 | 406 | 442 | 516 | 604 | 740 |
| 8 | 53 | 83 | 154 | 201 | 242 | 274 | 304 | 332 | 384 | 473 | 613 |
| 10 | 43 | 66 | 123 | 161 | 194 | 219 | 243 | 265 | 307 | 379 | 509 |
| 12 | 36 | 55 | 102 | 134 | 162 | 183 | 203 | 221 | 256 | 315 | 424 |
| 16 | 27 | 41 | 77 | 100 | 121 | 137 | 152 | 166 | 192 | 237 | 318 |
| 20 | 21 | 33 | 61 | 80 | 97 | 110 | 122 | 133 | 154 | 189 | 255 |

Break-even fixed cost of the beds added since the previous size, k IDR per added bed-day, median of paired seeds:

| Kelas 1 beds | 1/day | 2/day | 3/day | 4/day | 4.5/day | 5/day | 5.5/day | 6/day | 8/day | 10/day | 14/day |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | - | - | - | - | - | - | - | - | - | - | - |
| 4 | 0 | 0 | 83 | 193 | 175 | 210 | 312 | 363 | 525 | 694 | 699 |
| 6 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 90 | 213 | 336 | 563 |
| 8 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 48 | 191 |
| 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 16 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## Tier mix 85/10/5

K1-tier arrivals counted, median per seed: 1 at 1/day, 2 at 2/day, 3 at 3/day, 4 at 4/day, 4 at 4.5/day, 4.5 at 5/day, 5 at 5.5/day, 5 at 6/day, 7 at 8/day, 8 at 10/day, 10.5 at 14/day.

K1-tier arrivals diverted, percent, median (min to max across seeds):

| Kelas 1 beds | 1/day | 2/day | 3/day | 4/day | 4.5/day | 5/day | 5.5/day | 6/day | 8/day | 10/day | 14/day |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 0 (0 to 0) | 0 (0 to 20) | 0 (0 to 33) | 0 (0 to 25) | 0 (0 to 33) | 0 (0 to 33) | 17 (0 to 100) | 18 (0 to 50) | 29 (0 to 50) | 29 (0 to 56) | 40 (17 to 58) |
| 4 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 14) | 0 (0 to 14) | 0 (0 to 19) | 8 (0 to 25) |
| 6 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 8) |
| 8 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) |
| 10 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) |
| 12 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) |
| 16 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) |
| 20 | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) | 0 (0 to 0) |

Ward occupancy, percent, median:

| Kelas 1 beds | 1/day | 2/day | 3/day | 4/day | 4.5/day | 5/day | 5.5/day | 6/day | 8/day | 10/day | 14/day |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 14 | 20 | 34 | 38 | 42 | 49 | 52 | 54 | 64 | 68 | 77 |
| 4 | 7 | 10 | 17 | 20 | 23 | 26 | 28 | 31 | 42 | 50 | 61 |
| 6 | 5 | 7 | 12 | 13 | 15 | 18 | 19 | 21 | 28 | 34 | 45 |
| 8 | 3 | 5 | 9 | 10 | 11 | 13 | 14 | 16 | 21 | 25 | 34 |
| 10 | 3 | 4 | 7 | 8 | 9 | 11 | 11 | 13 | 17 | 20 | 27 |
| 12 | 2 | 3 | 6 | 7 | 7 | 9 | 9 | 10 | 14 | 17 | 23 |
| 16 | 2 | 3 | 4 | 5 | 6 | 7 | 7 | 8 | 10 | 13 | 17 |
| 20 | 1 | 2 | 3 | 4 | 4 | 5 | 6 | 6 | 8 | 10 | 14 |

Break-even fixed cost of the whole ward, k IDR per available bed-day, median (ward margin at default money settings divided by its bed-days; the ward loses money above this):

| Kelas 1 beds | 1/day | 2/day | 3/day | 4/day | 4.5/day | 5/day | 5.5/day | 6/day | 8/day | 10/day | 14/day |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 57 | 137 | 156 | 250 | 230 | 313 | 483 | 505 | 589 | 647 | 668 |
| 4 | 29 | 73 | 84 | 126 | 135 | 209 | 271 | 314 | 376 | 394 | 508 |
| 6 | 19 | 49 | 56 | 84 | 91 | 139 | 181 | 210 | 252 | 269 | 346 |
| 8 | 14 | 37 | 42 | 63 | 68 | 104 | 135 | 157 | 193 | 203 | 260 |
| 10 | 11 | 29 | 34 | 51 | 55 | 84 | 108 | 126 | 155 | 162 | 208 |
| 12 | 10 | 24 | 28 | 42 | 46 | 70 | 90 | 105 | 129 | 135 | 173 |
| 16 | 7 | 18 | 21 | 32 | 34 | 52 | 68 | 79 | 97 | 101 | 130 |
| 20 | 6 | 15 | 17 | 25 | 27 | 42 | 54 | 63 | 77 | 81 | 104 |

Break-even fixed cost of the beds added since the previous size, k IDR per added bed-day, median of paired seeds:

| Kelas 1 beds | 1/day | 2/day | 3/day | 4/day | 4.5/day | 5/day | 5.5/day | 6/day | 8/day | 10/day | 14/day |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | - | - | - | - | - | - | - | - | - | - | - |
| 4 | 0 | 0 | 0 | 0 | 0 | 0 | 38 | 58 | 123 | 162 | 323 |
| 6 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 12 |
| 8 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 16 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
