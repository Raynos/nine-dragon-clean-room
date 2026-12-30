// Ren Tao's hat: two families of split bamboo woven over a dark lining, a bound rim, and the piece cut out of its front
// edge. The cut is a real hole, so light falls through it onto his eye.
import * as THREE from 'three/webgpu';
import { t, type N } from './tsl';
import type { Size } from './eyes';

const { abs, atan, attribute, clamp, float, floor, fract, length, max, mix, mod, mx_noise_float, normalize, positionGeometry, smoothstep, sqrt, step, transformNormalToView, vec3 } = t;

export interface HatShape { radius: number; rise: number; cut: number; wide: number; deep: number }
export const HAT: HatShape = { radius: .232, rise: .128, cut: .21, wide: .066, deep: .033 };
/** the same hat before anybody cut it */
export const WHOLE: HatShape = { ...HAT, deep: 0 };
const RIM = .0056;
/** the strips lie straight on the cone laid flat: each just touches a circle round the point. Two rows of them, joined under a hoop */
const ROWS = { hoop: .150, outer: { touch: .150 * .93, many: 46 }, inner: { touch: .052, many: 22 } }, HALF = .0036;

const rough = (a: number, s: number): number => Math.sin(a * 91 + s) * .5 + Math.sin(a * 223 + s * 2.1) * .3 + Math.sin(a * 517 + s * 3.7) * .2;
/** how deep the edge is cut at an angle round the hat (m) */
export function cutAt(h: HatShape, a: number): number {
  const off = (a - h.cut) / h.wide, side = Math.abs(off);
  // bitten out, not sawn: round, deeper to one side, with small torn steps
  return side >= 1 || !h.deep ? 0 : h.deep * Math.sqrt(1 - side ** 3) * (.90 + .14 * off + .10 * rough(a, 1) + .07 * rough(a * 2.7, 4)) + .0016 * Math.max(0, rough(a * 9, 2));
}

