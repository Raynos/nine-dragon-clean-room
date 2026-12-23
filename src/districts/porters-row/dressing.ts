// Where everything stands in Porters' Row, by hand: s metres north of the bridge, q metres out from the road's middle (west-market/where.ts).
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { cords, type Stop } from '../west-market/dressing';
import { type Hand, table } from '../west-market/hands';
import { BAMBOO, lamp as paperLamp, poleRack, rests, roofedStall, sacks, yoke } from '../west-market/made';
import { KIT_TOP } from '../west-market/plan';
import { BEHIND } from '../west-market/stalls';
import { HALF, ROAD, SHELF, east, outOf, spot } from '../west-market/where';
import { BOARDS, board } from './boards';
import { doorDown, hall } from './hall';
import { HALL, SIDES, SLITS } from './plan';

const IRON: Paint = { scan: 'metal-flaking', tint: [.6, .56, .52], wet: .6, grime: .8 };
/** stalls at the railing, opposite the houses */
export const STALLS = [[-57, 2.5, 'teal', 'tea'], [-65.2, 2.6, 'red', 'rope'], [-76.4, 2.4, 'rose', 'grain'], [-88, 2.6, 'teal', 'fruit'], [-96.6, 2.4, 'red', 'pots']] as const;
export function byHand(b: Block): void {
  const s = b.walls, kerb = ROAD - SHELF, cord = cords(s); hall(b); doorDown(b);
  SIDES.forEach((w, i) => facade(b, { left: w.left, right: w.right, from: SHELF + 3.4, top: KIT_TOP, seed: 71 + i, reach: 1 }));
  STALLS.forEach(([a, wide, cloth, sells], i) => b.at(spot(a, HALF - .32, .012), east(a) + 180, () => roofedStall(b, { seed: 211 + i * 5, wide, cloth, sells, tin: true, ground: ROAD, reach: 2, behind: BEHIND })));
  for (const [a, q, wide, seed] of [[-54.2, -8.4, 3.8, 111], [-58.4, -8.5, 3.6, 116], [-70.9, -8.4, 3.5, 122], [-75.2, -8.4, 3.6, 127], [-79.4, -8.4, 3.6, 131], [-87, -8.6, 3.8, 136], [-91.4, -8.6, 3.6, 141], [-95.8, -8.6, 3.7, 147]] as const) b.at([0, -kerb, 0], 0, () => { const v = spot(a, q, 3.05); b.draw('awning', [v[0], v[1] + kerb, v[2]], east(a), { seed, wide, reach: 1.7 + seed % 3 * .25 }); });
  // the slits between the houses: a brick wall with a coping, a pipe down it, and what one leaves in such a corner
  for (const [i, q] of SLITS.entries()) b.at([q.x, SHELF, q.z], q.turn, () => {
    s.box([-q.half, 0, -.15], [q.half, 5.4, .15], { scan: 'paving-blocks', tint: [1.1, .58, .44], wet: .4, grime: .9 }); s.box([-q.half, 5.4, -.24], [q.half, 5.56, .24], { scan: 'concrete-stained', tint: [.8, .76, .7], grime: .8 }); s.tube([[q.half - .55, 0, .22], [q.half - .55, 5.4, .22]], .055, IRON, 7);
    b.draw(i ? 'crates' : 'basket', [-.1, .03, .75], 8, { seed: 60 + i }); if (!i) s.lamp({ at: [0, 3.1, .9], colour: [1, .66, .36], power: 26, reach: 7, kind: 'lamp' });
  });
  // what the porters put down when they sit down
  for (const [a, q, turn, cans] of [[-49.4, -7.4, 30, 0], [-63.2, -6, 86, 1], [-71.2, -6.4, 4, 0], [-79.4, -6.7, 12, 1], [-82.4, -7, 80, 1], [-93.8, -5.6, 0, 1]] as const) b.at(spot(a, q, .03), east(a) + turn, () => yoke(b, { seed: Math.round(a * 3 + 900), cans: !!cans }));
  for (const [a, q, turn, n] of [[-50.2, -12.4, 0, 12], [-70.8, -8.2, 0, 8], [-82, -8.2, 0, 7], [-104.6, -7.6, 90, 14]] as const) b.at(spot(a, q, .03), east(a) + turn, () => poleRack(s, Math.round(a * 7 + 1300), n));
  for (const [a, q, wide, high, turn] of [[-102.4, -9.6, 3, 5, 0], [-107.6, -4.4, 3, 4, 90], [-107.8, 1.2, 2, 3, 90]] as const) b.at(spot(a, q, .03), east(a) + turn, () => sacks(b, { wide, high, seed: Math.round(a * 10 + 2200) }));
  // half way: where two loads are put down for a talk, a rack of poles at the railing, and the porters' water, which others sit on
  for (const [a, q, turn, cans] of [[-72.2, 2.5, 8, 0], [-79.8, 2.7, 4, 1], [-70.4, -5.3, 12, 1]] as const) b.at(spot(a, q, .03), east(a) + turn, () => yoke(b, { seed: Math.round(a * 5 + 990), cans: !!cans }));
  b.at(spot(-74.3, 3.35, .02), east(-74.3) + 180, () => poleRack(s, 1741, 11)); b.at(spot(-70.9, -5.2, .03), east(-70.9), () => sacks(b, { wide: 3, high: 5, seed: 1467 }));
  for (const o of BOARDS) b.at(spot(o.s, -8.35, .03), east(o.s), () => board(s, o));
  // along the fronts hangs what they wore yesterday (the sky over the gorge stays free), and green from the sills
  for (const [a0, a1, up, seed] of [[-58.6, -63.6, 7.4, 811], [-76.2, -81.4, 8.4, 824], [-91.6, -97.4, 7.6, 838]] as const) { const p = spot(a0, -7.3, up), q = spot(a1, -7.3, up + .2); b.draw('line', p, 0, { seed, to: [q[0] - p[0], q[1] - p[1], q[2] - p[2]] }); for (const [a, h] of [[a0, up], [a1, up + .2]] as const) s.tube([spot(a, -8.5, h - .1), spot(a, -7.25, h)], .022, IRON, 5, true); }
  for (const [a0, up, wide, seed] of [[-52.2, 7.4, 2.8, 841], [-68.6, 6.6, 2.4, 846], [-85.4, 7, 3, 853], [-94.6, 6.4, 2.6, 859]] as const) b.draw('washing', spot(a0, -8.3, up), east(a0), { seed, wide });
  for (const [a0, up, wide, high, seed] of [[-55.6, 6.2, 1.8, 1.7, 861], [-63.8, 7.8, 1.4, 2.2, 866], [-72.6, 6, 2.2, 1.5, 871], [-76.8, 8.6, 1.6, 2, 877], [-81.6, 6.3, 1.5, 1.8, 882], [-90.4, 8.2, 2.2, 2.4, 888], [-98.2, 6.6, 1.7, 1.6, 893]] as const) b.draw('climber', spot(a0, -8.3, up), east(a0), { seed, wide, high });
  // two corners where they rest: a large one at the railing, in view of all who come in from the hall, a small one behind those who eat
  b.at(spot(-51.3, 2.95, .02), east(-51.3) + 180, () => rests(s, 1811, 7, 2)); b.at(spot(-52.9, 3.35, .02), east(-52.9), () => { s.tube([[0, 0, .5], [0, 2.1, .46]], .024, BAMBOO, 6, true); s.tube([[0, 2.04, .48], [0, 2.08, -.02]], .016, BAMBOO, 5, true); s.tube([[0, 2.08, 0], [0, 1.9, 0]], .005, IRON, 4); paperLamp(s, [0, 1.6, 0], .15, [1, .48, .12]); s.lamp({ at: [0, 1.55, -.3], colour: [1, .66, .36], power: 15, reach: 5, kind: 'lamp' }); }); b.at(spot(-52.3, 3.6, .02), east(-52.3) + 180, () => poleRack(s, 1822, 7));
  b.at(spot(-65.9, -7.6, .03), east(-65.9), () => rests(s, 1833, 5, 2));
  // the road stops here, under a lamp of its own
  b.draw('lampPost', spot(-104.8, -8.2, .03), east(-104.8) + 90, { seed: 77, open: true }); s.lamp({ at: spot(-104.8, -7.4, 3.6), colour: [1, .72, .42], power: 90, reach: 14, kind: 'lamp' });
  b.draw('rail', spot(-109.9, 1.2), east(-109.9) + 90, { seed: 9, wide: 5.6 }); b.draw('rail', spot(-109.9, -5.6), east(-109.9) + 90, { seed: 10, wide: 7.6 });
  for (const [a, from, z, up] of [[-51.6, -8.3, -52.8, 8], [-60, -8.4, -61.4, 7.4], [-70.4, -8.3, -72, 9], [-82.4, -8.4, -80.6, 7.6], [-90, -8.5, -92.4, 8.6], [-99.4, -8.5, -101, 7.2]] as const) cord(spot(a, from, up), spot(z, 3.7, 4.6), 6, .8, 3);
  // over the place before the hall, from its piers to the railing
  for (const [side, to] of [[-6.7, -36.9], [6.7, -47.2]] as const) cord([HALL.front + .1, SHELF + 6.6, HALL.z + side], spot(to, 3.7, 4.6), 8, 1.1, 2);
  for (const a of [-36.9, -47.2, -101, -92.4, -80.6, -72, -61.4, -52.8]) { const at = spot(a, 3.72); s.tube([at, [at[0], at[1] + 4.7, at[2]]], .05, IRON, 8, true); if (a === -101 || a === -72) b.at(at, east(a) + 180, () => { s.tube([[0, 4.5, 0], [0, 4.62, .5], [0, 4.5, 1]], .025, IRON, 6); s.tube([[0, 4.32, 1], [0, 4.5, 1]], .17, { scan: 'metal-green', tint: [.9, 1, .9], grime: .5 }, 12, true); s.lamp({ at: [0, 4.15, 1], colour: [1, .72, .42], power: 70, reach: 12, kind: 'lamp' }); }); }
}
/** what stops feet, as on the first street */
export const STOPS: readonly Stop[] = [...STALLS.map(([a, w]): Stop => [a, HALF - .85 - BEHIND, 0, w / 2, .5, .5]), [-102.4, -10.1, 0, 1.2, .55, .5], [-70.9, -5.7, 0, 1.2, .55, .5], [-108.1, -4.4, 0, .5, .45, 1.2], [-108.3, 1.2, 0, .5, .35, .8], [-109.9, -2.4, 0, .06, .6, 6.4]];
/** in the hall: the city's x, metres south of its middle, and the turn off the view out of it */
const within = (name: Hand[0], x: number, side: number, turn = 0, up = 0): Hand => { const { s, q } = outOf(x, HALL.z + side); return [name, s, q, 90 + turn - east(s), up]; };
/** what comes from the art sets */
export const HANDS: readonly Hand[] = [
  // they eat before the first house, and rest on the benches opposite
  ...table(-54.5, -6.2, [.2, 1.8, 3.4, 5]), ...table(-58.2, -5.9, [.9, 2.9, 4.9]), ['soup-boiler', -55.9, -7.9, 0], ['steamer', -60.9, -7.9, 10], ['steamer', -60.9, -7.9, 30, .2], ['altar', -62.6, -8, 0], ['kumquat-pot', -63.4, -8, 0],
  ['market-bench', -60.6, 3.1, 180], ['market-bench', -69.8, 3.1, 180], ['market-bench', -73.4, -7.6, 0], ['stool', -53.6, 2.2, 20], ['stool', -52.3, 1.95, 70], ['market-bench', -83.4, 3.1, 180], ['back-basket', -74.4, -7.6, 0], ['jute-sack', -76.2, -7.4, 40], ['camellia-pot', -77.4, -7.7, 0], ['tea-counter', -90, -6.9, 0], ['kumquat-pot', -92.2, -7.7, 0], ...table(-86.4, -6, [.1, 1.7, 3.3, 4.8]), ['folding-chair', -98.4, -6.9, 40], ['folding-chair', -99.2, -7.2, 80], ['rice-jar', -97.4, -7.8, 0],
  // half way down
  ['loading-basket', -71, 3, 20], ['freight-crate', -68, 3.2, 0], ['freight-crate', -68, 3.2, 8, .41], ['hamper', -73.2, 3.1, 10], ['jute-sack', -67.4, 2.9, 30], ['rice-tub', -78.8, 3.2, 0], ['rice-tub', -79.3, 3.3, 0], ['jar-crate', -81, 3.2, 10], ['jar-crate', -81, 3.2, -6, .28], ['back-basket', -65.4, -5.4, 30],
  // in the hall: loads stacked for the morning, slings and a hoist by the shutters, and a free lane down the middle
  within('sling-stand', -247.6, 1.9, 0), within('hoist', -247.7, -2, 0), within('platform-scale', -242.6, 2.6, -90), within('porters-board', -241.2, -3.6, 20), within('loading-basket', -245.9, 2.9, 30), within('loading-basket', -244.7, 2.4, 80), within('crate-sling', -245.8, -3.1, 20),
  ...[-248.6, -247.9].flatMap((x, i) => [0, .41, .82].slice(i).map((up, k) => within('freight-crate', x, 3.8 + k * .05, 90 + k * 7, up))), ...[-243.6, -242.9, -242.2].flatMap((x, i) => [0, .41, .82].slice(0, 3 - i).map((up, k) => within('freight-crate', x, -4.3, 90 - k * 8, up))),
  within('rope-coils', -246.6, 3.6, 10), within('hamper', -244.9, 3.7, 0), within('hamper', -244.3, 3.9, 40), within('back-basket', -242.9, 3.9, 0), within('jar-crate', -246.4, -4, 80), within('jar-crate', -246.4, -4, 88, .28), within('market-banner', -249.2, 1.85, 0, 2.6), within('market-banner', -249.2, -1.85, 0, 2.6), within('freight-crate', -237.6, -4.2, 70), within('freight-crate', -237.6, -4.2, 82, .41), within('jute-sack', -237, -3.6, 20), within('hamper', -238.4, 4.6, 10), within('loading-basket', -237.2, 4.4, 60),
  // before the hall, and where the road stops
  ['freight-crate', -37.4, -8.6, 0], ['freight-crate', -47.6, -9.8, 10], ['jute-sack', -47.2, -8.4, 10], ['porters-board', -46.4, -10.8, 0], ['platform-scale', -44.6, -11.6, 0], ['hamper', -48.8, -9.4, 0], ['rope-coils', -100.8, -7.8, 0], ['loading-basket', -103.8, -4.8, 30], ['freight-crate', -105.4, 2.6, 0], ['freight-crate', -105.4, 2.6, 6, .41], ['freight-crate', -104.6, 2.7, -6],
];
