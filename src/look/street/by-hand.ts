// What a street gets by hand, after the kit has dressed it: pieces of the art catalogue, each where somebody would have put it. The list goes by the
// plan's name, so whoever takes a street with streetLook() gets them by themselves.
// Nothing stands in the free way (tests/look/by-hand.test.ts holds that), and what is large stops feet and light.
import * as THREE from 'three/webgpu';
import { PROPS, openProps, type PropName, type Props } from '../catalogue/catalogue';
import { LANE_PROPS, openLane, type LaneName } from '../catalogue/lane';
import { POSTERS, openPosters, type PosterName } from '../catalogue/posters';
import { HOMES, STREET, THEATRE, openHomes, openStreet, openTheatre, type HomesName, type StreetName, type TheatreName } from '../catalogue/red-door';
import { RUIN, openRuin, type RuinName } from '../catalogue/ruin';
import { Green } from '../green/green';
import type { Block } from '../kit/block';
import type { Turned } from '../light/boxes';
import { DARK_ROCK, DARK_STREET, darkGround, darkThings, inDark } from './dark';
import { drawWire } from './dress';
import { ALONG, LANE, LANE_TURN, TERRACE, inLane, spot } from './where';

type V3 = readonly [number, number, number];
/** `turn` in degrees: 0 faces +z, 90 faces +x. `small`: it hangs, lies on something or is thin, and nothing stops at it */
export type HandName = RuinName | PosterName | LaneName | StreetName | TheatreName | HomesName | Extract<PropName, 'noodle-cart' | 'soup-boiler' | 'stool' | 'folding-chair' | 'steamer' | 'payphone' | 'tea-cart' | 'scale' | 'bin'>;
/** `deck`: the piece of ground it stands on may break away (mission 6): it is in a group of that name, which can be left out or fall */
export interface Placed { name: HandName; at: V3; turn: number; small?: boolean; deck?: string; /** leaned forwards and to its left (degrees), where it fell */ lean?: readonly [number, number] }
export const sizeOf = (name: HandName): readonly [number, number, number] => ((STREET as Record<string, { size: number[] }>)[name] ?? (THEATRE as Record<string, { size: number[] }>)[name] ?? (HOMES as Record<string, { size: number[] }>)[name] ?? (LANE_PROPS as Record<string, { size: readonly number[] }>)[name] ?? (POSTERS as Record<string, { size: readonly number[] }>)[name] ?? PROPS[name as PropName]).size as [number, number, number];
/** things along a walkway that runs in x: which, at what x, on which side, how far in from that side's rail, turned off the view inwards (degrees), how high over the boards */
const walk = (y: number, rails: readonly [number, number], list: readonly (readonly [HandName, number, 1 | -1, number, number?, number?])[]): Placed[] => list.map(([name, x, side, off, turn = 0, up]) => ({ name, at: [x, y + (up ?? 0), side > 0 ? rails[0] - off : rails[1] + off], turn: (side > 0 ? 180 : 0) + turn, small: up !== undefined || name === 'wood-stool' || name === 'folding-chair' || name === 'stool' }));
/** pots of green along its rails, close together as people put them who have no garden */
const greens = (b: Block, y: number, rails: readonly [number, number], from: readonly (readonly [number, 1 | -1, number])[]): void => { for (const [x, side, n] of from) for (let i = 0; i < n; i++) b.draw('pot', [x + i * .52 + (i % 2) * .06, y, side > 0 ? rails[0] - .32 - (i % 3) * .07 : rails[1] + .32 + (i % 3) * .07], i * 71, { seed: Math.round(x) * 7 + i * 5, high: .4 + (i * 5 % 4) * .12 }); };
const IN = ALONG.turn, OUT = IN + 180;
const FOOT = -7.82, WALL = 4.4;
export const BY_HAND: Readonly<Record<string, readonly Placed[]>> = {
  // mission 3's stair, from its foot: he starts at z 41 and looks up towards z 0
  'stair-street': [
    // the barber's, on the left
    { name: 'barber-pole', at: [-WALL + .02, FOOT + 1.5, 34.95], turn: 90, small: true },
    // tonight's plays: a stand at the foot of the steps, and bills beside the doors
    { name: 'poster-stand', at: [-WALL + .28, FOOT, 29.1], turn: 84 }, { name: 'opera-poster', at: [WALL - .02, FOOT + 1.15, 38.3], turn: -90, small: true }, { name: 'opera-poster', at: [WALL - .02, FOOT + 1.2, 33.4], turn: -90, small: true }, { name: 'opera-poster', at: [-WALL + .02, FOOT + 1.15, 44.6], turn: 90, small: true },
    // behind him, where the way ends: somebody's table with the tea still on it, and their washing
    { name: 'round-table', at: [-1.75, FOOT, 45.95], turn: 20 }, { name: 'teapot', at: [-1.88, FOOT + .798, 45.87], turn: -40, small: true }, { name: 'carved-stool', at: [-2.55, FOOT, 45.6], turn: 35, small: true }, { name: 'carved-stool', at: [-1.9, FOOT, 46.65], turn: -20, small: true }, { name: 'washing-line', at: [-3.2, FOOT, 46.4], turn: 4 },
    // three whole shops in gaps of the walls: noodles, provisions, and the post at the lower end
    { name: 'noodle-front', at: [-WALL - .72, FOOT, 32.9], turn: 90 }, { name: 'provisions-front', at: [-WALL - .72, FOOT, 39.9], turn: 90 }, { name: 'post-front', at: [2.3, FOOT, 47.72], turn: 180 },
    { name: 'camellia-pot', at: [WALL - .5, FOOT, 39.4], turn: 40 }, { name: 'tricycle', at: [WALL - .55, FOOT, 37.2], turn: 92 },
    { name: 'bicycle', at: [-WALL + .34, FOOT, 45], turn: 90 }, { name: 'wheel-sign', at: [-WALL + .02, FOOT + 2.65, 45.55], turn: 90, small: true }, { name: 'meter', at: [WALL - .02, FOOT + 1.5, 38.35], turn: -90, small: true },
    // a stall by the wall of the landing, shut for the rain, and what was left at the foot of the wall across from it
    { name: 'stall', at: [-WALL + .5, -5.1, 19.45], turn: 90 }, { name: 'meter', at: [-WALL + .02, -5.1 + 1.45, 18.2], turn: 90, small: true }, { name: 'freight-crate', at: [WALL - .3, -5.1, 20], turn: -84, small: true }, { name: 'baskets', at: [WALL - .3, -5.1 + .41, 20], turn: -70, small: true },
    // the red door's two guardians, an altar on the left of its landing and the letter boxes of the houses on the right
    { name: 'guardian', at: [-3.3, 0, .95], turn: 12 }, { name: 'guardian', at: [3.3, 0, .95], turn: -12 }, { name: 'altar', at: [-WALL + .24, 0, 2.45], turn: 90 }, { name: 'letter-boxes', at: [WALL - .02, 1.15, 2.5], turn: -90, small: true },
  ],
  // the dark street: what they had in their hands when they went, and what was on the table
  [DARK_STREET.id]: ([
    ['bin', 2.75, 2.2, 250], ['folding-chair', -2.55, 9.4, 70], ['round-table', 2.55, 16.6, 10], ['teapot', 2.45, 16.5, 60, .798], ['carved-stool', 2.5, 15.75, 25], ['carved-stool', 1.95, 17.4, -20], ['stool', -2.6, 24.4, 40], ['tea-cart', -2.45, 32.6, 222.8 + 90], ['steamer', -2.5, 41.2, 20], ['round-table', -2.55, 41, 0], ['stool', -1.85, 40.4, 60], ['folding-chair', 2.6, 49.6, 200], ['stool', 2.6, 57.4, 0], ['bin', -2.7, 64.7, 30], ['folding-chair', -2.5, 73.6, 110],
  ] as const).map(([name, u, d, turn, up]): Placed => ({ name, at: inDark(u, d, darkGround(d) + (up ?? (name === 'steamer' ? .798 : 0))), turn, small: name !== 'round-table' && name !== 'tea-cart' && name !== 'bin' })),
  // the lane behind the neighbour's house: its kitchens have no room, so they cook, eat, wash and sit out here
  [LANE]: ([
    ['bird-cages', 4, .5, 0], ['cabinet', 6.9, .36, 0], ['stove', 6.65, .34, 0, 1.07], ['rice-cooker', 7.3, .34, 20, 1.07], ['wood-stool', 8.3, .5, 70], ['square-table', 13.2, .72, 4], ['teapot', 13.05, .62, 30, .82], ['newspapers', 13.45, .85, -25, .82], ['wood-stool', 12.25, .8, 80], ['wood-stool', 14.2, .75, -65], ['house-chest', 16.2, .38, 0], ['radio', 16.2, .34, 8, .61], ['sofa', 18.2, .5, 2], ['washing-line', 21.6, .7, 3], ['cart', 24, .62, 82], ['water-tank', 26.6, .66, 0], ['bin', 28.6, .42, 5],
  ] as const).map(([name, s, q, turn, up]): Placed => ({ name, at: inLane(s, q, up ?? 0), turn: LANE_TURN + turn, small: up !== undefined || name === 'wood-stool' })),
  // mission 4's street, 7 m wide and 5.4 of it free: what the homes under the footbridges have put before their walls. The ward itself is the mission's
  'm4-ward': ([
    ['bird-cages', 18, 1, .42], ['cabinet', 21.4, 1, .36], ['radio', 21.4, 1, .36, 0, 1.07], ['wood-stool', 22.8, 1, .4, 80], ['house-chest', 26.5, 1, .34], ['fan', 26.5, 1, .34, 10, .61], ['wood-stool', 19.6, -1, .4], ['stool', 27.4, -1, .4], ['bin', 28.6, -1, .34],
    ['stove', 53.5, 1, .3, 0, .61], ['house-chest', 53.5, 1, .34], ['folding-chair', 55, 1, .38, 20], ['cabinet', 60.2, -1, .36], ['rice-cooker', 60.2, -1, .36, 15, 1.07], ['bin', 62.4, 1, .34], ['bird-cages', 66.2, -1, .42], ['house-chest', 87.6, 1, .34], ['newspapers', 87.6, 1, .34, 12, .61], ['wood-stool', 89, 1, .4, -70], ['cabinet', 94.6, -1, .36], ['stool', 93.2, -1, .42], ['bird-cages', 97, 1, .42],
  ] as const).map(([name, z, side, off, turn = 0, up]): Placed => ({ name, at: [side * (3.5 - off), up ?? 0, z], turn: -side * 90 + turn, small: up !== undefined || name.includes('stool') || name === 'folding-chair' })),
  // three walkways in the open, with rails and no houses: what people carry out where there is wind, sun and a view. `side` 1 is the rail at +z
  '15.s127': walk(211, [3.5, -4.7], [['pigeon-house', 55, 1, .62], ['washing-line', 58.4, -1, .5], ['washing-line', 60.9, -1, .55], ['sofa', 64, 1, .55], ['house-chest', 65.9, 1, .45], ['radio', 65.9, 1, .45, 0, .61], ['bird-cages', 68.2, -1, .55], ['square-table', 72, 1, .75], ['teapot', 72.2, 1, .7, 20, .82], ['wood-stool', 71, 1, .8, 80], ['wood-stool', 73, 1, .75, -75], ['water-tank', 76, -1, .75], ['aerial', 79, 1, .6], ['cart', 82, -1, .6, 88], ['folding-chair', 85, 1, .6, 170], ['folding-chair', 85.9, 1, .62, 190]]),
  '15.s135': walk(140, [2.6, -4.2], [['washing-line', 56, 1, .5], ['washing-line', 58.6, 1, .5], ['house-chest', 61, -1, .45], ['newspapers', 61, -1, .42, 15, .61], ['wood-stool', 62, -1, .5, -20], ['cabinet', 65.5, 1, .45], ['fan', 65.3, 1, .42, 10, 1.07], ['bird-cages', 73.5, -1, .55], ['folding-chair', 76, 1, .5, 175], ['stool', 77, 1, .5], ['cart', 80, -1, .55, 92], ['bin', 84, 1, .45]]),
  // the terrace before the theatre. What stands on its second deck breaks through with it in mission 6
  [TERRACE]: [
    // tonight's play: a stand by the steps, bills, the drum, and robes that air under the canopy's edge
    { name: 'poster-stand', at: spot(13.55, 1.35), turn: IN + 14 }, { name: 'opera-poster', at: spot(12.5, .02, 1.25), turn: IN, small: true }, { name: 'opera-poster', at: spot(9.2, .02, 1.3), turn: IN, small: true }, { name: 'opera-poster', at: spot(19.9, .02, 1.3), turn: IN, small: true },
    { name: 'drum', at: spot(19.1, 1.15), turn: IN - 24 }, { name: 'costume-rail', at: spot(11.2, 1.2), turn: IN + 6 }, { name: 'red-robe', at: spot(10.85, 1.2, .72), turn: IN + 60, small: true }, { name: 'blue-robe', at: spot(11.5, 1.2, .72), turn: IN + 74, small: true },
    // noodles at the railing, and something to sit on
    { name: 'noodle-cart', at: spot(10.4, 6.95), turn: OUT }, { name: 'soup-boiler', at: spot(11.05, 6.97, 1), turn: OUT + 10, small: true }, { name: 'stool', at: spot(9.9, 5.75), turn: 20, small: true }, { name: 'stool', at: spot(10.8, 5.6), turn: -35, small: true }, { name: 'stool', at: spot(11.7, 5.85), turn: 60, small: true },
    // a table for the tea a little farther on
    { name: 'round-table', at: spot(5.3, 5.55), turn: 20 }, { name: 'teapot', at: spot(5.2, 5.5, .798), turn: -40, small: true }, { name: 'carved-stool', at: spot(4.4, 5.6), turn: 35, small: true }, { name: 'carved-stool', at: spot(6.1, 5.3), turn: -50, small: true },
    // and somebody waits on the deck that will not hold
    { name: 'folding-chair', at: spot(19.6, 9.1), turn: OUT + 20, small: true, deck: 'top2' },
  ],
};
/** The theatre's side door, on the wall's stone base: the stair up to the rooms over it. Only the city's terrace has its steps (src/districts/red-door/shapes.ts, STOOP) */
(BY_HAND as Record<string, readonly Placed[]>)['red-door-side'] = [{ name: 'house-door', at: spot(21.2, .02, .71), turn: IN, small: true }, { name: 'door-lamp', at: spot(22.02, .02, 2.55), turn: IN, small: true },
  // the mask painter: masks to dry, crowns to mend, and the mirror for whoever tries one on (his awning and lamp: src/districts/red-door/shapes.ts, PAINTER)
  { name: 'masks', at: spot(5.75, .34), turn: IN + 6 }, { name: 'make-up-mirror', at: spot(7.35, .42), turn: IN }, { name: 'crowns', at: spot(8.6, .36), turn: IN - 8 }, { name: 'red-stool', at: spot(7.75, 1.35), turn: 25, small: true },
  // torn masks on the stair head's two sides, one of them beside him where he comes up, and on the bare end of the theatre's wall
  { name: 'masks-column', at: spot(19.87, 8.62, .06), turn: IN + 90, small: true }, { name: 'masks-scraps', at: spot(17.33, 8.5, .7), turn: IN - 90, small: true }, { name: 'masks-wall', at: spot(3.55, .02, .95), turn: IN, small: true }];
