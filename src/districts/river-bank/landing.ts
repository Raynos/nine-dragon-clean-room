// The night fishers' landing, on the river's side of the numbered shops: planks along the kerb from the lift tower's foot to the fall, nets that dry on poles, a table of fish on ice, a stove with
// two seats, lanterns on posts at the water, a bird on two of them; and over there, before the bare piers, a cord of lanterns and the foot of the lift net (it moves: rafts.ts).
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { lantern } from '../../look/parts/parts';
import { dice } from '../../look/stand/street';
import { ball, plain, turned } from '../../look/things/make';
import { LIFT, LIT, OVER, ashore, toWater } from '../riverside/fishers';
import { BANK, STREET as Y, by, over } from '../riverside/where';
import { bird } from './bird';

const WOOD: Paint = { scan: 'wood-planks', tint: [.8, .66, .46], grime: .7, wet: .45 }, POST: Paint = { scan: 'wood-dark', tint: [.62, .48, .34], grime: .6, wet: .4 }, CANE: Paint = { scan: 'wood-planks', tint: [.95, .9, .6], grime: .5, wet: .3 }, TWINE = plain([.34, .27, .15], { grime: .3 }), CORK = plain([.5, .26, .08]), CLAY = plain([.34, .16, .08], { grime: .5 }), IRON = plain([.03, .035, .04], { wet: .5 }), COAL = plain([1, .3, .05], { glow: .7 });
export const DEG = 180 / Math.PI;
/** the planks: from z to z, from so far behind the kerb to so far */
export const PLANKS = [/* (as far as the trodden way) */ { z0: -28.4, z1: -25, from: .35, to: 5.2 }, { z0: -25, z1: -18.8, from: .35, to: 3 }, { z0: -18.8, z1: -16.4, from: .35, to: 2.2 }, { z0: -16.4, z1: -8.8, from: .35, to: 4.1 }, { z0: -8.8, z1: 7.4, from: .35, to: 1.75 }] as const;
/** z, and m behind the kerb */
export const RACKS = [[-23.7, 3.8], [-20.4, 3.6], [-8.9, 4.7]] as const, TABLE = [-11.9, 4.7] as const, STOVE = [-17, 4.6] as const, STOOLS = [[-18, 4.2], [-16.1, 4.4]] as const;
/** out of the Drowned Market's catalogue: name, z, m behind the kerb, turned from looking at the water by (degrees) */
export const MARKET = [['dried-stall', -14.3, 5.2, 0], ['buckets', -10.6, 4.3, 20], ['fish-crate', -13.15, 4.4, 80], ['eel-trap', -22, 3.7, 70], ['eel-trap', -22.1, 4.1, 85], ['buckets', -25.1, 3.7, 0], ['fish-crate', -18.9, 3.6, 30], ['fish-crate', -46, .75, 60], ['eel-trap', -47, .8, 100], ['buckets', -65.1, .7, 0]] as const;

