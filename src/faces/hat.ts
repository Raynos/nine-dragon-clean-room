// Ren Tao's hat: two families of split bamboo woven over a dark lining, a bound rim, and the piece cut out of its front
// edge. The cut is a real hole, so light falls through it onto his eye.
import * as THREE from 'three/webgpu';
import { t, type N } from './tsl';
import type { Size } from './eyes';

const { atan, attribute, clamp, length, mix, mx_noise_float, normalize, positionGeometry, smoothstep, step, transformNormalToView, vec3 } = t;

export interface HatShape { radius: number; rise: number; cut: number; wide: number; deep: number }
export const HAT: HatShape = { radius: .232, rise: .128, cut: .21, wide: .066, deep: .033 };
/** the same hat before anybody cut it */
export const WHOLE: HatShape = { ...HAT, deep: 0 };
const RIM = .0056;

/** Press just the upper centimetre of the loose locks into the band.
 * Work in the tilted oval's coordinates when the groom is fitted, before
 * the first upload. Ends outside the pad are still free to swing. */
export function tuck(hair: THREE.BufferGeometry, hat: { up: number; back: number; tilt: number }): void {
  const p = hair.getAttribute('position'), c = Math.cos(hat.tilt), s = Math.sin(hat.tilt);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) - hat.up;
    if (y < -.019) continue;
    const z = p.getZ(i) - hat.back, h = y * c + z * s;
    if (h < -.009) continue;
    const x = p.getX(i), back = z * c - y * s;
    const r2 = (x / .070) ** 2 + (back / .093) ** 2;
    if (r2 <= 1) continue;
    const t = Math.min(1, (h + .009) / .010);
    const scale = 1 + (1 / Math.sqrt(r2) - 1) * t * t * (3 - 2 * t);
    p.setXYZ(i, x * scale, hat.up + h * c - back * s * scale, hat.back + h * s + back * c * scale);
  }
}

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

/** An oval sweatband bears on the forehead and temples. The thin crossed
 * splints under the cone connect it to the lining. Both stay clear of
 * the cut, so they can share the winding on the rim in the same draw. */
