// The Foundry's gear out of the art set: ladles, the crucible under the hall's roof, bed frames, pig iron, anvils, the smith's swords; and the drop hammer
// before the shut workshop, whose head goes up and falls the whole day.
import type * as THREE from 'three/webgpu';
import { CRUCIBLE_MELT, HEAD_DOWN, HEAD_UP, LADLE_MELT, openFoundry, type FoundryName } from '../../look/catalogue/foundry';
import { Green } from '../../look/green/green';
import type { V3 } from '../../look/parts/shape';
import { GATE, inHall } from './hall';
import { DEEP, FLOOR, HAMMER, HOOK, SHOPS, south, spot } from './where';

type Put = readonly [name: FoundryName, at: V3, turn: number];
const on = (name: FoundryName, s: number, q: number, more = 0): Put => [name, spot(s, q), south(s) + more];
const hall = (name: FoundryName, x: number, z: number, turn: number, up = 0): Put => [name, inHall(x, z, up), GATE.turn + turn];
/** a piece about another one's place: `off` in that one's own metres */
const within = ([, at, turn]: Put, piece: FoundryName, off: V3): Put => {
  const a = turn * Math.PI / 180;
  return [piece, [at[0] + Math.sin(a) * off[2] + Math.cos(a) * off[0], at[1] + off[1], at[2] + Math.cos(a) * off[2] - Math.sin(a) * off[0]], turn];
};
/** in a workshop: along its front and out of it, as works.ts draws it */
const shop = (i: number, name: FoundryName, x: number, z: number, up = 0): Put => { const o = SHOPS[i]!; return within([name, [o.x, FLOOR, o.z], o.turn], name, [x, up, DEEP / 2 + z]); };
/** the forges, and to which side of its hearth each has its anvil (works.ts) */
const FORGES = SHOPS.flatMap((o, i) => (o.kind === 'forge' ? [i] : [])), side = (i: number): number => ((i + 3) % 2 ? 1 : -1), SMITH = SHOPS.findIndex((o) => o.sells);
const LADLE = on('pour-ladle', 35.2, 6.8, -70), POT = hall('crucible', HOOK.x, HOOK.z, 20, HOOK.up), HAMMERS = on('drop-hammer', HAMMER.s, HAMMER.q, -90);
/** what stands before the shops and in the hall. Where one can walk it is solid in shapes.ts (ABOUT) and hall.ts */
const SET: readonly Put[] = [
  LADLE, within(LADLE, 'ladle-melt', LADLE_MELT), on('pour-ladle', 84.6, -6.2, 60), on('bed-frames', 40.6, -6.7, 88), on('bed-frames', 57.6, -6.6, 95), on('bed-frames', 69.6, 12.4, 90),
  on('scrap-heap', 58.6, 12.2, 20), HAMMERS, POT, within(POT, 'crucible-melt', CRUCIBLE_MELT), hall('pour-cart', -2.9, 21.6, 80), hall('blower', 10.9, 14.6, 180), hall('bed-frames', 10.7, 17.6, 90),
  ...FORGES.map((i) => shop(i, 'anvil', side(i) * .65, -.95)), ...FORGES.map((i) => shop(i, 'tongs-rack', side(i) * 1.35, -2.68, .6)), shop(SMITH, 'sword-rack', -side(SMITH) * 2.35, -2.35),
];
/** s from blow to blow, when it is up, and how long it falls */
const BLOW = { every: 3.4, up: 2.7, falls: .16 } as const;
/** how high its head hangs, 0 to 1 */
export function head(t: number): number {
  const k = t % BLOW.every, last = BLOW.every - BLOW.falls;
  return k < .35 ? 0 : k < BLOW.up ? (k - .35) / (BLOW.up - .35) : k < last ? 1 : 1 - ((k - last) / BLOW.falls) ** 2;
}

export async function gear(): Promise<{ things: THREE.Object3D[]; draw(dt: number): void }> {
  const props = await openFoundry(), g = new Green(), h = new Green(), dirt = .5; let t = 0;
  for (const [name, at, turn] of SET) g.at(at, turn, () => props.put(g, name, { dirt }));
  props.put(h, 'hammer-head', { dirt }); const still = props.mesh(g), falls = props.mesh(h), [, [x, foot, z], turn] = HAMMERS;
  still.name = 'gear of the Foundry'; falls.name = 'head of the drop hammer'; falls.position.set(x, foot, z); falls.rotation.y = turn * Math.PI / 180;
  return { things: [still, falls], draw(dt) { t += dt; falls.position.y = foot + HEAD_DOWN + (HEAD_UP - HEAD_DOWN) * head(t); } };
}
