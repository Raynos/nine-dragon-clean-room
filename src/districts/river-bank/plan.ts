// The river's eastern bank, from Riverside's southern bridge to the Foundry's back: 180 m along the water, past the backs of the first houses and the place where the
// river falls into the gorge, and on under the edge of the Foundry's deck. The houses, the two walls and the ground are the city's; here is what makes a way of it.
import type { Solid } from '../../core/place';
import { DOOR as LIFT_GATE, STANDS as LIFT } from '../gorge-lift/where';
import { GATE as LOW_GATE, STANDS as LOW } from '../low-road/where';
import { GATE as EAST_GATE, STANDS as EAST } from '../low-road-east/where';
import { BANK, STREET, by } from '../riverside/where';
import { STANDS as TOWER } from '../tower-lift/where';

export const Y = STREET;
type P = readonly [x: number, z: number];
/** the middle of the trodden way: it keeps to the water, goes behind the three houses that stand in it, and comes to the passage through the Foundry's workshop */
export const WAY: readonly P[] = [[-42.2, -72.4], [-43.8, -64], [-46.9, -56], [-50.2, -47.6], [-51.6, -43], [-51.7, -36.2], [-51.9, -33.4], [-53.4, -32.3], [-55.8, -28.6], [-54.6, -21.5], [-50, -15.5], [-49.9, -4], [-50.6, 8], [-49.8, 19], [-48.9, 28], [-50.6, 35], [-55.6, 40], [-55, 47], [-53.4, 54], [-52.6, 63], [-51.7, 71], [-51.6, 78.5], [-48.6, 88], [-45.7, 98], [-43.4, 104.6], [-43, 107.3]];
export const WIDE = 3.1;
/** the end of the deck of the way through the workshop: it lies a metre over the bank */ export const DOOR = { x: -45.6, z: 107.62, deck: 65.03 } as const;

/** the edge of the bank at `z`, a hand behind the water */
const shore = (z: number): P => { let at = z; for (let i = 0; i < 6; i++) at += z - by(at, -BANK - .1).z; return [by(at, -BANK - .1).x, z]; };
/** the kerb at the water, from the way in to where the river falls */ export const KERB: readonly P[] = Array.from({ length: 27 }, (_, i) => shore(-72 + 3 * i));
/** An iron rail: from the fall round the corner over the gorge, and on along it to the Foundry's deck. Behind it lies a drop of 50 m */
export const RAIL: readonly P[] = [KERB.at(-1)!, [-71.4, 10.2], [-66, 11.4], [-65.9, 41.4], [-62.1, 41.9]];
/** the deck's edge, a metre over the bank, and a rail on it: up there is the street behind the Foundry's gate, which nobody has dressed yet */
export const LEDGE: readonly P[] = [[-62.1, 41.9], [-61.6, 49.7], [-60, 57.5], [-58.7, 65], [-57.2, 72.6], [-55.4, 79.4]];
/** boards on the deck behind the workshops, from the wall's gap to the passage */ export const BACKS: readonly P[] = [[-55.4, 79.4], [-52.8, 86.4], [-50.5, 94.8], [-48.7, 102.6], [-48.1, 105.55]];
/** Boards wherever one could get in between the houses: from each house's corner to the next */
export const FENCES: readonly (readonly [P, P])[] = [
  [[-39.6, -72.4], [-39.7, -70]], [[-39.4, -64.6], [-44.2, -59.5]], [[-44.8, -52.9], [-49.7, -43.1]], /* (between these two houses one comes to the gate in the tower's foot: ../tower-lift) */ ...(TOWER ? [] : [[[-49.3, -34.4], [-50, -31.3]]] as const), [[-44.8, -25.4], [-40.4, -23]], [[-41.2, 31], [-43, 36.9]],
  /* (a gate in it, to the low road) */ ...(LOW ? [[[-51.1, 47.6], LOW_GATE[0]], [LOW_GATE[1], [-49.8, 55.3]]] as const : [[[-51.1, 47.6], [-49.8, 55.3]]] as const), [[-48.5, 64], [-48.8, 76.5]], /* (a gate in it, to the low road's eastern half) */ ...(EAST ? [[[-44.4, 79.5], EAST_GATE[0]], [EAST_GATE[1], [-42.7, 90]]] as const : [[[-44.4, 79.5], [-42.7, 90]]] as const), [[-42.7, 90], [-41, 100]], /* (a gate in it, to the quay under the dyers' lift) */ ...(LIFT ? [[[-41, 100], LIFT_GATE[0]], [LIFT_GATE[1], [-40.6, 111.6]]] as const : [[[-41, 100], [-40.6, 111.6]]] as const), [[-40.6, 111.6], [-47.6, 112.3]], [[-47.6, 112.3], [-47.9, 109.8]],
];
/** lamps on posts: x, z, and the way the arm points (degrees, 0 to the south) */
export const LAMPS: readonly (readonly [x: number, z: number, turn: number])[] = [[-47.4, -63, 60], [-54.6, -46.4, 80], [-57.2, -27.6, 60], [-52.9, -7.6, 90], [-46.6, 12.6, -90], [-65.4, 13.4, 60], [-58.6, 37.6, 60], [-58.2, 54, 90], [-55.4, 69, 90], [-43.7, 85, -90], [-42.2, 102, -70]];

