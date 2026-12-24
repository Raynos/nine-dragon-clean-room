// The net over the yard of the low road, rope by rope, from the roof of the houses to the next house: what falls off the city stays in it. Hats, an umbrella, a shoe, a suitcase and a kite are in it tonight.
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { plain } from '../../look/things/make';
import { NET } from './where';

const ROPE: Paint = plain([.3, .22, .12], { grime: .5 }), STRAW = plain([.5, .34, .13], { grime: .4 }), RED = plain([.5, .05, .03], { grime: .3 }), SKIN = plain([.2, .1, .05], { wet: .4 }), BLUE = plain([.05, .16, .34], { grime: .3 }), IRON = plain([.03, .035, .04], { wet: .5 }), MESH = .8;
/** its height: hung up at both houses, deepest in the middle, and deeper where something lies */
const HEAVY = [[53.6, 82.2, .3], [58.8, 84.4, .55], [55.6, 87.6, .35], [59.6, 89.4, .25], [57, 80.8, .2]] as const;
const high = (x: number, z: number): number => { const v = (z - NET.z0) / (NET.z1 - NET.z0), u = (x - NET.x0) / (NET.x1 - NET.x0); return NET.y - NET.sag * 4 * v * (1 - v) * (.55 + 1.8 * u * (1 - u)) - HEAVY.reduce((a, [hx, hz, d]) => a + d * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / .7), 0); };
const rope = (from: readonly [number, number], to: readonly [number, number], n: number): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => { const x = from[0] + (to[0] - from[0]) * i / n, z = from[1] + (to[1] - from[1]) * i / n; return [x, high(x, z), z]; });
export function net({ walls: s }: Block): void {
  const { x0, x1, z0, z1 } = NET, nx = Math.round((x1 - x0) / MESH), nz = Math.round((z1 - z0) / MESH);
  for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, edge = i === 0 || i === nx; s.tube(rope([x, z0], [x, z1], nz), edge ? .035 : .014, ROPE, edge ? 5 : 3, true); }
  for (let k = 0; k <= nz; k++) { const z = z0 + (z1 - z0) * k / nz; s.tube(rope([x0, z], [x1, z], nx), k === 0 || k === nz ? .035 : .014, ROPE, 3, true); }
  // hooks in both walls
  for (let i = 0; i <= nx; i += 2) { const x = x0 + (x1 - x0) * i / nx; for (const [z, d] of [[z0, -.2], [z1, .3]] as const) s.tube([[x, NET.y, z], [x, NET.y + .06, z + d]], .03, IRON, 5, true); }
  const on = (k: number, up: number): V3 => { const [x, z] = HEAVY[k]!; return [x, high(x, z) + up, z]; };
  // a straw hat, a suitcase, a red umbrella upside down, a shoe, a kite of blue paper
  s.at(on(0, .03), 24, () => { s.tube([[0, 0, 0], [0, .05, 0]], .3, STRAW, 14, true); s.tube([[0, .05, 0], [0, .2, 0]], .13, STRAW, 12, true); });
  s.at(on(1, 0), -32, () => { s.box([-.38, 0, -.15], [.38, .5, .15], SKIN, { bevel: .03 }); s.box([-.4, .2, -.17], [.4, .26, .17], IRON); });
  s.at(on(2, .02), 0, () => { const rim: V3[] = Array.from({ length: 9 }, (_, i): V3 => [Math.cos(i * Math.PI / 4) * .62, .34, Math.sin(i * Math.PI / 4) * .62]); for (let i = 0; i < 8; i++) { s.quad([0, 0, 0], rim[i]!, rim[i + 1]!, [0, .001, 0], RED); s.quad([0, .001, 0], rim[i + 1]!, rim[i]!, [0, 0, 0], RED); } s.tube([[0, 0, 0], [0, .8, 0]], .012, IRON, 5); });
  s.at(on(3, .02), 70, () => { s.box([-.15, 0, -.05], [.15, .06, .05], IRON, { bevel: .015 }); s.box([-.15, .05, -.045], [-.02, .15, .045], IRON, { bevel: .02 }); });
  s.at(on(4, .06), 40, () => { s.quad([-.5, 0, 0], [0, .12, .4], [.5, 0, 0], [0, .1, -.6], BLUE); s.quad([0, .1, -.6], [.5, 0, 0], [0, .12, .4], [-.5, 0, 0], BLUE); });
}
