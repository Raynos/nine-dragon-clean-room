// What hangs on the shutter across the street's northern end while Kitchen Line's second half is shut: all who walk north look straight at it. The gate is the
// city's (src/zone/city/gates.ts); once that way is open, gate and paintings are gone.
import type * as THREE from 'three/webgpu';
import { openPosters, type PosterName } from '../../look/catalogue/posters';
import { Green } from '../../look/green/green';
import { openWestMarket } from '../../look/catalogue/west-market';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { plain } from '../../look/things/make';
import { CARDS } from '../../zone/city/district';
import { closed } from '../../zone/city/edge';
import { card } from './card';

const TO = 'kitchen-line-arm';
/** m to its left as one looks at it, up, and out from its middle: the steel stands 16 cm out, its frame 35 */
const HANGS: readonly (readonly [PosterName, number, number])[] = [['painting-carp', -4.5, 1.5], ['masks-column', 6.1, .5]];
/** two banks of sacks at its foot, three high: the middle of each */
const BANKS = [-2.6, 3.6] as const;
export const isShut = (done: (mission: string) => boolean = () => false): boolean => closed(CARDS, done).some((w) => w.to === TO);
export async function paintings(): Promise<THREE.Mesh[]> {
  const { at, facing } = card.ways!.find((w) => w.to === TO)!, props = await openPosters(), g = new Green(), turn = facing + Math.PI;
  for (const [name, x, up] of HANGS) { const v: V3 = [at.x + Math.cos(turn) * x + Math.sin(turn) * .4, at.y + up, at.z - Math.sin(turn) * x + Math.cos(turn) * .4]; g.at(v, turn * 180 / Math.PI, () => { props.put(g, name); }); }
  const west = await openWestMarket(), low = new Green();
  for (const mid of BANKS) for (let row = 0; row < 3; row++) for (let i = 0; i < 3; i++) { const x = mid + (i - 1) * .6 + (row % 2) * .16, out = .62 + (i * 7 + row * 3) % 4 * .02; low.at([at.x + Math.cos(turn) * x + Math.sin(turn) * out, at.y + .02 + row * .37, at.z - Math.sin(turn) * x + Math.cos(turn) * out], turn * 180 / Math.PI + ((i * 5 + row * 3) % 5 - 2) * 4 + (i % 2) * 180, () => { west.put(low, 'jute-sack', { dirt: .4 }); }); }
  const heap = west.mesh(low); heap.castShadow = false; heap.receiveShadow = true;
  const m = props.mesh(g); m.castShadow = false; m.receiveShadow = true; return [m, heap];
}
const IVORY = plain([.72, .6, .38], { grime: .45 }), RICE = plain([.86, .8, .64], { grime: .3 }), DARK = plain([.34, .25, .14], { grime: .5 });
/** The rice merchants' board over the sacks, 5 m wide: a bowl heaped with rice between two ears of it. It belongs to the shutter, so it is drawn with what moves, only that it stands still */
export function board(): { shape: Shape; at(s: number, m: THREE.Matrix4): void } {
  const s = new Shape(), { at, facing } = card.ways!.find((w) => w.to === TO)!, RED: Paint = { scan: 'wood-planks', tint: [1.15, .15, .1], wet: .3, grime: .6 }, RIM: Paint = { scan: 'wood-dark', tint: [1.1, .7, .5], wet: .3, grime: .7 };
  s.at([at.x, at.y, at.z], (facing + Math.PI) * 180 / Math.PI, () => { s.at([1.4, 3.78, .4], 0, () => {
    const W = 2.5, H = 1.3; s.box([-W, -H, 0], [W, H, .05], RED); for (const k of [-1, 1]) { s.box([-W - .05, k * H - .06, -.02], [W + .05, k * H + .06, .1], RIM, { bevel: .012 }); s.box([k * W - .06, -H, -.02], [k * W + .06, H, .1], RIM, { bevel: .012 }); }
    // filled from left to right, between a line below and one above
    const fill = (w: number, low: (u: number) => number, high: (u: number) => number, z: number, paint: Paint, n = 26): void => { for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, b = -1 + 2 * (i + 1) / n; s.quad([a * w, low(a), z], [b * w, low(b), z], [b * w, high(b), z], [a * w, high(a), z], paint); } }, round = (u: number): number => Math.sqrt(Math.max(0, 1 - u * u));
    fill(1.02, (u) => .02 - .8 * round(u) ** .8, () => .02, .058, IVORY); fill(.4, () => -.92, () => -.72, .06, IVORY, 4); fill(.98, () => .09, (u) => .12 + .62 * round(u) ** 1.3 + .035 * Math.sin(u * 31), .058, RICE); fill(1.08, () => .0, () => .075, .062, DARK, 4);
    for (const [x, y, a] of [[-.5, .3, .3], [-.22, .5, -.5], [.05, .34, .2], [.3, .56, .7], [.52, .28, -.3], [-.05, .64, 0], [-.7, .18, .5], [.75, .17, -.6], [.2, .2, .4], [-.32, .2, -.2]] as const) s.tube([[x - Math.cos(a) * .05, y - Math.sin(a) * .05, .06], [x + Math.cos(a) * .05, y + Math.sin(a) * .05, .06]], .014, DARK, 5);
    // two ears of rice, bent round it
    for (const k of [-1, 1]) { const p = (t: number): V3 => { const a = -1.05 + t * 2; return [k * (1.22 + Math.cos(a) * .52), Math.sin(a) * 1, .062]; }; s.tube(Array.from({ length: 9 }, (_, i) => p(i / 8)), .02, IVORY, 5); for (let i = 1; i < 10; i++) for (const e of [-1, 1]) { const [x, y] = p(i / 10), a = -1.05 + i / 5, dx = -Math.sin(a) * .52, dy = Math.cos(a), l = Math.hypot(dx, dy), u = [k * dx / l, dy / l] as const, o = [k * dy / l * e, -dx / l * e] as const, tip: V3 = [x + u[0] * .14 + o[0] * .13, y + u[1] * .14 + o[1] * .13, .066]; s.tube([[x, y, .062], [x + u[0] * .06 + o[0] * .085, y + u[1] * .06 + o[1] * .085, .066], tip], .034, IVORY, 5, true); } }
  }); });
  return { shape: s, at: (_, m) => { m.identity(); } };
}
