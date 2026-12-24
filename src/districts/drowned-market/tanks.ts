// The fishmongers' counters are tanks, lit from inside: carp, grouper, prawns and eels behind glass in the front of each, two to a counter. One
// picture with four crops, one draw; the water in it sways a little. Each counter's own teal lamp lies in the hall's water (pool.ts).
// The picture was made on 22 December 2026 with GPT Astra 6.3 from a written order alone, with no picture given to it; cropped and scaled by us.
import * as THREE from 'three/webgpu';
import { sin, smoothstep, texture, time, uv, vec2, vec3 } from 'three/tsl';
import type { Paint } from '../../look/parts/shape';
import type { Set4 } from '../../look/hall/build';
import { P } from '../../look/hall/paints';
import drum from './drum.json';
import { TANKS } from './ring-lit';
import { RING, round } from './where';
import tanksUrl from './tanks.webp?url';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/** a pane: its middle along the counter, its width, its lower and upper edge over the floor, and how far its glass stands before the counter's front (m) */
const PANES = [-1.31, 1.31] as const, WIDE = 2.36, LOW = .3, HIGH = 1.2, OUT = .05, DEEP = 2;
/** the ten counters that stand in this district: x, z and turn in the hall's metres (the two on its axis went: where.ts, BOARDS) */
const COUNTERS = (drum.boxes as unknown as (readonly number[])[]).filter((b) => b[3] === 5.4 && b[4] === 1.5 && Math.abs(b[0]!) >= 1).map((b) => ({ x: b[0]!, z: b[2]!, deg: b[6]! }));