/** The same street after the Red Door has fallen (src/one/m3/fallen.ts): what stood on the landing at the top lies under the hill, one of the two guardians still looks out of it, and what
 *  people carried out of the theatre stands along the walls of the lower landing */
const DOWN = -5.1; (BY_HAND as Record<string, readonly Placed[]>)['stair-fallen'] = [...BY_HAND['stair-street']!.filter((q) => q.at[2] > 15), ...([
  ['drum', -3.85, 14.95, 70], ['costume-chest', -3.9, 17.1, 88], ['crowns', 3.95, 16.35, -90], ['masks', 4.2, 18.75, -90], ['red-stool', 3.2, 16.6, 20], ['pipa', -4.05, 17.95, 90], ['baskets', 3.75, 15.4, 30],
] as const).map(([name, x, z, turn]): Placed => ({ name, at: [x, DOWN, z], turn, small: name === 'red-stool' || name === 'baskets' || name === 'pipa' })),
  { name: 'guardian', at: [-.15, -2.75, 9.3], turn: 14, small: true },
  ...([[-2.3, -5.03, 14.9], [.4, -5.03, 14.9], [-3.5, -2.3, 10.4], [.2, .94, 6.2], [3.6, 4.35, 1.8], [-2.6, 6.6, -1.5], [1.2, 10.42, -8.6]] as const).map(([x, y, z], i): Placed => ({ name: 'paper-lamp', at: [x, y, z], turn: i * 50, small: true }))];
