// Real depth on the nearest facades. The mass reserves two metres around
// playable floors. Keep everything here within 1.1 m of the checked surface
// and leave the two detailed shops-and-stairs towers to the street kit.
import * as THREE from 'three/webgpu';
import { Geo, S, NX, NZ, PX, PY } from '../look/geo';
import { hash3, rng, type Rng } from '../look/rng';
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

export interface DistrictDetail { mesh: THREE.Mesh; box: THREE.Box3 }
export function details(faces: Face[], material: THREE.Material, phone: boolean): DistrictDetail[] {
  const groups = new Map<string, Face[]>();
  for (const f of faces) {
    const [x, y, z] = along(f, f.w / 2, f.h / 2);
    if (x < -135 || x > 135 || z < -105 || z > 140 || y > 333 || y < 167 || f.n[1] > 0) continue;
    const pad = 1.15;
    // Keep tower fronts above S1 and the base of the freight run intact.
    if (x + Math.abs(f.u[0]) * f.w / 2 > -115 - pad && x - Math.abs(f.u[0]) * f.w / 2 < -50 + pad
      && z + (Math.abs(f.u[2]) * f.w + Math.abs(f.v[2]) * f.h) / 2 > -40 - pad
      && z - (Math.abs(f.u[2]) * f.w + Math.abs(f.v[2]) * f.h) / 2 < -18 + pad && y + f.h / 2 > 247) continue;
    const key = [Math.round(x / 54), Math.round((y - 250) / 50), Math.round(z / 54)].join('/');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(f);
  }
  const result: DistrictDetail[] = [];
  for (const [name, list] of groups) {
    const g = new Geo();
    for (const f of list) {
      const r = rng(hash3(...f.at) * 10000);
      g.at(...f.at, yawOf(f), -f.n[1] * Math.PI / 2);
      if (f.n[1]) ducts(g, f, r);
      else residential(g, f, r, phone);
      g.pop();
    }
    const geometry = g.build();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'Balconies ' + name;
    mesh.matrixAutoUpdate = false;
    result.push({ mesh, box: geometry.boundingBox! });
  }
  return result;
}
