// Real depth on the nearest facades. The mass reserves two metres around
// playable floors. Keep everything here within 1.1 m of the checked surface
// and leave the two detailed shops-and-stairs towers to the street kit.
import * as THREE from 'three/webgpu';
import { Geo, S, NX, NZ, PX, PY } from '../look/geo';
import { hash3, rng, type Rng } from '../look/rng';
import { substructure } from './structure';
import { streetSet } from '../look/ranges';
import { along, type Face } from './faces';

const RAIL = 0x3c4648, STEEL = 0x61635e;
const CLOTH = [0x347065, 0xb3463b, 0xb6b3a3, 0xe7b24f, 0x4e8c91];
const BANNER = [0x8c3643, 0xa44628, 0x315363, 0x25604f];
const BEAM = NZ | PX | NX;
export const bays = (width: number) => Math.max(1, Math.round(width / 3.1));
export const yawOf = (f: Face) => Math.atan2(f.n[0], f.n[2]);

function balcony(g: Geo, r: Rng, x: number, y: number, w: number, h: number, small: boolean): void {
  const tint = r.pick(CLOTH), half = w * 0.5;
  g.hex(0x93867a).box(w, 0.16, 1.07, x, y + 0.09, 0.51, NZ);
  g.hex(0x292b29).box(w, 0.09, 1.01, x, y + 0.2, 0.49, NZ | PY);
  g.hex(tint).box(w, 0.42, 0.09, x, y + 0.42, 1, NZ);
  g.hex(RAIL).box(w, 0.069, 0.09, x, y + 1.09, 1, BEAM);
  for (let i = 0; i <= 4; i++) {
    const u = x - half + 0.06 + i * (w - 0.12) / 4;
    g.rectZ(u - 0.027, y + 0.61, u + 0.027, y + 1.08, 1.02);
    if (i === 0 || i === 4) g.box(0.068, 0.9, 0.97, u, y + 0.65, 0.51, NZ | PY);
  }
  if (r.chance(0.57)) {
    // A sunblind or hanging washing. The fabric sags towards the street.
    const length = r.range(0.78, 0.95) * h;
    g.hex(r.pick(CLOTH)).at(x, y + length - 0.12, 0.5, 0, 0.24)
      .box(w, 0.075, 1.02, 0, 0, 0, NZ | PX | NX).pop();
    g.hex(r.pick(BANNER)).rectZ(x - half, y + length - 0.46, x + half, y + length - 0.22, 1.01);
    if (!small) {
      const n = r.int(2, 4);
      for (let i = 0; i < n; i++) {
        const dx = (w - 0.24) / n, l = x - half + 0.12 + i * dx;
        g.hex(r.pick(CLOTH)).rectZ(l, y + r.range(0.65, 1.1), l + dx - 0.075, y + length - 0.25, 0.88);
      }
    }
  } else {
    const u = x + r.range(-0.28, 0.28) * w;
    g.hex(0x9a5340).box(w * 0.4, 0.29, 0.3, u, y + 0.78, 0.84, NZ);
    for (let i = -1; i <= 1; i++) {
      const a = u + i * w * 0.14, h0 = y + r.range(1.07, 1.37);
      g.hex(r.pick([0x739142, 0x3b7447, 0x83884c])).rectZ(a - 0.22, y + 0.92, a + 0.21, h0, 0.86);
      g.hex(r.pick([0xbc496c, 0x559549, 0xde866d])).rectZ(a - 0.14, h0 - 0.06, a + 0.18, h0 + 0.11, 0.87);
    }
  }
}

