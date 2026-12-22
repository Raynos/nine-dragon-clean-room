// Ren Tao's hat: two families of split bamboo woven over a dark lining, a bound rim, and the piece cut out of its front
// edge. The cut is a real hole, so light falls through it onto his eye.
import * as THREE from 'three/webgpu';
import { t, type N } from './tsl';

const { abs, atan, attribute, clamp, float, floor, fract, length, max, mix, mod, mx_noise_float, normalize, positionGeometry, smoothstep, sqrt, step, transformNormalToView, vec3 } = t;

export interface HatShape { radius: number; rise: number; cut: number; wide: number; deep: number }
export const HAT: HatShape = { radius: .232, rise: .128, cut: .21, wide: .066, deep: .033 };
const RIM = .0056;
/** the strips lie straight on the cone laid flat: each just touches a circle round the point. Two rows of them, joined under a hoop */
const ROWS = { hoop: .150, outer: { touch: .150 * .93, many: 46 }, inner: { touch: .052, many: 22 } }, HALF = .0036;

const rough = (a: number, s: number): number => Math.sin(a * 91 + s) * .5 + Math.sin(a * 223 + s * 2.1) * .3 + Math.sin(a * 517 + s * 3.7) * .2;
/** how deep the edge is cut at an angle round the hat (m) */
export function cutAt(h: HatShape, a: number): number {
  const off = Math.abs(a - h.cut) / h.wide;
  return off >= 1 ? 0 : h.deep * Math.min(1, (1 - off) * 3.2) * (.86 + .2 * rough(a, 1)) + .002 * rough(a * 3, 4);
}

