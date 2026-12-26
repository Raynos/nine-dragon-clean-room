// The streets of Red Door round the terrace, as the city has them: way, walls, rails and rock are its own, from the join's list of its streets
// (docs/research/v2-for-real/big/tools/join/plans.py "Red Door"). The terrace's own plan is mission 6's (src/look/terrace/terrace.ts): the same place, the same numbers.
import type { StreetPlan } from '../../look/street/plan';

/** the lane behind the neighbour's low house, 30 m between his kitchens and the rock */
/** (`walked`: the homes stand on that roof, roof-homes.ts) */
export const LANE_PLAN: StreetPlan = {
  id: '15.s453', seed: 87623,
  way: [{ at: [170.18, 192, 19.8], free: 3.15 }, { at: [169.27, 192, 17.78], free: 1.98 }, { at: [161.66, 192, 3.8], free: 1.98 }, { at: [155.64, 192, -6.31], free: 3.15 }],
  fronts: [
    { id: '15.441', kind: 'house', walked: true, left: [168.66, 20.71], right: [167.53, 18.82], foot: [192, 192], top: 223, deep: 14, doors: [] },
    { id: '15.442', kind: 'house', walked: true, left: [167.53, 18.82], right: [159.38, 5.16], foot: [192, 192], top: 223, deep: 14, doors: [{ id: '15.442.door0', at: 7.95, y: 192, wide: 1.2, high: 2.5, open: false }], ground: 'shops' },
    { id: '15.443', kind: 'house', left: [159.38, 5.16], right: [153.36, -4.95], foot: [192, 192], top: 223, deep: 6.4, doors: [] },
    { kind: 'rock', left: [169.36, 14.21], right: [170.66, 16.8], foot: [192.73, 192], top: 201.73, deep: 8, doors: [], id: '15.445' },
    { kind: 'rock', left: [167.13, 9.91], right: [168.0, 11.65], foot: [192.45, 192.15], top: 204.45, deep: 8, doors: [], id: '15.447' },
    { kind: 'rock', left: [165.58, 6.35], right: [166.28, 8.18], foot: [192, 192], top: 200, deep: 8, doors: [], id: '15.448' },
    { kind: 'rail', left: [162.04, 0.04], right: [162.58, 1.92], foot: [192, 192], top: 192, deep: 0, doors: [], id: '15.450' },
    { kind: 'rail', left: [160.04, -4.29], right: [160.58, -2.41], foot: [192, 192.15], top: 192.15, deep: 0, doors: [], id: '15.451' },
    { kind: 'rail', left: [158.11, -7.55], right: [159.29, -6.05], foot: [192, 192], top: 192, deep: 0, doors: [], id: '15.452' },
  ],
};
/** over the top floor of the stair tower: from the terrace's north end to the long stair, 12 m */
export const ROOF_BRIDGE: StreetPlan = {
  id: '15.s113', seed: 94920,
  way: [{ at: [139.66, 192, 26.53], free: 1.73 }, { at: [149.68, 192, 20.09], free: 1.73 }],
  fronts: [
    { id: '15.111', kind: 'house', left: [141.4, 26.47], right: [143.21, 29.29], foot: [192, 192], top: 197.9, deep: 7.5, doors: [] },
    { id: '15.112', kind: 'house', left: [147.71, 22.42], right: [141.4, 26.47], foot: [192, 192], top: 197.9, deep: 3.35, doors: [{ id: '15.112.door0', at: 3.75, y: 192, wide: 1.2, high: 2.5, open: false }] },
    { id: '15.652', kind: 'house', walked: true, left: [147.36, 12.33], right: [155.25, 25.56], foot: [192, 191.93], top: 223, deep: 14, doors: [], ground: 'shops' },
    { kind: 'rail', left: [152.35, 24.61], right: [150.74, 25.65], foot: [192, 192], top: 192, deep: 0, doors: [], id: '15.1019' },
    { kind: 'rail', left: [145.07, 20.38], right: [148.3, 18.31], foot: [192, 192], top: 192, deep: 0, doors: [], id: '15.340' },
  ],
};
/** the steps at the south end, past the shops of the tall house, 11 m */
export const SOUTH_STEPS: StreetPlan = {
  id: '15.s464', seed: 74741,
  way: [/* (its height had been measured on the house's foot: the paving hung up to 60 cm over the terrace, through table and coats) */ { at: [177.63, 192, 63.57], free: 2.48 }, { at: [182.36, 192.08, 69.41], steps: 3, free: 2.48 }, { at: [184.4, 192.6, 71.61], free: 2.9 }],
  fronts: [
    { id: '15.460', kind: 'house', left: [178.84, 62.45], right: [183.6, 67.59], foot: [192.6, 192.08], top: 248.5, deep: 12, doors: [{ id: '15.460.door0', at: 3.5, y: 192.34, wide: 1.2, high: 2.5, open: false }], ground: 'shops' },
    { id: '15.461', kind: 'house', left: [183.94, 67.95], right: [185.98, 70.15], foot: [192.08, 192.6], top: 248.5, deep: 12, doors: [], ground: 'shops' },
    { kind: 'rail', left: [178.05, 68.06], right: [177.9, 65.89], foot: [192, 192], top: 192, deep: 0, doors: [], id: '15.462' },
    { kind: 'rail', left: [179.9, 71.14], right: [179.39, 68.13], foot: [191.8, 191.84], top: 191.84, deep: 0, doors: [], id: '15.463' },
    // (their left ends' feet had been measured on the ledge below; on round the corner: END in shapes.ts)
  ],
};