/** The long low tanks of eels on top of six counters (furnish.ts, `goods`), by the counter's turn in twelfths: the picture stands before their glass, over the tubes that were eels there */
const EELS: Readonly<Record<number, { mid: number; wide: number }>> = { 8: { mid: 1.25, wide: 1.68 }, 9: { mid: -1.35, wide: 1.68 }, 11: { mid: -1.35, wide: 1.68 }, 2: { mid: 1.25, wide: 1.68 }, 3: { mid: -1.35, wide: 1.68 }, 5: { mid: -1.35, wide: 1.68 } };
/** the four low blocks between the counters (furnish.ts), 1.8 m by 1 m and 0.85 m high: small tanks as well, their glass towards the middle */
const SMALL = ([[-9.4, -6], [9.6, -5.4], [-9.8, 3.4], [9.4, 6.2]] as const).map(([x, z]) => ({ x, z, deg: z < 0 ? 0 : 180 }));
const WOOD: Paint = { scan: 'wood-planks', tint: [.5, .35, .23], wet: .7, grime: .95 }, TOP: Paint = { scan: 'wood-dark', tint: [.62, .45, .31], wet: .8, grime: .8 }, POST: Paint = { scan: 'wood-dark', tint: [.2, .165, .14], wet: .6, grime: 1 };
/** The counters' fronts: worn boards round the glass, dark posts and a thick timber top, all standing out before it, so that the tank lies deep; and the little light that comes out */
export function tankFrames({ shape }: Set4): void {
  /** one front, x from -w to w, `h` high, before z = `from`; panes by their middle and half their width */
  const front = (w: number, h: number, from: number, panes: readonly (readonly [number, number])[], low: number, high: number): void => {
    const out = from + .17, back = from + .005; shape.box([-w - .06, h - .13, from - .32], [w + .06, h + .015, out + .07], TOP, { bevel: .018 });
    shape.box([-w, .04, back], [w, low, out - .03], WOOD, { bevel: .01 }); shape.box([-w, high, back], [w, h - .13, out - .03], WOOD, { bevel: .01 });
    const ends = [-w, ...panes.flatMap(([m, u]) => [m - u, m + u]), w]; for (let i = 0; i < ends.length; i += 2) { const a = ends[i]!, b = ends[i + 1]!; if (b - a > .02) shape.box([a, low, back], [b, high, out - .03], WOOD); }
    for (const x of [-w, 0, w]) if (x || panes.length > 1) shape.box([x - .07, 0, back], [x + .07, h - .13, out], POST, { bevel: .012 });
    // (a tin lip under the glass, worn bright)
    for (const [m, u] of panes) shape.box([m - u, low - .02, from + .08], [m + u, low + .012, out - .01], P.iron);
  };
  for (const { x, z, deg } of COUNTERS) shape.at([x, 0, z], deg, () => { front(2.7, 1.5, DEEP, PANES.map((m) => [m, WIDE / 2] as const), LOW, HIGH); shape.lamp({ at: [0, 1.35, DEEP + 1.15], colour: [.16, .8, .68], power: 13, reach: 3.6, kind: 'sign' }); });
  for (const { x, z, deg } of SMALL) shape.at([x, 0, z], deg, () => {
    front(.9, .85, .5, [[0, .74]], .16, .66); for (const e of [-1, 1]) shape.box([e * .9 - .03, .04, -.5], [e * .9 + .03, .72, .5], WOOD); shape.box([-.93, .04, -.53], [.93, .72, -.5], WOOD); shape.box([-.95, .72, -.55], [.95, .86, .22], TOP, { bevel: .018 });
    shape.lamp({ at: [0, .6, .95], colour: [.1, .8, .66], power: 3, reach: 2, kind: 'sign' });
  });
}
/** the glass itself, for the group that is turned with the hall */
export async function tankGlass(): Promise<THREE.Mesh> {
  // (none without a browser)
  if (typeof document === 'undefined') return new THREE.Mesh();
  const picture = await new THREE.TextureLoader().loadAsync(tanksUrl); picture.colorSpace = THREE.SRGBColorSpace; picture.anisotropy = 4;
  const p: number[] = [], t: number[] = [], index: number[] = [];
  // (the small ones after the counters: one pane each)
  const over = TANKS.map((d) => { const [x, z] = round(d, 29.75); return { x, z, deg: d + 180, y: RING.y }; });
  [...COUNTERS.map((c) => ({ ...c, y: 0 })), ...SMALL.map((c) => ({ ...c, y: 0 })), ...over].forEach(({ x, z, deg, y: floor }, i) => {
    const small = i >= COUNTERS.length, a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), at = (u: number, y: number, d: number): readonly [number, number, number] => [x + u * c + d * s, floor + y, z - u * s + d * c], eels = small ? undefined : EELS[Math.round(deg / 30) % 12];
    const panes = small ? [{ mid: 0, wide: floor ? 1.7 : 1.48, low: .16, high: .66, d: .5 + OUT, cell: (i + 1) % 4 }] : [...PANES.map((mid, k) => ({ mid, wide: WIDE, low: LOW, high: HIGH, d: DEEP + OUT, cell: (i * 3 + k) % 4 })), ...(eels ? [{ ...eels, low: 1.47, high: 1.95, d: 1.29 - DEEP, cell: 3 }] : [])];
    for (const { mid, wide, low, high, d, cell } of panes) { const u0 = (cell % 2) * .5 + .004, u1 = u0 + .492, v1 = 1 - Math.floor(cell / 2) * .5 - .03, v0 = v1 - .462, n = p.length / 3; for (const [u, y, tu, tv] of [[mid - wide / 2, low, u0, v0], [mid + wide / 2, low, u1, v0], [mid + wide / 2, high, u1, v1], [mid - wide / 2, high, u0, v1]] as const) { p.push(...at(u, y, d)); t.push(tu, tv); } index.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(index);
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }), at: N = uv(), sway: N = sin(at.y.mul(46).add((time as N).mul(1.1))).add(sin(at.x.mul(31).sub((time as N).mul(.7)))).mul(.0011), seen: N = texture(picture, at.add(vec2(sway, sway.mul(.6)))).rgb;
  // (the lamp lies along the upper edge: a narrow strip of it, and below it the water soon grows dark; ripples of it wander over the whole)
  const up: N = at.y.mul(2).fract(), ripple: N = sin(at.x.mul(90).add(sin(at.y.mul(40).add(time)).mul(1.6)).add((time as N).mul(.6))).mul(.12).add(1);
  m.colorNode = seen.mul(up.pow(1.6).mul(.62).add(.16)).mul(ripple).mul(vec3(.9, 1.02, 1.06)).add(vec3(.16, .85, .74).mul(smoothstep(.885, .925, up)).mul(.85)); const mesh = new THREE.Mesh(g, m); mesh.name = 'tanks'; return mesh;
}
