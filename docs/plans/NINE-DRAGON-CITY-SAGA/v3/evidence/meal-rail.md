# The meal rail at 211 m

[Back to the pilot](../CITY.md#pilot-tale--the-bowl-that-came-back-full) · [Street standard](../CITY.md) · [Saved orders](saves.md)

## Section before construction

The 878defec city file after `undress`, checked against the walking lattice at half-metre intervals. The straight slab is centred at (73.6, 208.7, −0.7), 42.8 × 4.6 × 8 m. Its top is 211. The second slab has the same cross section and turns 25.696° at x = 95. The train has its own clearance at 278.4–284.5. Keep the open landing from x = 113 for the umbrella flight.

```
Looking north across the southern edge, projected along x, metres

          52       62       72        82        92       102      112
 216                                /‾‾‾\              vine wires
 214          cook ════════════════o lamp ════════o · · · dry beds
 211      ━━━━━━━━━━━━━┓   ┏━━━━━━━━━━━━━━━━━━┳━━━┓╱  to Red Door
                       ┗━━━╲                  ┃   ┃
 208       truss behind     ╲   service stair ┃   ┃
 206.4    ━━━━━━━━━━━━━━━━━━━╲━━━━━━━━━━━━━━━━┻━━━┛
 205.9                        ╚════⊙═════╝   │   │
                                bent pin    existing crossbeam

Cut through x = 84, looking west. Positive z runs right.
          −4.7          −0.7           +3.3       +5.8
 215                     ╱  ╲
 213        warm side ──╱    ╲           o  maintenance line
 211      ╔══════════════════════════════╗
          ║      original girder         ║  │    │
 206.4    ╚══════════════════════════════╝  ├────┤
 205.9                                      └────┘
```

The walk at 205.9 on the old crossbeam (x = 93.5–96.5) gives only half a metre under the truss. It cannot take a standing person. The new bearing walk hangs outside instead and ends before the 3.927 m pier at x = 95, z = 6.9. Leave the original truss diagonals at z = −4.4 and 3.0 visible. At the bend the corresponding northern pier is at z = −8.3. The return stair is 26 rises over 5.10 m. It has its own guarded top landing outside the existing slab. Keep the centre path open at both ends. Check the last joint from under the apron.

## What must be compared

The [three original frames](../CITY.md#the-two-cells-at-211-m) are at (80.5, 211.05, −2) and (100, 211.05, −5). The pavilion came from seed 855 of the roof kit, the arbour from 564 and the tin cooler from 538. All three are part of the old scatter. Replace those physical rows with authored structures before adding the meal apparatus. Check east, west, bend, overhead, below, both stops at night, cut, restored power and the Kitchen Line return. A graph sample cannot sign any of those views.

## Built crossing

A cook now sends a bowl back up the line. Follow the chipped glaze to the hatch, find the bent pin below the walk and work the brake. The choice changes who can ride. The sling has real stops in both directions and the web at 202.9 m has a way back up. The brake, lower line, steam, hatch, shoes and shutters follow the delivery or the time of day.

| Approach | View at street height | Draws | Triangles | Page / whole frame |
| --- | --- | ---: | ---: | ---: |
| 80.5, 211.05, −2 facing east | [Across the line](meal-rail/east-d.jpg) | 161 | 0.99 M | 4.8 / 9.4 ms |
| 100, 211.05, −5 facing west | [Around the bend](meal-rail/bend-d.jpg) | 259 | 1.65 M | 5.9 / 10.9 ms |
| 60, 211.05, −0.25 facing 178° | [Kitchen end](meal-rail/kitchen-d.jpg) | 142 | 0.70 M | 4.7 / 9.5 ms |

![Walking east past the delivery line](meal-rail/east-d.jpg)

The views were staged on the desktop WebGPU build after `4a06ef2b` at 1440 × 900 with the HUD off. The camera is 8° down at 1.15 zoom, settled for 1.5 s. These are individual measurements. The later hatch, fan and last meal changes in `f7cb81dc` need a fresh comparison.

### Falls and returns

The drop probe identified 205 edges. It launched at 138, omitted 11 house walls and 56 drops under 2 m. It recorded 19 net catches, 12 short drops of 2–6 m, two walk-ons, three non-moves and 23 resets. No deaths, continuing falls or traps were observed. Seven samples lacked a mapped floor on the earlier navigation file, including the end of the new web at (69.5, 202.9, 7). Retain those for a repeat against the joined file. The separate rail probe held at all 31 protected pieces. In free roam 27 could be jumped. Do not count resets as recoveries.

For mechanical coverage run `node tools/test.mjs tests/v3/meal-{rail,sling,orders,hatch}.test.ts`. Keep the public crossing, both sling states, release, lunch, night and the crossing below the road distinct in a repeat.