function seat(h: HatShape, size: Size, place: number[], normal: number[], kind: number[], index: number[]): void {
  const steps = { close: 52, play: 28, far: 16 }[size], first = place.length / 3;
  // Cross section of the padded winding. The ends turn back into the hair.
  const pad = [
    [68, 93, 4, .1, -.995], [78, 102, 1, .5, -.866], [80, 103, 5, .98, -.2],
    [79, 101, 10, .96, .28], [78, 100, 13, 1, .03], [75, 96, 19, .74, .67], [65, 85, 19, .1, .995],
  ] as const;
  const row = size === 'close' ? pad : size === 'play' ? [pad[0], pad[1], pad[2], pad[5], pad[6]] : [pad[0], pad[1], pad[5]];
  for (let i = 0; i <= steps; i++) {
    const a = 2 * Math.PI * i / steps, x = Math.sin(a), z = Math.cos(a);
    const warp = .0007 * Math.sin(7 * a) + .0006 * Math.sin(11 * a);
    for (const [rx, rz, y, side, up] of row) {
      const k = place.length / 3;
      place.push(x * (rx / 1000 + warp), y / 1000 + warp, z * (rz / 1000 + warp));
      normal.push(x * side, up, z * side); kind.push(5);
      if (i && k > first + i * row.length) {
        const p = k - row.length;
        index.push(p - 1, k - 1, p, p, k - 1, k);
      }
    }
  }
  const pairs = size === 'close' ? 16 : 8;
  // A narrow split hoop takes the ends of the splints. Follow the cone
  // right round the oval. A level hoop would break through at the ends.
  const meet = (x: number, z: number): number => {
    const at = Math.hypot(x, z) / h.radius;
    return h.rise * (1 - at) + .010 * Math.sin(at * Math.PI) - .00165;
  };
  const count = size === 'close' ? 48 : size === 'play' ? 16 : 8;
  const turns = size === 'close' ? [-1, 0, 1] : [-1, 1];
  for (let i = 0; i <= count; i++) {
    const a = 2 * Math.PI * i / count;
    for (const j of turns) {
      const k = place.length / 3;
      const x = Math.sin(a) * (.098 + j * .0045), z = Math.cos(a) * (.115 + j * .0045);
      place.push(x, meet(x, z) - (j ? 0 : .0029), z);
      normal.push(Math.sin(a) * (j * .64 - .3), j === -1 ? -.34 : -.94, Math.cos(a) * (j * .64 - .3));
      kind.push(5);
      if (i && j > -1) {
        const p = k - turns.length;
        index.push(p - 1, k - 1, p, p, k - 1, k);
      }
    }
  }
  for (let i = 0; i < pairs; i++) for (const way of size === 'far' ? [1] : [-1, 1]) {
    const start = place.length / 3, a = (i + .5) * 2 * Math.PI / pairs;
    // One set passes just outside the other at the crossing.
    for (const end of [false, true]) for (const side of [-1, 1]) {
      const b = a + (end ? way * Math.PI / pairs : 0) + side * .028;
      const x = Math.sin(b) * (end ? .098 + way * .002 : .074);
      const z = Math.cos(b) * (end ? .115 + way * .002 : .097);
      const y = end ? meet(x, z) : .014;
      place.push(x, y, z); normal.push(.95 * Math.sin(b), -.312, .95 * Math.cos(b)); kind.push(6);
    }
    index.push(start, start + 1, start + 2, start + 2, start + 1, start + 3);
  }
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
  seat(h, size, place, normal, kind, index);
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

export function hatMaterial(h: HatShape, wet: N, weave: THREE.Texture): THREE.MeshPhysicalNodeMaterial {
  const m = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide, metalness: 0, name: 'head: straw hat' });
  // Plan view of a 480 mm square. The slice keeps its original local
  // coordinates as it flies. A pore or a splint crosses the cut once.
  const p = positionGeometry, r = length(p.xz), a = atan(p.x, p.z), kind = attribute('kind', 'float');
  const d = t.texture(weave, p.xz.mul(.232 / (.48 * h.radius)).add(.5));
  const top = step(.5, kind).oneMinus(), raw = step(1.5, kind).mul(step(2.5, kind).oneMinus()), rim = step(2.5, kind);
  const split = smoothstep(.18, .57, d.b);
  const strand = mx_noise_float(vec3(a.mul(8), p.y.mul(775), r.mul(775)));
  const twist = a.mul(175).add(p.y.mul(692)).add(r.mul(983)).sin();
  const winding = strand.mul(.33).add(twist.mul(.14)).add(.52);
  const inside = step(4.5, kind);
  const bound = mix(vec3(.028,.013,.006), vec3(.115,.062,.028), winding)
    .mul(mix(1, .65, kind.sub(3).clamp(0,1))).mul(mix(1, 2.2, step(5.5, kind)));
  const fill = mix(vec3(.004,.003,.003), vec3(.037,.029,.022), d.a.mul(2.23).min(1));
  const cane = vec3(.365,.201,.099).mul(d.a.mul(d.a)).add(vec3(.014,.008,.004));
  const wood = mix(fill, cane, split);
  const torn = vec3(.215,.131,.054).mul(strand.mul(.42).add(.87));
  const under = vec3(.021,.014,.008).mul(d.a.mul(.62).add(.76));
  const colour = mix(mix(mix(under, wood, top), torn, raw), bound, rim);
  m.colorNode = colour.mul(mix(1, .72, wet));

  // Slopes and contact occlusion are filtered together in cane.py.
  // Across the lacquer a reflected lamp breaks on each raised edge.
  const slope = d.rg.sub(.5).mul(2.13);
  const bend = vec3(slope.x, 0, slope.y).mul(top).add(vec3(0, twist.mul(.18).add(strand.mul(.27)), 0).mul(rim));
  const shell = attribute('normal', 'vec3');
  m.normalNode = normalize(transformNormalToView(shell.add(bend)));
  m.clearcoatNormalNode = normalize(transformNormalToView(shell.add(bend.mul(.59))));
  const visible = smoothstep(.0038, .00075, length(t.fwidth(p)));
  const bead = smoothstep(.185, .37, mx_noise_float(p.mul(381))).mul(wet).mul(visible);
  const outside = inside.oneMinus();
  const exposed = split.mul(top).max(rim).mul(outside);
  const polished = d.b.mul(top).add(winding.mul(rim)).mul(outside);
  const film = wet.mul(exposed);
  m.roughnessNode = clamp(t.float(.799).sub(polished.mul(.32)).sub(film.mul(.21)).sub(bead.mul(.25).mul(outside)), .112, .88);
  m.specularIntensityNode = mix(1, .4, inside);
  m.clearcoatNode = film.mul(bead.mul(.75).add(.22));
  m.clearcoatRoughnessNode = mix(.19, .085, bead);
  m.aoNode = mix(1, mix(.57, 1, split), top).mul(mix(1, .62, inside));
  return m;
}
/** A portrait sets moisture once. Out on the street the split cane
 * sheds rain much faster than a coat, and shelters most of his face. */
export class Cane {
  readonly wet: N;
  readonly beads: THREE.InstancedMesh[] = [];
  shape = HAT;
  falling = 0;
  constructor(damp: number, readonly frame = new THREE.Group()) { this.wet = t.uniform(damp); }

  rain(hat: THREE.Vector4, coat: THREE.Vector4, today: { wet: { value: number }; drops: { value: number } }, ready: boolean): void {
    this.wet.value = hat.x;
    this.falling = hat.z;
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

// The beads on a worn hat change their count and matrices with the rain,
// never their material. Share the glass through a change of head detail.
// A standalone portrait keeps its own material without Worn's fade mask.
const glass = () => new THREE.MeshPhysicalNodeMaterial({ name: 'head: drops', color: 0x0c0f14, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .5, envMapIntensity: 3 });
let wornGlass: THREE.MeshPhysicalNodeMaterial | undefined;

/** water hanging from the rim, not yet fallen */
export function drops(h: HatShape, count = 150, worn = false): THREE.InstancedMesh {
  const g = new THREE.SphereGeometry(1, 10, 8), m = worn ? wornGlass ??= glass() : glass();
  const mesh = new THREE.InstancedMesh(g, m, count), to = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const a = (i + .5 * rough(i, 2)) / count * 2 * Math.PI - Math.PI, big = Math.abs(rough(i * 1.7, 5)) ** 2, r = .0006 + .0019 * big, long = 1.15 + big * 1.1;
    // Scatter the first drops all round it. The complete set for a
    // portrait is unchanged (59 and 150 are coprime).
    to.makeScale(r, r * long, r).setPosition(Math.sin(a) * h.radius, h.deep && Math.abs(a - h.cut) < h.wide * 1.1 ? -9 : -RIM * 1.1 - r * long * .8, Math.cos(a) * h.radius); mesh.setMatrixAt(count === 150 ? i * 59 % count : i, to);
  }
  return mesh;
}