export function hatGeometry(h: HatShape, play = false): THREE.BufferGeometry {
  // fine steps round the cut, coarse ones elsewhere
  const angles: number[] = [];
  for (let a = -Math.PI; a < Math.PI;) { angles.push(a); a += Math.abs(a - h.cut) < h.wide * 1.25 ? (play ? .011 : .0035) : (play ? .105 : .045); }
  angles.push(Math.PI);
  const g = new THREE.BufferGeometry(), place: number[] = [], normal: number[] = [], kind: number[] = [], index: number[] = [], rings = play ? 9 : 22;
  const at = (a: number, r: number, under: number): [number, number, number] => { const lift = h.rise * (1 - r / h.radius) + .010 * Math.sin(r / h.radius * Math.PI); return [Math.sin(a) * r, lift - under, Math.cos(a) * r]; };
  for (const under of [0, .0022]) {
    const from = place.length / 3;
    for (const a of angles) for (let i = 0; i <= rings; i++) {
      const r = (h.radius - cutAt(h, a)) * (i / rings) ** .85, slope = h.rise / h.radius, l = Math.hypot(1, slope), s = under ? -1 : 1;
      place.push(...at(a, Math.max(r, .0006), under)); normal.push(Math.sin(a) * slope / l * s, s / l, Math.cos(a) * slope / l * s); kind.push(under ? 1 : 0);
    }
    for (let k = 0; k < angles.length - 1; k++) for (let i = 0; i < rings; i++) {
      const a = from + k * (rings + 1) + i, b = a + rings + 1;
      if (under) index.push(a, b, a + 1, b, b + 1, a + 1); else index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  // the raw edge of the cut, and the bound rim everywhere else
  const wall = place.length / 3, near = angles.filter((a) => cutAt(h, a) > .0015);
  near.forEach((a, i) => {
    const r = h.radius - cutAt(h, a);
    for (const under of [-.0006, .0030]) { place.push(...at(a, r + .0004, under)); normal.push(Math.sin(a), 0, Math.cos(a)); kind.push(2); }
    if (i) { const q = wall + i * 2; index.push(q - 2, q - 1, q, q, q - 1, q + 1); }
  });
  const around = play ? 6 : 9, bound = angles.filter((a) => Math.abs(a - h.cut) > h.wide * .985), rim = place.length / 3;
  bound.forEach((a, k) => {
    const tie = Math.max(0, Math.cos(a * 13 + .4)) ** 40, end = Math.min(1, .06 + Math.max(0, Math.abs(a - h.cut) - h.wide * .985) / .006), r = RIM * end * (1 + .34 * tie + .05 * Math.sin(a * 140));
    for (let i = 0; i <= around; i++) {
      const b = i / around * 2 * Math.PI, c = Math.cos(b), s = Math.sin(b);
      place.push(Math.sin(a) * (h.radius + c * r), -.001 + s * r * 1.1, Math.cos(a) * (h.radius + c * r)); normal.push(Math.sin(a) * c, s, Math.cos(a) * c); kind.push(3 + tie);
    }
    if (k && bound[k] - bound[k - 1] < (play ? .16 : .1)) for (let i = 0; i < around; i++) { const q = rim + k * (around + 1) + i, o = q - around - 1; index.push(o, q, o + 1, q, q + 1, o + 1); }
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(index);
  return g;
}

export function hatMaterial(h: HatShape, wet: N): THREE.Material {
  const m = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide, metalness: 0 }), p = positionGeometry, kind = attribute('kind', 'float');
  const flat = Math.hypot(1, h.rise / h.radius), r = max(length(p.xz), .004), a = atan(p.x, p.z), down = r.mul(flat).add(mx_noise_float(p.mul(22)).mul(.0014));
  const outer = step(ROWS.hoop, down), touch = mix(ROWS.inner.touch, ROWS.outer.touch, outer), many = mix(ROWS.inner.many, ROWS.outer.many, outer).div(2 * Math.PI);
  const reach = sqrt(max(down.mul(down).sub(touch.mul(touch)), 1e-6)), lean0 = atan(reach, touch).mul(flat);
  const one = a.add(lean0).mul(many), two = a.sub(lean0).mul(many), fat = clamp(many.mul(flat).mul(HALF).div(reach), 0, .42);
  /** one strip across its own width: its height, and how fast that changes */
  const strip = (x: N): { on: N; high: N; lean: N } => { const c = fract(x).sub(.5), on = smoothstep(fat, fat.sub(fat.mul(.16)), abs(c)); return { on, high: float(1).sub(c.div(fat).mul(c.div(fat)).mul(.5)).mul(on), lean: c.div(fat).negate().mul(on) }; };
  const A = strip(one), B = strip(two), over = mod(floor(one).add(floor(two)), 2), topA = step(.5, over);
  const aUp = max(topA, B.on.oneMinus()).mul(A.on), bUp = aUp.oneMinus().mul(B.on);
  const lean = A.lean.mul(aUp), leanB = B.lean.mul(bUp);
  const grainA = mx_noise_float(vec3(one.mul(26), two.mul(.9), 3)), grainB = mx_noise_float(vec3(two.mul(26), one.mul(.9), 8)), grain = grainA.mul(aUp).add(grainB.mul(bUp));
  const edge = smoothstep(0, .10, abs(fract(two).sub(.5)).sub(fat)).mul(aUp).add(smoothstep(0, .10, abs(fract(one).sub(.5)).sub(fat)).mul(bUp));
  const hoop = smoothstep(.0042, .0032, abs(down.sub(ROWS.hoop))).add(smoothstep(.066, .064, down)).clamp(0, 1), strips = clamp(aUp.add(bUp).add(hoop), 0, 1), piece = mx_noise_float(vec3(floor(one).mul(aUp).add(floor(two).mul(bUp)).mul(3.7), aUp.mul(5), 1)).mul(.5).add(.5);
  const mat = smoothstep(.2, .9, abs(fract(p.x.mul(330)).sub(.5)).mul(2)).mul(smoothstep(.2, .9, abs(fract(p.z.mul(330)).sub(.5)).mul(2)));
  const cane = mix(vec3(.020, .013, .009), vec3(.072, .047, .029), clamp(piece.mul(.8).add(grain.mul(.35)), 0, 1)), lining = vec3(.0125, .0115, .0125).mul(mat.mul(1.1).add(.35)).mul(mx_noise_float(p.mul(60)).mul(.6).add(1));
  const outside = float(1).sub(step(.5, kind)), raw = step(1.5, kind).mul(float(1).sub(step(2.5, kind))), rim = step(2.5, kind);
  const bound = mix(vec3(.020, .013, .009), vec3(.066, .042, .025), mx_noise_float(vec3(a.mul(7), p.y.mul(800), r.mul(800))).mul(.5).add(.5)).mul(mix(1, .75, fract(kind)));
  let colour: N = mix(lining, cane, strips).mul(outside).add(vec3(.018, .013, .010).mul(step(.5, kind).mul(float(1).sub(step(1.5, kind)))));
  colour = colour.add(vec3(.10, .060, .030).mul(mx_noise_float(p.mul(1300)).mul(.6).add(.7)).mul(raw)).add(bound.mul(rim));
  m.colorNode = colour.mul(mix(1, .72, wet)).mul(mix(.45, 1, clamp(strips.mul(edge.mul(.4).add(.6)).add(rim).add(raw), 0, 1)));
  const side = normalize(vec3(p.z, 0, p.x.negate())), fall = normalize(vec3(p.x, -h.rise / h.radius * 1, p.z).mul(vec3(1, .001, 1)).add(vec3(0, -.5, 0).mul(r)));
  const steep = touch.div(reach), to1 = normalize(side.add(fall.mul(steep))), to2 = normalize(side.sub(fall.mul(steep)));
  const cord = mx_noise_float(vec3(a.mul(9), p.y.mul(900), r.mul(900))).mul(.6);
  const bend = to1.mul(lean).add(to2.mul(leanB)).mul(-.85).mul(outside).add(vec3(mat.sub(.5).mul(.5), 0, mat.sub(.5).mul(-.4)).mul(strips.oneMinus()).mul(outside)).add(vec3(0, cord, 0).mul(rim)).add(vec3(grain, 0, grain).mul(.12).mul(outside));
  m.normalNode = normalize(transformNormalToView(attribute('normal', 'vec3').add(bend)));
  const beads = smoothstep(.60, .66, mx_noise_float(p.mul(420)).mul(.5).add(.5));
  m.roughnessNode = clamp(mix(.62, .34, wet).add(strips.oneMinus().mul(.3).mul(outside)).sub(beads.mul(.3)), .10, 1);
  m.clearcoatNode = wet.mul(beads.mul(.8).add(.12)).mul(max(outside, rim)); m.clearcoatRoughness = .12;
  m.aoNode = mix(.35, 1, clamp(strips.add(rim).add(raw), 0, 1));
  return m;
}

/** water hanging from the rim, not yet fallen */
export function drops(h: HatShape, count = 70): THREE.InstancedMesh {
  const g = new THREE.SphereGeometry(1, 10, 8), m = new THREE.MeshPhysicalNodeMaterial({ color: 0x0c0f14, roughness: .03, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .55 });
  const mesh = new THREE.InstancedMesh(g, m, count), to = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const a = (i + .5 * rough(i, 2)) / count * 2 * Math.PI - Math.PI, r = .0011 + .0007 * Math.abs(rough(i * 1.7, 5));
    to.makeScale(r, r * 1.35, r).setPosition(Math.sin(a) * h.radius, Math.abs(a - h.cut) < h.wide * 1.1 ? -9 : -RIM * 1.15 - r, Math.cos(a) * h.radius); mesh.setMatrixAt(i, to);
  }
  return mesh;
}
