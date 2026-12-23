// How the Hanging Village's first street looks (src/zone/city/district.ts): fetched when he is within 90 m of it.
import type { Solid } from '../../core/place';
import * as THREE from 'three/webgpu';
import { Block } from '../../look/kit/block';
import { Shape } from '../../look/parts/shape';
import type { Looks } from '../../zone/city/district';
import { YARD, across, yards } from './across';
import { boards, hangingWalk } from './below';
import { house, type Hung } from './houses';
import { washing } from './linen';
import { growth, rock, rockSolids } from './rock';
import { things } from './things';
import { greatRope, path, planks, ropeWork, stair, ties } from './way';
import { SECOND, STAIR, secondRow } from './second';
import { bar, kitchen, stallSolids } from './stall';
import { HOUSES, LOW, ROPES, ropeAt } from './where';
import { zone } from './zone';

/** the ropes hang a step before the rail, and nobody jumps through them */
export const solids = (): Solid[] => ROPES.flatMap((_, i) => [0, 1, 2, 3].map((k): Solid => { const y = LOW + 3 + k * 6, [x, , z] = ropeAt(i, y); return { x, y, z, hx: .26, hy: 3, hz: .26, tone: 'wall' }; }));
/** meshes of their own, so that what lies behind him or over his head is not drawn. `far`: the houses across the gap, made for no nearer than 9 m */
export function shapes(): { ropes: Shape; low: Shape; high: Shape; second: Shape; way: Shape; far: Shape; yard: Shape; awnings: Block['awnings']; goods: Block['goods']; stone: ReturnType<typeof rock>; cloth: ReturnType<typeof washing>; green: ReturnType<typeof growth>; hung: Hung[] } {
  const ropes = new Shape(), low = new Shape(), high = new Shape(), second = new Shape(), way = new Shape(), b = new Block({ plain: true, ground: YARD }), hung: Hung[] = [];
  // (the yards are seen from a step away: whole crates, not the thin ones of the far side, but leaves and cloth in the same meshes)
  const near = Object.assign(new Block({ ground: YARD }), { leaves: b.leaves, washing: b.washing, awnings: b.awnings, goods: b.goods }), yard = near.walls; across(b); yards(near, yard);
  for (const h of HOUSES) house(h.row ? high : low, h, h.row === 0, hung);
  for (const h of SECOND) house(second, h, h.row < 3, hung); secondRow(second); stair(second, STAIR);
  path(way); bar(way); kitchen(high); planks(way); stair(way); ropeWork(low); hangingWalk(low); ties(high); ROPES.forEach((_, i) => greatRope(ropes, i, 354));
  return { ropes, low, high, second, way, far: b.walls, yard, awnings: b.awnings, goods: b.goods, stone: rock(324, 366, -172, -88), cloth: washing(high, b.washing), green: growth(b.leaves), hung };
}
/** The wind on what hangs: gusts that run along the row, a slow swing, the long lines slowest of all */
const turn = new THREE.Euler(), swing = ({ at: [x, y, z], turn: t, long }: Hung) => (s: number, m: THREE.Matrix4): void => {
  const gust = .5 + .5 * Math.sin(s * .37 + z * .11) * Math.sin(s * .23 + 1.3), beat = Math.sqrt(9.81 / long), wide = .13 / Math.sqrt(long); m.makeRotationFromEuler(turn.set(wide * gust * Math.sin(s * beat + z * 1.7), t * Math.PI / 180, wide * (.3 + gust) * Math.sin(s * beat * .93 + z), 'YXZ')).setPosition(x, y, z);
};
export const load = async (): Promise<Looks> => {
  const { ropes, low, high, second, way, far, yard, awnings, goods, stone, cloth, green, hung } = shapes(), art = typeof document === 'undefined' ? null : await things();
  return { look: { shapes: { 'village-ropes': ropes, 'village-low': low, 'village-high': high, 'village-second': second, 'village-way': way, 'village-across': far, 'village-yards': yard }, rock: stone, cloth, green, awnings, goods, movers: hung.map((h) => ({ shape: h.shape, at: swing(h) })) }, lamps: [...low.lamps, ...high.lamps, ...second.lamps, ...way.lamps, ...yard.lamps, ...far.lamps], solids: [], ...(art ? { things: art.things, draw: (_: number, eye: THREE.Vector3): void => art.see(eye) } : {}), ground: { solids: [...solids(), ...rockSolids(), ...boards(), ...stallSolids()] }, zone };
};
