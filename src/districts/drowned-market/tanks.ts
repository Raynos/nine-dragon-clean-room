// The fishmongers' counters are tanks, lit from inside: carp, grouper, prawns and eels behind glass in the front of each, two to a counter. One
// picture with four crops, one draw; the water in it sways a little. Each counter's own teal lamp lies in the hall's water (pool.ts).
// The picture was made on 22 December 2026 with GPT Astra 6.3 from a written order alone, with no picture given to it; cropped and scaled by us.
import * as THREE from 'three/webgpu';
import { sin, smoothstep, texture, time, uv, vec2, vec3 } from 'three/tsl';
import type { Paint } from '../../look/parts/shape';
import type { Set4 } from '../../one/m4/build';
import { P } from '../../one/m4/paints';
import drum from './drum.json';
import tanksUrl from './tanks.webp?url';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/** a pane: its middle along the counter, its width, its lower and upper edge over the floor, and how far its glass stands before the counter's front (m) */
const PANES = [-1.27, 1.27] as const, WIDE = 2.3, LOW = .3, HIGH = 1.24, OUT = .075, DEEP = 2;
/** the ten counters that stand in this district: x, z and turn in the hall's metres (the two on its axis went: where.ts, BOARDS) */
const COUNTERS = (drum.boxes as unknown as (readonly number[])[]).filter((b) => b[3] === 5.4 && b[4] === 1.5 && Math.abs(b[0]!) >= 1).map((b) => ({ x: b[0]!, z: b[2]!, deg: b[6]! }));

/** The long low tanks of eels on top of six counters (furnish.ts, `goods`), by the counter's turn in twelfths: the picture stands before their glass, over the tubes that were eels there */
const EELS: Readonly<Record<number, { mid: number; wide: number }>> = { 8: { mid: 1.25, wide: 1.68 }, 9: { mid: -1.35, wide: 1.68 }, 11: { mid: -1.35, wide: 1.68 }, 2: { mid: 1.25, wide: 1.68 }, 3: { mid: -1.35, wide: 1.68 }, 5: { mid: -1.35, wide: 1.68 } };
/** the frames, and the light that comes out of the glass */
export function tankFrames({ shape }: Set4): void {
  const steel: Paint = { ...P.iron, tint: [.34, .4, .4], wet: .9, grime: .5 };
  for (const { x, z, deg } of COUNTERS) shape.at([x, 0, z], deg, () => {
    for (const c of PANES) { const a = c - WIDE / 2, b = c + WIDE / 2, from = DEEP - .01, to = DEEP + OUT + .03; shape.box([a - .05, HIGH, from], [b + .05, HIGH + .06, to], steel, { bevel: .01 }); shape.box([a - .05, LOW - .06, from], [b + .05, LOW, to], steel, { bevel: .01 }); for (const u of [a - .05, b]) shape.box([u, LOW, from], [u + .05, HIGH, to], steel, { skip: 'yY' }); }
    shape.lamp({ at: [0, .8, DEEP + .75], colour: [.07, .8, .58], power: 20, reach: 6, kind: 'sign' });
  });
}
/** the glass itself, for the group that is turned with the hall */
export async function tankGlass(): Promise<THREE.Mesh> {
  // (none without a browser)
  if (typeof document === 'undefined') return new THREE.Mesh();
  const picture = await new THREE.TextureLoader().loadAsync(tanksUrl); picture.colorSpace = THREE.SRGBColorSpace; picture.anisotropy = 4;
  const p: number[] = [], t: number[] = [], index: number[] = [];
  COUNTERS.forEach(({ x, z, deg }, i) => {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), at = (u: number, y: number, d: number): readonly [number, number, number] => [x + u * c + d * s, y, z - u * s + d * c], eels = EELS[Math.round(deg / 30) % 12];
    const panes = [...PANES.map((mid, k) => ({ mid, wide: WIDE, low: LOW, high: HIGH, d: DEEP + OUT, cell: (i * 3 + k) % 4 })), ...(eels ? [{ ...eels, low: 1.47, high: 1.95, d: 1.29 - DEEP, cell: 3 }] : [])];
    for (const { mid, wide, low, high, d, cell } of panes) { const u0 = (cell % 2) * .5 + .004, u1 = u0 + .492, v1 = 1 - Math.floor(cell / 2) * .5 - .03, v0 = v1 - .462, n = p.length / 3; for (const [u, y, tu, tv] of [[mid - wide / 2, low, u0, v0], [mid + wide / 2, low, u1, v0], [mid + wide / 2, high, u1, v1], [mid - wide / 2, high, u0, v1]] as const) { p.push(...at(u, y, d)); t.push(tu, tv); } index.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(index);
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }), at: N = uv(), sway: N = sin(at.y.mul(46).add((time as N).mul(1.1))).add(sin(at.x.mul(31).sub((time as N).mul(.7)))).mul(.0011), seen: N = texture(picture, at.add(vec2(sway, sway.mul(.6)))).rgb;
  // (light falls in from above, so the upper third is the brightest; ripples of it wander over the whole)
  const up: N = at.y.mul(2).fract(), ripple: N = sin(at.x.mul(90).add(sin(at.y.mul(40).add(time)).mul(1.6)).add((time as N).mul(.6))).mul(.08).add(1);
  m.colorNode = seen.mul(smoothstep(-.2, 1.1, up).mul(.55).add(.35)).mul(ripple).mul(vec3(.95, 1.1, 1.08)); const mesh = new THREE.Mesh(g, m); mesh.name = 'tanks'; return mesh;
}
