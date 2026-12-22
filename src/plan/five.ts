// Five shapes to try the plan on, from the written outlines in docs/research/v2-for-real/big/city/SKELETON.md: the main tower, the
// great arch, the train on its leaning legs, the Red Door block and the station hall. They are test pieces, each on its own bare
// ground. They are not the city, and the city's data does not come from here (B4d).
//
// From the outlines: every place, height, width and edge given as a number in that file. Mine, where it gives none: how thick
// things are and what they are made of, how the bays are cut, and the steps of the ground between the heights it names.
//
// Worked out by hand (B4b): which is right about the train's tallest legs, x -95, from -186 to +22? This plan first had each pair as
// one solid block of 6 by 12 m and let it through only in steel. The skeleton has two legs of concrete, 5.8 m square at the foot and
// 3.3 at the head, on footings 9 m square. Its own tester passes them.
//   the block   A block of any width presses its own height on the rock: 208 m x 2.5 t/m3 = 520 t/m2. The rock takes 500. Made wider
//               it only weighs more. So in concrete it can never stand, and that says nothing about the skeleton's legs.
//   a leg       Ten lengths of 20.6 m, their widths squared add up to 216 m2: 216 x 20.6 = 4,455 m3 = 11,140 t. Its footing, 9 x 9 x 4 m,
//               810 t. Of the track 50 m hang on the pair, 8 m wide at 0.95 t/m2: 190 t a leg, and the cross street about as much again.
//   the rock    12,300 t on 81 m2 = 152 t/m2, or 1.5 MPa: the skeleton's own figure. 500 allowed.
//   the leg     11,500 t on 33.6 m2 = 340 t/m2 at its foot. 1,000 allowed, with 2 to spare.
//   buckling    4.6 m wide on average: I = 37 m4, E = 3 million t/m2. Fixed below and held above: 20 E I / 206^2 = 52,000 t, 4.5 times
//               what it carries, without counting the beams between the two.
// The skeleton is right, and this plan was wrong: a leg needs a footing wider than itself, and a pair is two legs, not a block. Piers
// have `legs` for that now, each on its own footing, and the train stands on concrete below.
import { data as up } from './height';
import { circle, join, type Building, type Plan, type Street, type Void } from './plan';

/** ground in steps from west to east: up to this x, this height (as the documents write it) */
const steps = (...s: [x: number, y: number][]) => (x: number): number => up((s.find(([to]) => x < to) ?? s[s.length - 1])[1]);

// ---- the main tower: 50 m round 2, 4, from -186 to -36, with seven streets round the inside of it
const MID: [number, number] = [2, 4], AROUND = 36, LEVELS = [-186, -150, -130, -110, -90, -72, -54, -39];
/**
 * One ring for each length between two streets, so that every street is at its exact height. From the well outward: a line of
 * posts, 6 m of street, then homes and the outer wall. In the lowest ring two bays of three are wall across the street, with a
 * door two storeys high. Higher up there are only the posts: walls all the way up are more than the inner line can carry.
 */
function mainTower(): { buildings: Building[]; streets: Street[] } {
  const buildings: Building[] = [], streets: Street[] = [], ring = { mid: MID, in: 32, out: 50, around: AROUND };
  for (let j = 0; j + 1 < LEVELS.length; j++) {
    const tall = LEVELS[j + 1] - LEVELS[j], storeys = Math.round(tall / 3.5), voids: Void[] = [];
    for (let i = 0; i < AROUND; i++) voids.push(i % 3 === 2 ? { bays: [i, 0, i + 1, 3], from: 0, to: storeys - 1, why: 'open to the well' } : { bays: [i, 1, i + 1, 3], from: 0, to: j ? storeys - 1 : 2, why: 'the street goes through' });
    buildings.push({ id: `main ${j}`, ring, on: j ? `roof:main ${j - 1}` : 'ground', storeys, storey: tall / storeys, bay: 3, mat: j === 5 ? 'concrete' : 'walled', voids });
    streets.push({ id: `ring ${LEVELS[j + 1]}`, line: circle(MID, 38), wide: 5.4, on: `roof:main ${j}` });
  }
  buildings.push({ id: 'main rim', ring: { ...ring, in: 41 }, on: `roof:main ${LEVELS.length - 2}`, storeys: 1, storey: 3, bay: 3, mat: 'walled' });
  return { buildings, streets };
}
/** the valley floor, and the shaft under the tower */
const valley = (x: number, z: number): number => up(Math.hypot(x - MID[0], z - MID[1]) < 32 ? -246 : -186);

