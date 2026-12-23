// The Foundry's gear out of the art set: ladles, the crucible under the hall's roof, bed frames, pig iron, anvils, the smith's swords; and the drop hammer
// before the shut workshop, whose head goes up and falls the whole day.
import type * as THREE from 'three/webgpu';
import { CRUCIBLE_MELT, HEAD_DOWN, HEAD_UP, LADLE_MELT, openFoundry, type FoundryName } from '../../look/catalogue/foundry';
import { LIP_DROP, openSlag, type SlagName } from '../../look/catalogue/slag';
import { Green } from '../../look/green/green';
import type { V3 } from '../../look/parts/shape';
import { BLOW, clock } from './beat';
import { GATE, inHall } from './hall';
import { CHANNEL, DEEP, FLOOR, GRATE, HAMMER, HOOK, SHOPS, south, spot } from './where';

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
const LADLE = on('pour-ladle', 37.2, -6.9, 70), POT = hall('crucible', HOOK.x, HOOK.z, 20, HOOK.up), HAMMERS = on('drop-hammer', HAMMER.s, HAMMER.q, -90);
/** what stands before the shops and in the hall. Where one can walk it is solid in shapes.ts (ABOUT) and hall.ts */
const SET: readonly Put[] = [
  LADLE, within(LADLE, 'ladle-melt', LADLE_MELT), on('pour-ladle', 84.6, -6.2, 60), on('bed-frames', 40.6, -6.7, 88), on('bed-frames', 57.6, -6.6, 95), on('bed-frames', 69.6, 12.4, 90),
  on('scrap-heap', 58.6, 12.2, 20), HAMMERS, POT, within(POT, 'crucible-melt', CRUCIBLE_MELT), hall('pour-cart', -2.9, 21.6, 80), hall('blower', 10.9, 14.6, 180), hall('bed-frames', 10.7, 17.6, 90),
  ...FORGES.map((i) => shop(i, 'anvil', side(i) * .65, -.95)), ...FORGES.map((i) => shop(i, 'tongs-rack', side(i) * 1.35, -2.68, .6)), shop(SMITH, 'sword-rack', -side(SMITH) * 2.35, -2.35),
];
/** The second set: iron lips on both kerbs between the ways across, the grate, two hoods over the moulders' benches, and what the slag men left about (solid in shapes.ts, ABOUT) */
const KERB = CHANNEL.half + CHANNEL.kerb / 2, SLAG_SET: readonly (readonly [name: SlagName, at: V3, turn: number])[] = [
  ...[31.7, 33.8, 38.2, 42.5, 46.8, 48.9].flatMap((s) => [-1, 1].map((k) => ['melt-lip', spot(s, CHANNEL.q + k * KERB, CHANNEL.high - LIP_DROP), south(s) - k * 90] as const)),
  ['melt-grate', spot(GRATE.s, CHANNEL.q, CHANNEL.high), south(GRATE.s) + 90], ...SHOPS.flatMap((o, i) => { if (o.kind !== 'moulds' || i < 5) return []; const [, at, turn] = shop(i, 'anvil', 0, -2.12, 1.45); return [['soot-hood', at, turn] as const]; }),
  ['mould-stack', spot(56.4, -3.4), south(56.4) + 90], ['slag-pot', spot(66.5, 12), south(66.5) + 200], ['slag-lump', spot(72.6, 12.1), south(72.6) + 70], ['slag-lump', spot(75.8, 11.8), south(75.8) + 235], ['founder-tools', spot(27.1, -2.7), south(27.1) + 60], ['founder-tools', spot(56.3, -.7), south(56.3) + 100],
];
/** how high its head hangs, 0 to 1 */
export function head(t: number): number {
  const k = t % BLOW.every, last = BLOW.every - BLOW.falls;
  return k < .35 ? 0 : k < BLOW.up ? (k - .35) / (BLOW.up - .35) : k < last ? 1 : 1 - ((k - last) / BLOW.falls) ** 2;
}

export async function gear(): Promise<{ things: THREE.Object3D[]; draw(): void }> {
  const [props, slag] = await Promise.all([openFoundry(), openSlag()]), g = new Green(), h = new Green(), m = new Green(), dirt = .5;
  for (const [name, at, turn] of SET) g.at(at, turn, () => props.put(g, name, { dirt }));
  for (const [name, at, turn] of SLAG_SET) m.at(at, turn, () => slag.put(m, name, { dirt: .3 }));
  props.put(h, 'hammer-head', { dirt }); const still = props.mesh(g), falls = props.mesh(h), second = slag.mesh(m), [, [x, foot, z], turn] = HAMMERS;
  still.name = 'gear of the Foundry'; second.name = 'gear of the slag men'; falls.name = 'head of the drop hammer'; falls.position.set(x, foot, z); falls.rotation.y = turn * Math.PI / 180;
  return { things: [still, second, falls], draw() { falls.position.y = foot + HEAD_DOWN + (HEAD_UP - HEAD_DOWN) * head(clock()); } };
}
