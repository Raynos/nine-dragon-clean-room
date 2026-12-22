// How the city is drawn until its real look comes: every part in the colour its designer gave it, and a plain hint of what it is made of:
// boards in concrete, joints in paving, ribs in tin, rock with moss, and dark windows in the walls of homes. No textures and no lamps.
//
// Cost: one material for everything, so as many draws as the plain look.
import * as THREE from 'three/webgpu';
import { abs, attribute, color, float, floor, fract, fwidth, hash, max, mix, normalWorld, positionWorld, select, smoothstep, step, uniformArray, vec2, vec3 } from 'three/tsl';
import type { Look } from '../../src/page/draw';

/** without colours in the file: floors, walls, two that only tests have, and bare rock (the order of src/page/cells.ts, TONES, and the ground after them) */
const HEX = [0xa9a69c, 0x9f9b92, 0x7fae86, 0xb5705f, 0x8b8f7c];
/** all colours a little lighter than the designer's: his light is a lamp's, here it is a grey day's */
const LIFT = 1.45;
type F = THREE.Node<'float'>; type V = THREE.Node<'vec3'>;

/** a line where `at` is a whole number, `wide` of it; from far off it fades out before it flickers. 0 none, 1 on it */
const line = (at: F, wide: number): F => { const w = fwidth(at) as unknown as F, off = abs(fract(at.sub(0.5)).sub(0.5)) as unknown as F; return smoothstep(float(wide).mul(0.5), w.add(wide * 0.5), off).oneMinus().mul(smoothstep(0.12, 0.5, w).oneMinus()) as unknown as F; };

export function cityLook(palette?: readonly number[]): () => Look {
  return () => {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.88, metalness: 0 }), n = abs(normalWorld), p = positionWorld, t = attribute<'vec4'>('tone', 'vec4').mul(255), as = floor(t.x.add(0.5)) as unknown as F;
    const flat = n.y.greaterThan(0.6), along = select(n.x.greaterThan(n.z), p.z, p.x) as unknown as F, is = (surface: number) => as.equal(16 + surface);
    let c = color(HEX[0]) as unknown as V; for (let i = 1; i < HEX.length; i++) c = select(as.greaterThan(i - 0.5), color(HEX[i]), c) as unknown as V;
    if (palette) {
      const paints = uniformArray(palette.map((v) => new THREE.Vector3(...[v >> 16, (v >> 8) & 255, v & 255].map((x) => Math.min(0.85, (x / 255) ** 2 * LIFT)))), 'vec3');
      const paint = paints.element(floor(t.y.add(0.5)).toInt()) as unknown as V, home = as.greaterThan(63.5);
      // homes: storeys of 3 m, and a window to every 2.9 m or so of wall. Its number along the wall comes with the corner
      const up = p.y.div(3).sub(as.sub(64).div(12)) as unknown as F, storey = floor(up), high = fract(up).mul(3), un = floor(t.z), across = fract(t.z) as unknown as F, own = t.w, dice = hash(un.add(storey.mul(17)).add(own.mul(31))) as unknown as F;
      const soft = max(fwidth(p.y), 0.02) as unknown as F, side = (fwidth(t.z) as unknown as F).max(0.004), box = (x: F, a: number, b: number, w: F): F => smoothstep(float(a).sub(w), float(a).add(w), x).mul(smoothstep(float(b).sub(w), float(b).add(w), x).oneMinus()) as unknown as F;
      const glass = box(across, 0.2, 0.8, side).mul(box(high as unknown as F, 0.95, 2.5, soft)).mul(step(0.12, dice)), bar = max(box(across, 0.485, 0.515, side), box(high as unknown as F, 1.95, 2.02, soft)), slab = smoothstep(float(0.2), float(0.2).add(soft), high).oneMinus();
      const pane = mix(vec3(0.03, 0.04, 0.05), vec3(0.1, 0.12, 0.13), hash(dice.mul(97)));
      const wall = mix(mix(paint, paint.mul(0.68), slab), mix(pane, paint.mul(0.7), bar), glass);
      let q = paint.mul(select(is(0), line(p.y.div(3.2) as unknown as F, 0.016).mul(0.22).oneMinus(), float(1))) as unknown as V;
      q = select(is(2).and(flat), paint.mul(max(line(p.x.div(0.9) as unknown as F, 0.03), line(p.z.div(0.9) as unknown as F, 0.03)).mul(0.25).oneMinus()).mul(hash(floor(p.x.div(0.9)).add(floor(p.z.div(0.9)).mul(57))).mul(0.2).add(0.9)), q) as unknown as V;
      q = select(is(3).or(is(22)), paint.mul(line((select(flat, p.x, along) as unknown as F).div(0.5) as unknown as F, 0.3).mul(0.2).oneMinus()), q) as unknown as V;
      // glass in bands, 3.8 m a storey; and paper walls between posts
      q = select(is(9).and(flat.not()), mix(paint, vec3(0.05, 0.07, 0.09), step(0.1, fract(p.y.div(3.8))).mul(line(along.div(1.6) as unknown as F, 0.08).oneMinus()).mul(0.85)), q) as unknown as V;
      q = select(is(11).and(flat.not()), paint.mul(line(along.div(1.5) as unknown as F, 0.08).mul(0.45).oneMinus()), q) as unknown as V;
      // shop fronts: a dark opening under a board
      const u = t.z as unknown as F; q = select(is(8).and(flat.not()), mix(paint, vec3(0.05, 0.04, 0.035), box(u, 0.06, 0.94, side).mul(0.8)), q) as unknown as V;
      c = select(home, select(flat, paint.mul(0.8), wall), select(as.greaterThan(15.5), q, c)) as unknown as V;
    } else { const a = select(flat, p.xz, vec2(along, p.y)); c = c.mul(max(line(a.x as unknown as F, 0.02), line(a.y as unknown as F, 0.02)).mul(0.28).oneMinus()) as unknown as V; }
    // bare rock: broken by its own height, and moss where it is not steep
    const rough = hash(floor(p.y.mul(1.7).add(p.x.mul(0.35))).add(floor(p.z.mul(0.5)).mul(13))) as unknown as F, moss = smoothstep(0.35, 0.8, normalWorld.y);
    c = select(as.equal(4), mix(vec3(0.2, 0.19, 0.17).mul(rough.mul(0.35).add(0.8)), vec3(0.13, 0.19, 0.1), moss), c) as unknown as V;
    // (undersides a little darker, so that a floor overhead is told from a wall)
    m.colorNode = c.mul(smoothstep(-0.9, -0.4, normalWorld.y).mul(0.35).add(0.65));
    return { material: m };
  };
}
/** the sky's light, on the plain fill of the page: in here most streets lie in the shade, and must still show their shape */
export function brighter(fill: THREE.HemisphereLight): void { fill.color.set(0xdfeaf2); fill.groundColor.set(0xa39c92); fill.intensity = 3; }