function residential(g: Geo, f: Face, r: Rng, phone: boolean): void {
  const W = f.w, H = f.h, nx = bays(W), ny = bays(H), w = W / nx, h = H / ny;
  const tint = r.pick([0x695247, 0x405f5f, 0x92816d, 0x494646, 0x776459]);
  g.hex(tint).box(W, 0.43, 0.32, W / 2, 0.2, 0.14, NZ);
  g.hex(0xbda883).box(W, 0.085, 0.42, W / 2, 0.41, 0.19, BEAM);
  const industrial = f.at[1] < 207;
  if (industrial || r.chance(0.51)) {
    const x = r.chance(0.5) ? 0.32 : W - 0.32, width = industrial ? 0.27 : 0.13;
    g.hex(industrial ? 0x953a17 : STEEL).box(width, H, width, x, H / 2, width / 2 + 0.02, NZ);
    for (let j = 0; j < ny; j++) g.hex(RAIL).box(width + 0.11, 0.13, width + 0.12, x, h * (j + 0.43), width / 2 + 0.03, NZ);
  }
  for (let j = 0; j < ny; j++) {
    const y = h * j;
    if (j > 0 && r.chance(0.52)) g.hex(tint).box(W, 0.11, 0.27, W / 2, y + 0.015, 0.12, BEAM);
    for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) * w, p = r();
      if (p < 0.095) balcony(g, r, x, y, w * 0.91, h, phone);
      else if (p < 0.19) {
        const h0 = y + 0.75 * h;
        g.hex(r.pick(BANNER)).at(x, h0, 0.36, 0, 0.23).box(w * 0.93, 0.095, 0.84, 0, 0, 0, BEAM).pop();
        g.hex(0xe9d393).rectZ(x - w * 0.457, h0 - 0.21, x + w * 0.457, h0 - 0.12, 0.77);
      } else if (p < 0.235 && j > 0) {
        g.hex(0xbdb8a5).box(1.16, 0.54, 0.53, x, y + 0.41, 0.25, NZ);
        g.hex(RAIL).rectZ(x - 0.49, y + 0.2, x + 0.21, y + 0.62, 0.53);
      }
    }
  }
}

function ducts(g: Geo, f: Face, r: Rng): void {
  // Long exposed undersides have cross-girders and two mains on hangers.
  for (let a = 0.25; a < f.w; a += 5) g.hex(0x494947).box(0.34, f.h, 0.4, a, f.h / 2, 0.2, NZ);
  const dx = r.chance(0.5) ? 0.9 : f.w - 1.9;
  for (let i = 0; i < 2; i++) {
    const d = i ? 0.29 : 0.19, x = dx + i * 0.38;
    g.hex(i ? 0x813b29 : 0x49605b).box(d, f.h, d, x, f.h / 2, 0.58, NZ);
  }
  for (let y = 1; y < f.h; y += 5) {
    g.hex(0x373631).box(1.12, 0.17, 0.78, dx + 0.19, y, 0.39, NZ);
    g.color(2.4, 1.3, 0.5).surf(S.emissive).rectZ(dx - 0.19, y - 0.07, dx + 0.54, y + 0.07, 0.8).surf(S.concrete);
  }
}

// The spanning blocks over Square and the bend in the rail are visible
// from much farther away than an individual balcony. Use one continuous
// set of girders here, even when standing at the far end of the street.
function longSpan(f: Face): boolean {
  if (f.n[1] !== -1 || f.w * f.h < 60) return false;
  const [x, y, z] = along(f, f.w / 2, f.h / 2);
  return y >= 270 && y <= 330 && x >= -45 && x < 80 && z >= -90 && z <= 41
    && (f.at[0] >= -48 || f.at[2] >= -16 || f.at[2] + f.h <= -42);
}

