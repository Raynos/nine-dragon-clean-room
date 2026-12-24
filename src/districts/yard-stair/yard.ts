// Who lives in the yard under the iron stair, and what they have put round the founder's pot (iron-flower.ts): a little furnace of bricks with the pot on it, a heap of old pans, drums and boxes to sit by.
import type { Solid } from '../../core/place';
import type { Paint, Shape } from '../../look/parts/shape';
import { can, turned } from '../../look/things/make';
import { stack } from '../../look/things/market';
import type { People, Stands } from '../../zone/people';
import { spot as road } from '../foundry/where';
import { GREEN, IRON, RUST, STEEL, TINRED } from '../edge-gate-yard/paint';
import { GROUND, PIECE, POT } from './where';

const BRICK: Paint = { scan: 'concrete-stained', tint: [.95, .5, .36], grime: .8, wet: .2 }, MELT: Paint = { scan: 'plain', tint: [1, .46, .1], glow: 2.4 }, EMBERS: Paint = { scan: 'plain', tint: [1, .24, .04], glow: 1.2 };
/** where the old pans are fetched: before the shut workshop at the street's end */ export const PANS = road(PIECE.to - 5, 3.4);
const SEATS: readonly (readonly [x: number, z: number, turn: number, seed: number])[] = [[-162.6, 231.4, 10, 2], [-155.2, 230.9, -20, 5]];
/** old pans, one in the other and leaning */
function pans(s: Shape, seed: number, many: number): void { for (let i = 0; i < many; i++) { const a = (seed * 53 + i * 137) % 360, r = .24 + ((seed + i * 7) % 5) * .03; s.at([Math.sin(a) * .16 * (1 - i / many), i * .085, Math.cos(a) * .16 * (1 - i / many)], a, () => { turned(s, [0, 0, 0], [[r * .55, 0], [r * .9, .07], [r, .16], [r - .02, .16], [r * .85, .08], [0, .02]], i % 3 ? IRON : RUST, 14); s.tube([[r - .02, .14, 0], [r + .1, .19, 0], [r + .3, .2, 0]], .016, i % 2 ? STEEL : RUST, 5); }); } }
export function yard(s: Shape): void {
  s.at([POT.x, GROUND, POT.z], 0, () => {
    s.box([-.46, 0, -.46], [.46, .52, .46], BRICK, { bevel: .02, skip: 'y' }); s.box([-.2, .08, -.475], [.2, .34, -.455], EMBERS); s.box([-.475, .08, -.18], [-.455, .34, .18], EMBERS); turned(s, [0, .5, 0], [[.2, 0], [.33, .1], [.38, .3], [.4, .42], [.35, .42], [.33, .34]], IRON, 18); turned(s, [0, .5, 0], [[.34, .33], [0, .345]], MELT, 18);
    s.lamp({ at: [0, 1.5, 0], colour: [1, .52, .2], power: 60, reach: 13, kind: 'lamp' });
  });
  s.at([POT.x + 1.15, GROUND, POT.z - .2], 0, () => { pans(s, 3, 6); }); s.at([POT.x + 1.0, GROUND, POT.z + .65], 0, () => { pans(s, 8, 3); }); s.at([PANS[0], PANS[1], PANS[2]], 0, () => { pans(s, 5, 7); });
  can(s, [POT.x + .5, GROUND, POT.z - 1.15], .3, .88, GREEN, 16, RUST); can(s, [POT.x - .25, GROUND, POT.z - 1.35], .3, .88, TINRED, 16, RUST);
  for (const [x, z, turn, seed] of SEATS) s.at([x, GROUND, z], turn, () => { stack(s, 'crates', { seed, count: 2 }); });
}
/** the furnace with its drums, and the boxes */
export const yardSolids = (): Solid[] => [{ tone: 'wall', x: POT.x, y: GROUND + .45, z: POT.z, hx: .48, hy: .45, hz: .48 }, { tone: 'wall', x: POT.x + 1.1, y: GROUND + .25, z: POT.z + .1, hx: .34, hy: .25, hz: .75 }, { tone: 'wall', x: POT.x + .12, y: GROUND + .44, z: POT.z - 1.25, hx: .68, hy: .44, hz: .36 }, ...SEATS.map(([x, z]): Solid => ({ tone: 'wall', x, y: GROUND + .35, z, hx: .3, hy: .35, hz: .26 }))];

const at = (id: string, x: number, y: number, z: number, to: readonly [number, number], does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: y + .03, z }, facing: Math.atan2(to[0] - x, to[1] - z), does, role: 'watcher', dry: true, ...more });
const FLOWER = [-160.2, 224.8] as const, by = road(PIECE.to - 5.6, 1.9);
/** They stand round the southern half of the yard and leave its paths free: from the lane to the stair, and along the north to the porters' stair */
export const people: People = { rounds: [], stands: [
  at('pans', by[0], by[1], by[2], [PANS[0], PANS[2]], 'over', { voice: 'granny' }), at('smokes', ...road(PIECE.to - 11, -5), [POT.x, POT.z], 'behind', { voice: 'porter' }),
  at('watches-1', -161.4, GROUND, 230.8, FLOWER, 'up', { voice: 'tiles' }), at('watches-2', -160.2, GROUND, 231.3, FLOWER, 'points', { voice: 'shop' }), at('watches-3', -158.9, GROUND, 231, FLOWER, 'fold', { voice: 'porter' }), at('child-1', -159.6, GROUND, 230.1, FLOWER, 'up', { child: true }),
  at('eats', -156.1, GROUND, 230.4, FLOWER, 'bowl', { voice: 'porter' }), at('laughs', -155.3, GROUND, 229.4, [-156.1, 230.4], 'laughs', { voice: 'granny' }), at('washing', -147.4, GROUND, 232.1, [-147.2, 230.8], 'fold', { voice: 'granny' }), at('talks-1', -144.4, GROUND, 234.9, [-143.3, 235.2], 'tells', { voice: 'shop' }), at('talks-2', -143.2, GROUND, 235.3, [-144.4, 234.9], 'chats', { voice: 'tiles' }),
] };
