// The way behind the shops: under the houses, between their back walls and the rock. What the shops and the boat people keep there stands behind the posts,
// against the rock, so that the way itself stays 3.4 m wide. There is no lamp: a few paper lanterns glow, and light comes out under two of the shutters.
import { RIVERSIDE, type RiversideName } from '../../look/catalogue/riverside';
import { line } from '../../look/doors/hanging';
import { cat } from '../../look/kit/climb-wall';
import { lantern } from '../../look/parts/parts';
import type { Paint, Shape } from '../../look/parts/shape';
import { stack } from '../../look/things/market';
import { netting } from './quay';
import { STREET, arcade } from './where';

const RAD = 180 / Math.PI, FLOOR = STREET + 0.03, /** under the houses */ CEILING = 66.9;
/** m from the arcade's middle to the rock behind the houses, measured on the city's own piece: from south to north */
const ROCK: readonly (readonly [z: number, q: number])[] = [[-73, 9.95], [-84, 9.95], [-88, 10.15], [-98, 10.35], [-106, 10.55], [-114, 10.65], [-126, 10.65]];
const rock = (z: number): number => { const i = Math.max(1, ROCK.findIndex((p) => p[0] <= z)), [a, p] = ROCK[i - 1]!, [b, q] = ROCK[i]!; return p + ((q - p) * (z - a)) / (b - a); };
/** `off` metres before the rock */
export const before = (z: number, off: number): readonly [x: number, z: number] => arcade(z, rock(z) - off);
/** radians by which a thing is turned that stands with its back to the rock */
export const outwards = (z: number): number => { const [ax, az] = arcade(z, 1), [bx, bz] = arcade(z, 0); return Math.atan2(bx - ax, bz - az); };

/** out of Riverside's set (things.ts): two boats keel up, their oars, a chest and baskets */
export const KEPT: readonly (readonly [name: RiversideName, z: number, off: number, turn: number])[] = [
  ['row-boat-up', -83.6, 0.85, 2], ['oar-pair', -86.8, 0.25, 0], ['row-boat-up', -107.3, 0.9, -3], ['oar-pair', -104, 0.25, 0], ['long-chest', -99.35, 2.43, 0], ['reed-basket', -120.6, 0.55, 20], ['reed-basket', -91.4, 0.6, -15], ['reed-basket', -103, 0.6, 8]];
const STACKS: readonly (readonly [of: 'crates' | 'baskets' | 'mixed', z: number, off: number, count: number])[] = [['baskets', -75.6, 2, 5], ['crates', -96.3, 2.35, 4], ['mixed', -112.3, 0.5, 6], ['mixed', -119.9, 2.65, 5]];
const /** two between the posts, two on the rock */ NETS: readonly (readonly [z: number, off: number, wide: number])[] = [[-80.3, 2.1, 2.2], [-89.9, 0.22, 2.6], [-115.7, 2.8, 3.4], [-123.5, 0.22, 2.8]], LANTERNS = [-80.3, -90.3, -99.4, -111.4, -120];
/** under which shutters somebody still has a light on */
const CRACKS: readonly (readonly [z: number, wide: number])[] = [[-86.8, 2.06], [-124.3, 2.04]];
const DRY: Paint = { scan: 'plain', tint: [0.5, 0.56, 0.42], wet: 0.1 }, ROPE: Paint = { scan: 'plain', tint: [0.2, 0.15, 0.09], wet: 0.1 }, WARM: Paint = { scan: 'plain', tint: [1, 0.56, 0.2], glow: 0.3 };

export function back(s: Shape): void {
  const at = (z: number, off: number, draw: () => void, y = FLOOR): void => { const [x, w] = before(z, off); s.at([x, y, w], outwards(z) * RAD, draw); };
  for (const [i, [of, z, off, count]] of STACKS.entries()) at(z, off, () => stack(s, of, { seed: 31 + i * 7, count }));
  for (const [i, [z, off, wide]] of NETS.entries()) at(z, off, () => netting(s, wide, 3 + i * 5, DRY));
  // the week's washing, over the basket
  const [ax, az] = before(-101.2, 1.85), [bx, bz] = before(-104.4, 1.85); line(s, [ax, 66.45, az], [bx, 66.45, bz], { seed: 12 });
  for (const z of LANTERNS) { const [x, w] = arcade(z, 7.85); s.tube([[x, 66.68, w], [x, CEILING, w]], 0.008, ROPE, 4); s.at([x, 66.54, w], 0, () => lantern(s, { size: 0.16, colour: [1, 0.5, 0.18] })); }
  for (const [z, wide] of CRACKS) { const [x, w] = arcade(z, 4.12), h = wide / 2; s.at([x, STREET, w], outwards(z) * RAD + 180, () => s.quad([-h, 0.045, 0], [h, 0.045, 0], [h, 0.075, 0], [-h, 0.075, 0], WARM)); }
  // it sits on the chest, under the lantern, and looks who comes in
  at(-99.7, 2.4, () => cat(s, 4), FLOOR + 0.53);
}
/** what of it stands in his way */
export function backBlocks(): { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }[] {
  const box = (z: number, off: number, turn: number, [w, h, d]: readonly number[]) => { const [x, at] = before(z, off); return { x, y: FLOOR + h! / 2, z: at, hx: w! / 2, hy: h! / 2, hz: d! / 2, yaw: outwards(z) + turn / RAD }; };
  return [...KEPT.map(([name, z, off, turn]) => box(z, off, turn, RIVERSIDE[name].size)), ...STACKS.map(([, z, off]) => box(z, off, 0, [1.3, 0.8, 0.64])), ...NETS.filter(([, off]) => off > 1).map(([z, off, wide]) => box(z, off, 0, [wide, 2.3, 0.12]))];
}