function girders(g: Geo, f: Face, r: Rng, phone: boolean): void {
  // The local X axis runs along the deck. Flip the long, narrow ones so
  // the joists always cross the shorter span. Local +Z is down.
  const w = Math.max(f.w, f.h), h = Math.min(f.w, f.h);
  g.at(...f.at, 0, Math.PI / 2);
  if (f.w < f.h) g.at(f.w, 0, 0, 0, 0, Math.PI / 2);
  const paint = r.pick([0x77534a, 0x85503c, 0x4e635d, 0x60676a, 0x7d6c5c]);
  const beam = r.pick([0x394044, 0x4c4846, 0x4b4642]);
  for (const j of [.31, h - .31]) {
    g.hex(beam).box(w, .32, .69, w / 2, j, .318, NZ);
    g.hex(paint).box(w, .572, .13, w / 2, j, .71, NZ);
  }
  const pipe = r.chance(.5) ? 1.37 : h - 1.37;
  const drop = r.chance(.5) ? .9 : .78;
  g.hex(r.pick([0xa54228, 0x938376, 0x4e796e])).box(w, .304, .307, w / 2, pipe, drop);
  if (!phone) g.hex(STEEL).box(w, .161, .157, w / 2, pipe + .412, drop);
  const n = Math.ceil(w / 5);
  for (let j = 0; j < n; j++) {
    const x = (j + .5) * w / n;
    g.hex(beam).box(.236, h - .77, .562, x, h / 2, .258, NZ);
    if (!phone) g.hex(paint).box(.438, h - .62, .121, x, h / 2, .581, NZ);
    g.hex(RAIL).box(.188, .938, drop + .196, x, pipe + .161, (drop + .196) / 2, NZ);
    if (j % 2 === 0) {
      const y = pipe < h / 2 ? h - 1.61 : 1.61;
      g.hex(0x323332).box(.614, 1.93, .281, x, y, .659);
      g.surf(S.emissive).color(1.56, .962, .462)
        .rectZ(x - .149, y - .833, x + .149, y + .833, .806).surf(S.concrete);
    }
  }
  if (f.w < f.h) g.pop();
  g.pop();
}

// Galleries on the high faces looking back towards Siu's Roof. The floor
// spacing follows the actual window bays of each wall. Break long runs at
// different floors and leave the two walls of the lived-in yard to its kit.
function gallery(g: Geo, f: Face, r: Rng, phone: boolean): void {
  const [x, y, z] = along(f, f.w / 2, f.h / 2);
  if (f.n[1] || f.w < 10 || f.h < 15 || y <= 333 || y >= 419
    || (72 - x) * f.n[0] + (-54 - z) * f.n[2] <= 0
    || Math.hypot(x - 72, z + 54) > 94) return;
  if (f.at[1] < 350 && (x === 90 && Math.abs(z + 67) < 16 || z === -80 && Math.abs(x - 78) < 15)) return;
  g.at(...f.at, yawOf(f));
  const n = bays(f.h), h = f.h / n, w = f.w;
  const paint = r.pick([0x7e453d, 0x44605e, 0x9a6c49, 0x7c805f, 0x977967]);
  const x0 = r.chance(.5) ? .62 : w - .62;
  const run = r.int(3, 5);
  g.hex(0x3e3b39).box(.48, f.h, .593, x0, f.h / 2, .29, NZ);
  g.hex(paint).box(.314, f.h, .383, x0, f.h / 2, .694, NZ);
  for (let j = r.int(0, 2); j < n; j += run) {
    const a = j * h, gap = w * r.range(.57, .91);
    const l = x0 < 1 ? 0 : w - gap;
    g.hex(0x59514c).box(w, .443, .715, w / 2, a + .222, .35, NZ);
    g.hex(0xcfb89b).box(gap, .185, 1.057, l + gap / 2, a + .46, .522, NZ);
    g.hex(paint).box(gap, .73, .133, l + gap / 2, a + .898, .964, NZ);
    g.hex(RAIL).box(gap, .126, .206, l + gap / 2, a + 1.309, .962, BEAM);
    if (!phone) {
      const count = Math.ceil(gap / 5.2);
      for (let i = 0; i <= count; i++) {
        const p = l + .118 + i * (gap - .236) / count;
        g.hex(RAIL).box(.169, 1.24, .178, p, a + .721, .962, NZ);
      }
    }
    if (r.chance(.58)) {
      const mid = l + gap / 2;
      g.hex(r.pick(BANNER)).at(mid, a + h - .334, .49, 0, .19)
        .box(gap, .124, 1.088, 0, 0, 0, BEAM).pop();
      g.surf(S.emissive).color(1.44, .84, .336)
        .rectZ(l + .221, a + h - .529, l + gap - .221, a + h - .439, 1.037).surf(S.concrete);
    }
  }
  g.pop();
}