/** the piece that is missing from the cut hat, where it was: both faces, its share of the bound rim, and the raw inner edge */
export function sliceGeometry(h: HatShape): THREE.BufferGeometry {
  const place: number[] = [], normal: number[] = [], kind: number[] = [], index: number[] = [], many = 36, rings = 6, around = 9, slope = h.rise / h.radius, l = Math.hypot(1, slope);
  const point = (a: number, r: number, under: number, n: [number, number, number], k: number): void => { place.push(Math.sin(a) * r, h.rise * (1 - r / h.radius) + .010 * Math.sin(r / h.radius * Math.PI) - under, Math.cos(a) * r); normal.push(...n); kind.push(k); };
  const grid = (from: number, across: number, turned: boolean): void => {
    for (let k = 0; k < many; k++) for (let i = 0; i < across; i++) { const a = from + k * (across + 1) + i, b = a + across + 1; if (turned) index.push(a, b, a + 1, b, b + 1, a + 1); else index.push(a, a + 1, b, b, a + 1, b + 1); }
  };
  const angle = (k: number): number => h.cut + (k / many * 2 - 1) * h.wide * .985, inner = (a: number): number => h.radius - cutAt(h, a);
  for (const under of [0, .0022]) {
    const from = place.length / 3, s = under ? -1 : 1;
    for (let k = 0; k <= many; k++) for (let i = 0; i <= rings; i++) { const a = angle(k), r = inner(a) + (h.radius - inner(a)) * i / rings; point(a, r, under, [Math.sin(a) * slope / l * s, s / l, Math.cos(a) * slope / l * s], under ? 1 : 0); }
    grid(from, rings, !!under);
  }
  let from = place.length / 3;
  for (let k = 0; k <= many; k++) for (const under of [-.0006, .0030]) { const a = angle(k); point(a, inner(a) - .0004, under, [-Math.sin(a), 0, -Math.cos(a)], 2); }
  grid(from, 1, true);
  from = place.length / 3;
  for (let k = 0; k <= many; k++) for (let i = 0; i <= around; i++) {
    const a = angle(k), b = i / around * 2 * Math.PI, c = Math.cos(b), s = Math.sin(b), r = RIM * Math.min(1, .45 + Math.min(k, many - k) * .3);
    place.push(Math.sin(a) * (h.radius + c * r), -.001 + s * r * 1.1, Math.cos(a) * (h.radius + c * r)); normal.push(Math.sin(a) * c, s, Math.cos(a) * c); kind.push(3);
  }
  grid(from, around, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(index);
  return g;
}

export function hatGeometry(h: HatShape, size: Size = 'close'): THREE.BufferGeometry {
  // fine steps round the cut, coarse ones elsewhere
  const angles: number[] = [];
  const wide = { close: .045, play: .15, far: .32 }[size], from = h.cut - h.wide * 1.25;
  for (let a = -Math.PI; a < Math.PI;) { angles.push(a); if (h.deep && a > from - 1e-6 && a < h.cut + h.wide * 1.25) a += { close: .0035, play: .018, far: .03 }[size]; else a = h.deep && a < from ? Math.min(a + wide, from) : a + wide; } // (a wide step never passes over the cut)
  angles.push(Math.PI);
  const g = new THREE.BufferGeometry(), place: number[] = [], normal: number[] = [], kind: number[] = [], index: number[] = [], rings = { close: 22, play: 6, far: 3 }[size];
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
  // torn fibres of bamboo, standing out of the raw edge every way
  for (let i = 0, many = h.deep ? { close: 150, play: 24, far: 0 }[size] : 0; i < many; i++) {
    const s = (i + .5 + .45 * rough(i, 3)) / many * 2 - 1, a = h.cut + s * h.wide * .99, r = h.radius - cutAt(h, a), long = .0016 + .0075 * Math.abs(rough(i * 1.9, 7)) ** 1.6, wide = .00022 + .0004 * Math.abs(rough(i * 3.1, 1));
    const lean = rough(i * 2.3, 5) * 1.1 - s * .9, up = rough(i * 1.3, 8) * .55, from = at(a, r - .0008, rough(i, 9) * .0012 + .001), n = place.length / 3;
    const out: [number, number, number] = [Math.sin(a + lean) * long, up * long, Math.cos(a + lean) * long], across: [number, number, number] = [Math.cos(a + lean) * wide, wide * .5, -Math.sin(a + lean) * wide];
    place.push(from[0] - across[0], from[1] - across[1], from[2] - across[2], from[0] + across[0], from[1] + across[1], from[2] + across[2], from[0] + out[0], from[1] + out[1], from[2] + out[2]);
    for (let k = 0; k < 3; k++) { normal.push(Math.sin(a) * .5, .8, Math.cos(a) * .5); kind.push(2); }
    index.push(n, n + 1, n + 2);
  }
  const around = { close: 9, play: 5, far: 3 }[size], bound = angles.filter((a) => !h.deep || Math.abs(a - h.cut) > h.wide * .985), rim = place.length / 3;
  bound.forEach((a, k) => {
    const turn = (a * 11 / (2 * Math.PI) + 9.3) % 1, wrap = (x: number): number => Math.exp(-(((turn - x) / .022) ** 2)), tie = Math.min(1, wrap(.47) + wrap(.53)), end = Math.min(1, .55 + .12 * rough(a * 7, 2) + Math.max(0, Math.abs(a - h.cut) - h.wide * .985) / .02), r = RIM * end * (1 + .34 * tie + .05 * Math.sin(a * 140));
    for (let i = 0; i <= around; i++) {
      const b = i / around * 2 * Math.PI, c = Math.cos(b), s = Math.sin(b);
      place.push(Math.sin(a) * (h.radius + c * r), -.001 + s * r * 1.1, Math.cos(a) * (h.radius + c * r)); normal.push(Math.sin(a) * c, s, Math.cos(a) * c); kind.push(3 + tie);
    }
    if (k && !(h.deep && bound[k - 1] < h.cut && bound[k] > h.cut)) for (let i = 0; i < around; i++) { const q = rim + k * (around + 1) + i, o = q - around - 1; index.push(o, q, o + 1, q, q + 1, o + 1); }
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(index);
  return g;
}

export function hatMaterial(h: HatShape, wet: N): THREE.Material {
  const m = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide, metalness: 0, name: 'head: straw hat' }), p = positionGeometry, kind = attribute('kind', 'float');
  const flat = Math.hypot(1, h.rise / h.radius), r = max(length(p.xz), .004), a = atan(p.x, p.z), down = r.mul(flat).add(mx_noise_float(p.mul(22)).mul(.0014));
  const outer = step(ROWS.hoop, down), touch = mix(ROWS.inner.touch, ROWS.outer.touch, outer), many = mix(ROWS.inner.many, ROWS.outer.many, outer).div(2 * Math.PI);
  const reach = sqrt(max(down.mul(down).sub(touch.mul(touch)), 1e-6)), lean0 = atan(reach, touch).mul(flat);
  const one = a.add(lean0).mul(many), two = a.sub(lean0).mul(many), fat = clamp(many.mul(flat).mul(HALF).div(reach), 0, .42);
  /** one strip across its own width: its height, and how fast that changes */
  const strip = (x: N, other: N, family: number): { on: N; high: N; lean: N } => {
    // split by hand: no two of one width, none quite straight or in its place, here and there one worn through
    const own = mx_noise_float(vec3(floor(x).mul(5.3), outer.mul(9), family)), wear = mx_noise_float(vec3(floor(x).mul(3.1), other.mul(.33), family + 20));
    const w = fat.mul(own.mul(.55).add(1).add(mx_noise_float(vec3(floor(x).mul(7), other.mul(2.6), family)).mul(.14))).min(.46);
    const c = fract(x).sub(.5).sub(mx_noise_float(vec3(floor(x).mul(2.3), other.mul(.5), family + 5)).mul(fat.oneMinus().mul(.34))), on = smoothstep(w, w.mul(.84), abs(c)).mul(smoothstep(.60, .54, wear));
    return { on, high: float(1).sub(c.div(w).mul(c.div(w)).mul(.5)).mul(on), lean: c.div(w).negate().mul(on) };
  };
  const A = strip(one, two, 1), B = strip(two, one, 2), over = mod(floor(one).add(floor(two)), 2), topA = step(.5, over);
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
  colour = colour.add(vec3(.17, .098, .046).mul(mx_noise_float(p.mul(1300)).mul(.6).add(.7)).mul(raw)).add(bound.mul(rim));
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

/** A portrait sets moisture once. Out on the street the split cane
 * sheds rain much faster than a coat, and shelters most of his face. */
export class Cane {
  readonly wet: N;
  readonly beads: THREE.InstancedMesh[] = [];
  constructor(damp: number) { this.wet = t.uniform(damp); }

  rain(hat: THREE.Vector4, coat: THREE.Vector4, today: { wet: { value: number }; drops: { value: number } }, ready: boolean): void {
    this.wet.value = hat.x;
    today.wet.value = .106 + .48 * coat.y;
    today.drops.value = .57 * coat.y;
    // The first draw warms the glass, including if it is dry. Once
    // warm, no glass is sent to the renderer until the brim is wet.
    const n = Math.round(46 * hat.y * hat.x);
    for (const mesh of this.beads) {
      mesh.visible = n > 0 || !ready;
      mesh.count = Math.min(mesh.instanceMatrix.count, Math.max(1, n));
    }
  }
}

/** water hanging from the rim, not yet fallen */
export function drops(h: HatShape, count = 150): THREE.InstancedMesh {
  const g = new THREE.SphereGeometry(1, 10, 8), m = new THREE.MeshPhysicalNodeMaterial({ name: 'head: drops', color: 0x0c0f14, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .5, envMapIntensity: 3 });
  const mesh = new THREE.InstancedMesh(g, m, count), to = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const a = (i + .5 * rough(i, 2)) / count * 2 * Math.PI - Math.PI, big = Math.abs(rough(i * 1.7, 5)) ** 2, r = .0006 + .0019 * big, long = 1.15 + big * 1.1;
    // Scatter the first drops all round it. The complete set for a
    // portrait is unchanged (59 and 150 are coprime).
    to.makeScale(r, r * long, r).setPosition(Math.sin(a) * h.radius, h.deep && Math.abs(a - h.cut) < h.wide * 1.1 ? -9 : -RIM * 1.1 - r * long * .8, Math.cos(a) * h.radius); mesh.setMatrixAt(count === 150 ? i * 59 % count : i, to);
  }
  return mesh;
}