/** things out of the catalogues: name, x, z, turned by (degrees) */
export const RIVERS = [['row-boat-up', -58.6, -39.4, 70], ['oar-pair', -49.9, -38.6, 90], ['bollard', -56.4, -42.6, 0], ['bollard', -48.6, -59.6, 0], ['reed-basket', -49.9, -40.8, 90], ['reed-basket', -49.8, -42, 85], ['river-anchor', -60.4, -25.6, 30], ['slung-crate', -46.4, -21.9, 0], ['quay-shelf', -46.3, 6.4, -90], ['packed-bags', -56.6, 35.9, 10], ['long-chest', -51.75, 30.6, 96], ['driftwood', -66.4, -18.6, 60]] as const;
export const LANES = [['freight-crate', -44.4, -57, 40], ['freight-crate', -44.9, -56.4, 52], ['bicycle', -52.8, -14.3, 92], ['altar', -52.95, -10.6, 90], ['kumquat-pot', -55.35, 5, 0], ['kumquat-pot', -55.35, 9.2, 0], ['jar-crate', -47.2, 9.4, 80], ['tricycle', -49.7, 58.4, 82], ['baskets', -49.6, 60.4, 20], ['baskets', -49.3, 61, 65], ['freight-crate', -45.9, 82.3, 65], ['freight-crate', -45, 81.4, 80], ['jar-crate', -41.9, 95.4, 88], ['tricycle', -42.1, 98.2, 95]] as const;
export const QUAYS = [['wet-nets', -47.6, -48.4, 65], ['cracked-jar', -54.6, -17, 0], ['wet-nets', -62.7, 14.9, 100], ['cracked-jar', -42.6, 93.4, 40]] as const;
/** seats: a crate each, by the lamp at the fall and by the last fence */ export const SEATS: readonly P[] = [[-62.7, 17.2], [-61.9, 18.3], [-45, 81.4]];

/** every bend is cut off twice: he walks a way, not a string of straight lines */
const round = (l: readonly P[]): P[] => { const out: P[] = [l[0]!]; for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i]!, l[i + 1]!]; for (const k of [.25, .75]) out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } return [...out, l.at(-1)!]; };
export const LINE: readonly P[] = round(round(WAY));