/** what the kit has itself, hung by hand: paper lanterns along the shops on the right */
const rows = (b: Block): void => { b.draw('lanterns', [WALL - .34, FOOT + 3.7, 42.2], 0, { seed: 4, open: true, to: [0, .1, -3.6] }); b.draw('lanterns', [WALL - .34, FOOT + 3.75, 38.5], 0, { seed: 7, open: true, to: [0, 0, -3.2] }); };
const FROM_KIT: Readonly<Record<string, (b: Block) => void>> = {
  'stair-street': rows, 'stair-fallen': rows,
  [DARK_STREET.id]: darkThings,
  '15.s127': (b) => greens(b, 211, [3.5, -4.7], [[56.6, 1, 6], [62.8, -1, 5], [69.4, 1, 3], [70, -1, 7], [86.8, 1, 5], [84, -1, 6]]),
  '15.s135': (b) => greens(b, 140, [2.6, -4.2], [[54.4, -1, 5], [67, 1, 6], [74.8, -1, 6], [81.4, 1, 3]]),
  // a lamp on a cord over the table, one over the stove, and a row of paper lanterns to the lane's far end
  [LANE]: (b) => { const s = b.walls, iron = { scan: 'metal-flaking', tint: [.6, .56, .52], wet: .9, grime: .8 } as const; for (const [at, up, power] of [[13.2, 2.45, 34], [7, 2.5, 24]] as const) s.at(inLane(at, 0), LANE_TURN, () => { s.tube([[0, up + .7, 0], [0, up + .8, .4], [0, up + .55, .7], [0, up + .16, .7]], .014, iron, 6); s.tube([[0, up, .7], [0, up + .16, .7]], .16, { scan: 'metal-green', tint: [.9, 1, .9], grime: .5, wet: .5 }, 12, true); s.tube([[0, up - .07, .7], [0, up, .7]], .045, { scan: 'plain', tint: [1, .74, .42], glow: .9 }, 8, true); s.lamp({ at: [0, up - .15, .75], colour: [1, .7, .4], power, reach: 8, kind: 'lamp' }); });
    const a = inLane(19.5, .5, 4), z = inLane(28.8, .5, 4.2); for (const k of [0, 1, 2]) b.draw('lanterns', a.map((v, i) => v + (z[i]! - v) * k / 3) as unknown as V3, 0, { seed: 5 + k * 3, open: true, to: a.map((v, i) => (z[i]! - v) / 3) as unknown as V3 }); },
  // lanterns from the wall to posts at the railing, and a strong lamp over the middle between them
  [TERRACE]: (b) => {
    // the cart's own lamp, on a bent iron over the counter: it lights the cook
    b.walls.at(spot(10.4, 6.95), OUT, () => { const s = b.walls, iron = { scan: 'metal-flaking', tint: [.6, .56, .52], wet: .9, grime: .8 } as const; s.tube([[-1, .9, -.3], [-1, 2.15, -.3], [-.8, 2.3, -.2], [-.35, 2.3, 0], [-.35, 2.2, 0]], .016, iron, 6); s.tube([[-.35, 2.05, 0], [-.35, 2.2, 0]], .15, { scan: 'metal-green', tint: [.9, 1, .9], grime: .5, wet: .5 }, 12, true); s.tube([[-.35, 1.97, 0], [-.35, 2.05, 0]], .045, { scan: 'plain', tint: [1, .74, .42], glow: .9 }, 8, true); s.lamp({ at: [-.35, 1.9, 0], colour: [1, .74, .46], power: 26, reach: 6, kind: 'lamp' }); });
    const s = b.walls, post = (at: V3, high: number): void => { s.tube([at, [at[0], at[1] + high, at[2]]], .045, { scan: 'metal-flaking', tint: [.8, .74, .7], wet: .9, grime: .9 }, 7); };
    for (const [from, to, q] of [[12.4, 13.4, 8.6], [7.6, 8, 7.9]] as const) { const a = spot(from, .1, 5.1), z = spot(to, q, 4.4); post(spot(to, q), 4.5); for (const k of [0, 1]) { const m = (i: number): number => a[i]! + (z[i]! - a[i]!) * k / 2, p: [number, number, number] = [m(0), m(1), m(2)]; b.draw('lanterns', p, 0, { seed: 4 + k * 3, open: true, to: [(z[0] - a[0]) / 2, (z[1] - a[1]) / 2, (z[2] - a[2]) / 2] }); } }
    for (const [at, q] of [[10.6, 8.3], [3.6, 6.9]] as const) { post(spot(at, q), 4.9); s.at(spot(at, .05, 5), IN - 90, () => drawWire(s, { ask: { wide: q - .05, out: q * .52 } })); }
  },
};
export const hangByHand = (plan: string, b: Block): void => FROM_KIT[plan]?.(b);
/** what of it stands in the way of feet and light */
export const handSolids = (plan: string): (Turned & { yaw: number })[] => (plan === DARK_STREET.id ? [...DARK_ROCK] : []).concat((BY_HAND[plan] ?? []).filter((q) => !q.small).map(({ name, at, turn }) => { const [w, h, d] = sizeOf(name), yaw = turn * Math.PI / 180; return { x: at[0], y: at[1] + h / 2, z: at[2], hx: w / 2, hy: h / 2, hz: d / 2, yaw, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }; }));
/** All of it, one mesh for each catalogue it comes from, and those once more for each deck that may fall; null for a street without a list */
export async function handMesh(plan: string): Promise<THREE.Group | null> {
  const list = BY_HAND[plan]; if (!list) return null; const all = new THREE.Group();
  const from = async (facts: object, open: () => Promise<unknown>, dirt?: number): Promise<void> => {
    const mine = list.filter((q) => q.name in facts); if (!mine.length) return; const props = await open() as Props<string>;
    for (const deck of new Set(mine.map((q) => q.deck ?? ''))) { const g = new Green(); for (const q of mine) if ((q.deck ?? '') === deck) g.at(q.at, q.turn, () => { props.put(g, q.name, dirt === undefined ? undefined : { dirt }); }, q.lean && new THREE.Quaternion().setFromEuler(new THREE.Euler(q.lean[0] * Math.PI / 180, 0, q.lean[1] * Math.PI / 180))); const m = props.mesh(g); m.name = 'ByHand'; if (deck) { const own = new THREE.Group(); own.name = `on ${deck}`; own.add(m); all.add(own); } else all.add(m); }
  };
  await Promise.all([from(STREET, openStreet), from(THEATRE, openTheatre), from(HOMES, openHomes), from(LANE_PROPS, openLane), from(POSTERS, openPosters), from(PROPS, openProps), from(RUIN, openRuin, 0.3)]); return all;
}
/** The same for whoever can't wait */
export function byHand(plan: string): THREE.Group { const g = new THREE.Group(); g.name = 'ByHand'; void handMesh(plan).then((m) => { if (m) g.add(m); }); return g; }
