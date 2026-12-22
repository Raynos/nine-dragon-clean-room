# What the street kit's parts cost

Made by `node tools/look/kit-costs.mjs`. The middle of eight seeds, half of them
open and lit. Size: wide, deep, high. Out: the farthest any of the eight stands
out from the wall below 2.3 m, hung with its foot on the ground (an awning at
3.15 m); `roomOf` says it for one part at its real height. Then triangles by how
far off the block is. Dr: draws of a part alone; in a block all parts share
them, 9 at most. KB: its corners and lists of triangles.

| Part           | Size (m)      |  Out |    2 m |   24 m |  64 m | Dr |  KB |
|----------------|---------------|-----:|-------:|-------:|------:|---:|----:|
| door           | 1.2x.3x2.5    | 0.31 |  1,834 |    882 |   533 |  1 | 152 |
| shop           | 3.6x1.4x2.6   | 0.88 |  1,532 |    649 |   380 |  2 | 122 |
| window         | 1.4x.3x1.3    | 0.00 |     80 |     58 |    48 |  2 |   8 |
| cage           | 1.6x.55x1.5   | 1.21 |    667 |    329 |   210 |  1 |  57 |
| roof           | 2.4x1x.5      | 0.00 |    118 |    118 |    86 |  1 |  12 |
| balcony        | 2.6x1.1x2.2   | 1.55 |    985 |    743 |   406 |  1 |  88 |
| cooler         | .85x.45x.6    | 0.55 |    217 |    172 |    68 |  1 |  21 |
| pipes          | .4x.15x3      | 0.19 |    324 |    116 |    48 |  1 |  29 |
| board          | 3.6x.15x.66   | 0.60 |    430 |    248 |   206 |  2 |  40 |
| sign           | .2x1.2x1.6    | 3.11 |    204 |    122 |    76 |  2 |  20 |
| banner         | .1x.9x2.2     | 0.73 |    230 |     40 |    14 |  1 |  15 |
| awning         | 3.9x2.6x1.4   | 2.94 |  3,230 |  1,117 |   370 |  2 | 134 |
| awningDown     | 3.9x2.9x3.1   | 3.24 |  2,568 |  1,024 |   292 |  2 |  85 |
| washing        | 2.6x1x1.4     | 0.92 |  1,326 |    529 |   111 |  2 |  50 |
| line           | 6x.4x1.2      | 0.03 |  1,257 |    461 |    96 |  2 |  49 |
| lanterns       | 6x.4x.8       | 0.01 |  2,188 |    822 |   241 |  1 | 131 |
| climber        | 3x.7x2.2      | 0.81 | 19,390 | 19,330 | 6,820 |  1 | 962 |
| cistern        | 1.4x1.4x1.8   | 0.94 |    594 |    566 |   271 |  1 |  44 |
| aerial         | 1.2x1.2x2.4   | 1.06 |    156 |     24 |     0 |  1 |  14 |
| pot            | .5x.5x.6      | 0.46 |    606 |    441 |   194 |  2 |  25 |
| rail           | 4x.15x1.1     | 0.16 |    640 |    530 |   148 |  1 |  65 |
| stall          | 2.7x1x1.1     | 0.98 |  5,086 |  1,573 |   661 |  2 | 275 |
| stallDown      | 2.7x1x.7      | 1.03 |  2,406 |    741 |   504 |  2 | 148 |
| stallIce       | 2.7x1x.7      | 1.00 |  5,718 |  3,371 | 1,764 |  1 | 464 |
| basket         | .56x.56x.4    | 0.27 |  1,092 |    396 |   114 |  2 |  51 |
| bananas        | .4x.4x.7      | 0.00 |    404 |    134 |    62 |  1 |  12 |
| crates         | .6x.5x1.2     | 0.41 |  2,286 |  1,278 |   311 |  1 | 173 |
| crate          | .55x.4x.32    | 0.18 |    412 |    412 |    60 |  1 |  41 |
| carton         | .5x.4x.4      | 0.30 |     66 |     64 |    56 |  1 |   7 |
| gas            | .32x.32x1.1   | 0.17 |    652 |    217 |    83 |  1 |  45 |
| cart           | 1x2x1.3       | 0.47 |  6,038 |  2,122 | 1,098 |  1 | 420 |
| lampPost       | .55x.9x3.5    | 0.20 |  1,518 |    572 |   202 |  1 | 110 |
| grille         | 4x.1x2.8      | 0.05 |  1,190 |    532 |   184 |  1 | 114 |
| grilleFrame    | 4x.35x3.3     | 0.10 |    276 |    276 |   228 |  1 |  30 |
| shutter        | 2.4x.2x2.6    | 0.00 |    146 |     74 |    58 |  1 |  15 |
| pillar         | .8x.8x4       | 0.52 |     80 |     80 |    80 |  1 |   9 |
| marketSign     | 3.4x.3x1.7    | 0.20 |    492 |    348 |   280 |  1 |  49 |
| marketSignDown | 3.4x2.4x1     | 1.78 |  1,057 |    631 |   490 |  1 | 103 |
| tank           | 1.8x.75x1.5   | 0.75 |  2,302 |    432 |   198 |  1 | 152 |
| tankDown       | 1.8x1.4x1.5   | 0.75 |  1,729 |    713 |   451 |  1 | 133 |
| iceHeap        | 1.6x1x.35     | 0.97 |  2,432 |  2,076 |   921 |  1 | 244 |
| iceLoose       | 2x1.4x.06     | 0.00 |  2,595 |  2,551 | 1,084 |  1 | 264 |
| shards         | 1.6x1.6x.02   | 0.00 |    459 |    459 |   292 |  1 |  48 |
| hose           | 3x.8x.1       | 0.11 |  1,164 |    421 |   142 |  1 | 110 |
| rock           | 12x2x20       | 2.96 |  5,510 |  5,283 | 3,501 |  2 | 271 |