/** a wall from `a` to `b`, from y0 to y1, so thick */
const run = ([ax, az]: P, [bx, bz]: P, y0: number, y1: number, thick: number): Solid => { const turn = Math.atan2(-(bz - az), bx - ax) / 2; return { tone: 'wall', x: (ax + bx) / 2, y: (y0 + y1) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + thick / 2, hy: (y1 - y0) / 2, hz: thick / 2, rot: { x: 0, y: Math.sin(turn), z: 0, w: Math.cos(turn) } }; };
export const pairs = (l: readonly P[]): (readonly [P, P])[] => l.slice(1).map((b, i) => [l[i]!, b] as const);
/** the steps down from the workshop's deck: how many, how deep each, half as wide, and the way they go down (radians) */ export const STEPS = { n: 6, run: .3, half: 1.7, turn: 96.7 * Math.PI / 180 } as const;
export const RISE = (DOOR.deck - Y) / STEPS.n;
/** m that the top step reaches in under the deck: between the two was a crack of 20 cm. He stepped over it, but the felt floor ended there, and with it every arrow along the bank */ export const UNDER = .45;
/** `out` metres down from the deck's end */ export const down = (out: number): P => [DOOR.x + Math.sin(STEPS.turn) * out, DOOR.z + Math.cos(STEPS.turn) * out];
/** over the rail at the gorge, end to end, what nobody sees: it holds him on foot, and him alone (src/core/physics.ts, `edge`). The sampled ones (tools/zone/rails.mjs) had gaps, and he leapt through one */
export const guards = (): Solid[] => pairs(RAIL).map(([a, b]) => { const s = run(a, b, Y + 1.12, Y + 6, .1), yaw = 2 * Math.atan2(s.rot!.y, s.rot!.w), [x, z]: P = a[1] < 10.5 ? [-67, 6] : [-60, 30]; return { ...s, edge: (s.x - x) * Math.sin(yaw) + (s.z - z) * Math.cos(yaw) > 0 ? 1 : -1 }; });
/** The ground along the kerb, 3 m wide: the city's rock ends up to a metre short of it, and beyond lies the river's bed, 4 m down */
const verge = (): Solid[] => pairs(KERB).map(([a, b]) => { const s = run(a, b, Y - .5, Y, 3), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { ...s, tone: 'floor', hx: l / 2 + 1.5, x: s.x + (b[1] - a[1]) / l * 1.35, z: s.z - (b[0] - a[0]) / l * 1.35 }; });
export const solids = (tall: number): Solid[] => [
  ...verge(),
  ...guards(),
  ...pairs(RAIL).map(([a, b]) => run(a, b, Y - .1, Y + 1.12, .12)), ...pairs(LEDGE).map(([a, b]) => run(a, b, Y + .9, Y + 2.12, .12)), ...pairs(BACKS).map(([a, b]) => run(a, b, Y + .9, Y + 1 + tall, .12)), ...FENCES.map(([a, b]) => run(a, b, Y - .1, Y + tall, .12)),
  ...Array.from({ length: STEPS.n - 1 }, (_, i): Solid => { const back = i ? 0 : UNDER, [x, z] = down((i + .5) * STEPS.run - back / 2), a = STEPS.turn / 2, high = (STEPS.n - 1 - i) * RISE; return { tone: 'floor', x, y: Y + high / 2, z, hx: STEPS.half, hy: high / 2, hz: (STEPS.run + back) / 2, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }; }),
];
/** the bank seen from above: along the water and the deck's edge, and back along the houses and fences */
export const FLOOR: readonly P[] = [...KERB.map(([x, z]): P => [x - .6, z]), ...RAIL.slice(1), ...LEDGE.slice(1), ...BACKS.slice(1), [-45.9, 105.6], [-45.9, 109.8], [-47.6, 112.3], [-40.6, 111.6], [-41, 100], [-42.7, 90], [-44.4, 78], [-48.8, 76.5], [-48.5, 64], [-41, 60], [-41, 40], [-40, 30], [-46, 10], [-45, -10], [-40.4, -23], [-41.8, -34], [-41.8, -44], [-39, -56], [-39.4, -64.6], [-39.6, -72]];