/** draws at a place of the bank, its front to the water */ const there = (s: Shape, [z, inland]: readonly [number, number], turn: number, draw: () => void): void => { const p = ashore(z, inland); s.at([p.x, Y, p.z], toWater(z) * DEG + turn, draw); };
function planks(s: Shape): void {
  const r = dice(83); for (const { z0, z1, from, to } of PLANKS) for (let z = z0; z < z1; z += .27) there(s, [z + .13, 0], 0, () => { if (r() < .05) return; const v = .7 + r() * .5, y = .035 + r() * .02; s.box([-.122, 0, -to - r() * .22], [.122, y, -from + r() * .1], { ...WOOD, tint: [.8 * v, .66 * v, .46 * v] }, { skip: 'y' }); s.quad([-.122, y, -from], [.122, y, -from], [.122, y, -to], [-.122, y, -to], { ...WOOD, tint: [.8 * v, .66 * v, .46 * v] }, { normal: [0, 1, 0], u0: r() * 3, v0: r() * 3 }); });
}
function post(s: Shape, i: number): void { s.tube([[0, 0, 0], [.02, 1.1, 0], [0, 2.05, .02]], .055, POST, 7, true); s.tube([[0, 1.95, 0], [0, 2.02, .45]], .025, POST, 6, true); s.tube([[-.07, .75, 0], [.07, .78, 0]], .06, TWINE, 6, true); s.at([0, 1.6, .42], 0, () => { const n = s.lamps.length; lantern(s, { size: .19, colour: i % 3 ? [1, .5, .13] : [1, .2, .08] }); /* (only the landing's own give real light: up the river there are the street's lamps) */ if (LIT[i]! < -22) s.lamps.length = n; }); }
/** two poles, a bar and a net thrown over it, corks along its lower edge */
function rack(s: Shape, n: number): void {
  for (const x of [-1.25, 1.25]) { s.tube([[x, 0, -.35], [x * .97, 2.15, .02]], .035, CANE, 6, true); s.tube([[x, 0, .35], [x * .97, 2.15, -.02]], .035, CANE, 6, true); } s.tube([[-1.5, 2.08, 0], [1.5, 2.1, 0]], .035, CANE, 6, true);
  const at = (u: number, v: number): V3 => [-1.12 + u * 2.24, 2.1 - v * (1.5 + .16 * Math.sin(u * 7 + n)), .05 + .16 * v + .07 * Math.sin(u * 11 + n * 2) * v];
  for (let i = 0; i <= 14; i++) s.tube(Array.from({ length: 7 }, (_, k) => at(i / 14, k / 6)), .008, TWINE, 3); for (let k = 0; k <= 10; k++) s.tube(Array.from({ length: 9 }, (_, i) => at(i / 8, k / 10)), .008, TWINE, 3); for (let i = 0; i <= 7; i++) ball(s, at(i / 7, 1), .045, CORK, 6);
}
function stove(s: Shape): void { turned(s, [0, 0, 0], [[.2, 0], [.27, .1], [.25, .42], [.2, .46]], CLAY, 14); for (let i = 0; i < 5; i++) ball(s, [Math.cos(i * 2.4) * .1, .43, Math.sin(i * 2.4) * .1], .055, COAL, 6); s.box([-.09, .1, .22], [.09, .24, .275], COAL); turned(s, [0, .5, 0], [[.1, 0], [.21, .06], [.22, .24], [.18, .25]], IRON, 14); s.lamp({ at: [0, .75, .35], colour: [1, .4, .12], power: 9, reach: 4.5, kind: 'lamp' }); }
export function landing(s: Shape): void {
  planks(s); for (const [i, z] of LIT.entries()) { there(s, [z, .12], 0, () => { post(s, i); }); if (z === -20.6 || z === -1.4) there(s, [z, .12], 0, () => { s.at([0, 2.05, .02], 60, () => { bird(s, { wide: z < -10 }); }); }); }
  for (const [i, at] of RACKS.entries()) there(s, at, i === 1 ? 12 : -6, () => { rack(s, i); });
  // the table under the fish: two trestles and three boards (what lies on it: MARKET's own ice, look.ts)
  there(s, TABLE, 0, () => { s.box([-.95, .82, -.5], [.95, .9, .5], WOOD, { bevel: .01 }); for (const x of [-.75, .75]) for (const z of [-.38, .38]) s.box([x - .04, 0, z - .04], [x + .04, .82, z + .04], POST); });
  there(s, STOVE, 0, () => { stove(s); }); for (const at of STOOLS) there(s, at, 20, () => { s.box([-.2, 0, -.2], [.2, .42, .2], WOOD, { bevel: .015 }); });
  // over there: poles, a cord that sags, and its lanterns. They give no light of their own, there is nobody; what counts is what lies in the water
  const n = s.lamps.length, p = (z: number, y: number): V3 => { const q = by(z, BANK + .7); return [q.x, Y + y, q.z]; }; for (let z = -28.35; z < 8; z += 5.4) s.tube([p(z, 0), p(z, 3.05)], .045, CANE, 6, true);
  for (let z = -28.35; z < 2.5; z += 5.4) s.tube([0, .25, .5, .75, 1].map((k) => p(z + 5.4 * k, 3 - 1.2 * k * (1 - k))), .009, TWINE, 3); const cord = (z: number): number => { const k = ((z + 28.35) / 5.4) % 1; return 3 - 1.2 * k * (1 - k); };
  for (const [i, z] of OVER.entries()) s.at(p(z, cord(z) - .46), 0, () => { lantern(s, { size: .2, colour: i % 3 ? [1, .5, .13] : [1, .2, .08] }); });
  // the lift net's foot: two short posts with a beam on which its boom turns
  { const q = by(LIFT.z, LIFT.out); s.at([q.x, Y, q.z], over(LIFT.z) * DEG, () => { for (const x of [-.85, .85]) s.tube([[x, 0, 0], [x, .85, 0]], .09, POST, 7, true); s.tube([[-1.15, .8, 0], [1.15, .8, 0]], .06, CANE, 7, true); }); } s.lamps.length = n;
}
/** what of it is solid */
export const landingSolids = (): Solid[] => {
  const box = ([z, inland]: readonly [number, number], hx: number, high: number, hz: number, turn = 0): Solid => { const p = ashore(z, inland), a = (toWater(z) + turn / DEG) / 2; return { tone: 'wall', x: p.x, y: Y + high / 2, z: p.z, hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }; };
  return [...LIT.map((z) => box([z, .12], .08, 2, .08)), ...RACKS.map((at, i) => box(at, 1.3, 2.1, .25, i === 1 ? 12 : -6)), box(TABLE, .95, 1, .5), box(STOVE, .25, .75, .25), ...STOOLS.map((at) => box(at, .18, .42, .18, 20))];
};
