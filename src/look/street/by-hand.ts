// What a street gets by hand, after the kit has dressed it: pieces of the art catalogue, each where somebody would have put it. The list goes by the
// plan's name, so whoever takes a street with streetLook() gets them by themselves.
// Nothing stands in the free way (tests/look/by-hand.test.ts holds that), and what is large stops feet and light.
import * as THREE from 'three/webgpu';
import { PROPS, openProps, type PropName, type Props } from '../catalogue/catalogue';
import { STREET, THEATRE, openStreet, openTheatre, type StreetName, type TheatreName } from '../catalogue/red-door';
import { Green } from '../green/green';
import type { Block } from '../kit/block';
import type { Turned } from '../light/boxes';
import { DARK_STREET, darkGround, darkThings, inDark } from './dark';
import { drawWire } from './dress';
import { ALONG, TERRACE, spot } from './where';

type V3 = readonly [number, number, number];
/** `turn` in degrees: 0 faces +z, 90 faces +x. `small`: it hangs, lies on something or is thin, and nothing stops at it */
export type HandName = StreetName | TheatreName | Extract<PropName, 'noodle-cart' | 'soup-boiler' | 'stool' | 'folding-chair' | 'steamer' | 'payphone' | 'tea-cart' | 'scale' | 'bin'>;
/** `deck`: the piece of ground it stands on may break away (mission 6): it is in a group of that name, which can be left out or fall */
export interface Placed { name: HandName; at: V3; turn: number; small?: boolean; deck?: string }
export const sizeOf = (name: HandName): readonly [number, number, number] => ((STREET as Record<string, { size: number[] }>)[name] ?? (THEATRE as Record<string, { size: number[] }>)[name] ?? PROPS[name as PropName]).size as [number, number, number];
const IN = ALONG.turn, OUT = IN + 180;
const FOOT = -7.82, WALL = 4.4;
export const BY_HAND: Readonly<Record<string, readonly Placed[]>> = {
  // mission 3's stair, from its foot: he starts at z 41 and looks up towards z 0
  'stair-street': [
    // the barber's, on the left
    { name: 'barber-pole', at: [-WALL + .02, FOOT + 1.5, 34.2], turn: 90, small: true },
    // tonight's plays: a stand at the foot of the steps, and bills beside the doors
    { name: 'poster-stand', at: [-WALL + .28, FOOT, 29.1], turn: 84 }, { name: 'opera-poster', at: [WALL - .02, FOOT + 1.15, 38.3], turn: -90, small: true }, { name: 'opera-poster', at: [WALL - .02, FOOT + 1.2, 33.4], turn: -90, small: true }, { name: 'opera-poster', at: [-WALL + .02, FOOT + 1.15, 44.6], turn: 90, small: true },
    // behind him, where the way ends: somebody's table with the tea still on it, and their washing
    { name: 'round-table', at: [2.75, FOOT, 45.5], turn: 20 }, { name: 'teapot', at: [2.62, FOOT + .798, 45.42], turn: -40, small: true }, { name: 'carved-stool', at: [1.95, FOOT, 46.05], turn: 35, small: true }, { name: 'carved-stool', at: [3.55, FOOT, 44.85], turn: -20, small: true }, { name: 'washing-line', at: [-2.7, FOOT, 46.4], turn: 4 },
  ],
  // the dark street: what they had in their hands when they went, and what was on the table
  [DARK_STREET.id]: ([
    ['bin', 2.75, 2.2, 250], ['folding-chair', -2.55, 9.4, 70], ['round-table', 2.55, 16.6, 10], ['teapot', 2.45, 16.5, 60, .798], ['carved-stool', 2.5, 15.75, 25], ['carved-stool', 1.95, 17.4, -20], ['stool', -2.6, 24.4, 40], ['tea-cart', -2.45, 32.6, 222.8 + 90], ['steamer', -2.5, 41.2, 20], ['round-table', -2.55, 41, 0], ['stool', -1.85, 40.4, 60], ['folding-chair', 2.6, 49.6, 200], ['stool', 2.6, 57.4, 0], ['bin', -2.7, 64.7, 30], ['folding-chair', -2.5, 73.6, 110],
  ] as const).map(([name, u, d, turn, up]): Placed => ({ name, at: inDark(u, d, darkGround(d) + (up ?? (name === 'steamer' ? .798 : 0))), turn, small: name !== 'round-table' && name !== 'tea-cart' && name !== 'bin' })),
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
/** what the kit has itself, hung by hand: paper lanterns along the shops on the right */
const FROM_KIT: Readonly<Record<string, (b: Block) => void>> = {
  'stair-street': (b) => { b.draw('lanterns', [WALL - .34, FOOT + 3.7, 42.2], 0, { seed: 4, open: true, to: [0, .1, -3.6] }); b.draw('lanterns', [WALL - .34, FOOT + 3.75, 38.5], 0, { seed: 7, open: true, to: [0, 0, -3.2] }); },
  [DARK_STREET.id]: darkThings,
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
export const handSolids = (plan: string): (Turned & { yaw: number })[] => (BY_HAND[plan] ?? []).filter((q) => !q.small).map(({ name, at, turn }) => { const [w, h, d] = sizeOf(name), yaw = turn * Math.PI / 180; return { x: at[0], y: at[1] + h / 2, z: at[2], hx: w / 2, hy: h / 2, hz: d / 2, yaw, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }; });
/** All of it, one mesh for each catalogue it comes from, and those once more for each deck that may fall; null for a street without a list */
export async function handMesh(plan: string): Promise<THREE.Group | null> {
  const list = BY_HAND[plan]; if (!list) return null; const all = new THREE.Group();
  const from = async (facts: object, open: () => Promise<unknown>): Promise<void> => {
    const mine = list.filter((q) => q.name in facts); if (!mine.length) return; const props = await open() as Props<string>;
    for (const deck of new Set(mine.map((q) => q.deck ?? ''))) { const g = new Green(); for (const q of mine) if ((q.deck ?? '') === deck) g.at(q.at, q.turn, () => { props.put(g, q.name); }); const m = props.mesh(g); m.name = 'ByHand'; if (deck) { const own = new THREE.Group(); own.name = `on ${deck}`; own.add(m); all.add(own); } else all.add(m); }
  };
  await Promise.all([from(STREET, openStreet), from(THEATRE, openTheatre), from(PROPS, openProps)]); return all;
}
/** The same for whoever can't wait */
export function byHand(plan: string): THREE.Group { const g = new THREE.Group(); g.name = 'ByHand'; void handMesh(plan).then((m) => { if (m) g.add(m); }); return g; }