export function framing(faces: Face[], material: THREE.Material, phone: boolean): THREE.Mesh {
  const g = new Geo();
  for (const f of faces) {
    if (longSpan(f)) girders(g, f, rng(hash3(...f.at) * 1e4), phone);
    else if (!f.n[1] && f.w >= 10 && f.h >= 15 && f.at[1] + f.h > 333)
      gallery(g, f, rng(hash3(...f.at) * 1e4), phone);
  }
  substructure(g, phone);
  const mesh = streetSet(g.build(), material);
  mesh.name = 'High galleries and overhead mains';
  mesh.matrixAutoUpdate = false;
  return mesh;
}

/** The walls themselves stay in the skyline. Keep a list of small face
 * descriptions so a phone can release the fittings on the far side of town.
 * Each face has its own seed, so a return trip rebuilds the same laundry. */
export class DistrictDetail {
  private readonly bounds = new THREE.Box3();
  mesh: THREE.Mesh | null = null;

  constructor(private readonly name: string, private readonly faces: readonly Face[],
    private readonly material: THREE.Material, private readonly phone: boolean) {
    const point = new THREE.Vector3();
    for (const f of faces) {
      this.bounds.expandByPoint(point.set(...f.at));
      this.bounds.expandByPoint(point.set(...along(f, f.w, f.h)));
    }
    // Each patch is axis aligned. Include the awnings and pipes projecting
    // from the front, and overhang at either side.
    this.bounds.expandByScalar(2);
  }

  update(parent: THREE.Group, eye: THREE.Vector3, range: number): void {
    if (this.phone) {
      const d = this.bounds.distanceToPoint(eye);
      if (!this.mesh && d > range + 6) return;
      if (this.mesh && d > range + 20) {
        parent.remove(this.mesh);
        this.mesh.geometry.dispose();
        this.mesh = null;
        return;
      }
    }
    if (!this.mesh) {
      const g = new Geo();
      for (const f of this.faces) {
        const r = rng(hash3(...f.at) * 10000);
        g.at(...f.at, yawOf(f), -f.n[1] * Math.PI / 2);
        if (f.n[1]) ducts(g, f, r);
        else residential(g, f, r, this.phone);
        g.pop();
      }
      this.mesh = new THREE.Mesh(g.build(), this.material);
      this.mesh.name = 'Balconies ' + this.name;
      this.mesh.matrixAutoUpdate = false;
      parent.add(this.mesh);
    }
    this.mesh.visible = this.mesh.geometry.boundingBox!.distanceToPoint(eye) < range;
  }
}

export function details(faces: Face[], material: THREE.Material, phone: boolean): DistrictDetail[] {
  const groups = new Map<string, Face[]>();
  for (const f of faces) {
    const [x, y, z] = along(f, f.w / 2, f.h / 2);
    if (x < -135 || x > 135 || z < -105 || z > 140 || y > 333 || y < 167 || f.n[1] > 0 || longSpan(f)) continue;
    const pad = 1.15;
    // Keep tower fronts above S1 and the base of the freight run intact.
    if (x + Math.abs(f.u[0]) * f.w / 2 > -115 - pad && x - Math.abs(f.u[0]) * f.w / 2 < -50 + pad
      && z + (Math.abs(f.u[2]) * f.w + Math.abs(f.v[2]) * f.h) / 2 > -40 - pad
      && z - (Math.abs(f.u[2]) * f.w + Math.abs(f.v[2]) * f.h) / 2 < -18 + pad && y + f.h / 2 > 247) continue;
    const key = [Math.round(x / 54), Math.round((y - 250) / 50), Math.round(z / 54)].join('/');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(f);
  }
  return Array.from(groups, ([name, list]) => new DistrictDetail(name, list, material, phone));
}