export const five: Record<'main tower' | 'great arch' | 'train' | 'Red Door' | 'station hall', () => Plan> = {
  'main tower': () => join(valley, [mainTower()]),

  // wall to wall at z -61 and +87.8, 20 m wide, on two trussed ribs that spring from the shelves at -70 and -58
  'great arch': () => join(steps([-172, 87.8], [-150, 75], [-124, 0], [-88, -70], [88, -186], [110, -58], [140, 0], [161, 80], [999, 87.8]), [{
    streets: [{ id: 'west wall', line: [[-175.5, -90, up(87.8)], [-175.5, -30, up(87.8)]], wide: 6, on: 'ground' }, { id: 'east wall', line: [[164.5, -90, up(87.8)], [164.5, -30, up(87.8)]], wide: 6, on: 'ground' }, { id: 'Goodnight Bridge', line: [[-170, -61], [160, -61]], wide: 16, on: 'span:arch deck' }],
    spans: [{ id: 'arch deck', from: 'street:west wall', to: 'street:east wall', line: [[-173, -61], [162, -61]], wide: 20, mat: 'steel', deep: 2.8, piers: { every: 23, on: 'arch:great arch', wide: 3.6, across: 16, mat: 'steel' } }],
    arches: [{ id: 'great arch', under: 'arch deck', feet: [[-122, -61], [106, -61]], clear: 4, wide: 18.8, deep: 4.5, solid: .38, mat: 'truss' }],
  }]),

  // tunnel to tunnel at +28 along z -0.7. Legs at the x given; over the tower's mouth four legs lean in from its rim
  train: () => join((x, z) => Math.abs(x) < 80 ? valley(x, z) : steps([-203, 75], [-165, 0], [-115, -70], [115, -186], [165, -58], [201, 0], [999, 80])(x), [mainTower(), {
    streets: [{ id: 'west tunnel', line: [[-206.5, -5, up(28)], [-206.5, 4, up(28)]], wide: 6, on: 'ground' }, { id: 'east tunnel', line: [[204.5, -5, up(28)], [204.5, 4, up(28)]], wide: 6, on: 'ground' }, { id: 'rails', line: [[-200, -.7], [198, -.7]], wide: 7, on: 'span:railway' }],
    spans: [{
      id: 'railway', from: 'street:west tunnel', to: 'street:east tunnel', line: [[-204, -.7], [202, -.7]], wide: 8, mat: 'truss', deep: 6,
      piers: [{ at: [-179, -146, -95, 95, 146, 186].map((x) => x + 204), on: 'ground', wide: 10, across: 14, mat: 'concrete', legs: { thick: 3, every: 20 } }, { at: [-44.5, 48.5].map((x) => x + 204), on: 'roof:main rim', wide: 2.8, across: 16, mat: 'concrete', legs: { thick: 2.8, every: 26 } }],
    }],
    rakers: [{ id: 'leaning legs', under: 'railway', on: 'roof:main rim', wide: 2.4, mat: 'steel', legs: [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([e, n]) => ({ foot: [2 + e * 42.4, -.7 + n * 6.6] as [number, number], head: 204 + 2 + e * 17 })) }],
  }]),

  // 24 by 14 m from -58 to -8, alone on its shelf, with a theatre two storeys high in its west end
  'Red Door': () => join(steps([155, -186], [195, -58], [999, 0]), [{
    streets: [{ id: 'shelf', line: [[158, 10, up(-58)], [158, 70, up(-58)]], wide: 5, on: 'ground' }],
    buildings: [{ id: 'Red Door block', foot: [161, 32, 185, 46], on: 'ground', storeys: 14, storey: 50 / 14, mat: 'concrete', doors: [{ street: 'shelf' }], voids: [{ bays: [1, 0, 3, 2], from: 0, to: 2, why: 'the theatre' }] }],
  }]),

  // x -70 to -36, z -175 to -45, from -246 to -203, four rows of piers 3.6 m square. Over it 17 m of rock, and a house of six storeys
  'station hall': () => join(() => up(-186), [{
    halls: [{ id: 'station hall', foot: [-70, -175, -36, -45], floor: up(-246), high: 43, bay: 8.5, piers: { wide: 3.6, mat: 'concrete' } }],
    buildings: [{ id: 'house over the hall', foot: [-63, -120, -43, -100], on: 'ground', storeys: 6, mat: 'concrete' }],
  }]),
};
