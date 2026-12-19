// Dress one wall of a block from the kit: a reference for the city generator, and
// what the proof scene uses. A wall is cut into tenements a few bays wide, each
// with its own paint, bay mix and habits, so the face reads as many buildings
// grown together (ADR 0001), never one grid.
import * as THREE from 'three/webgpu';
import { BAY_W, ST } from './modules';
import { rng } from './rng';
import type { KitChunk } from './kit';
import type { Look } from './index';

export interface FacadeOpts {
  /** the wall's left end at its foot, seen from outside */
  x: number; y: number; z: number;
  /** the wall faces +z turned by this yaw */
  yaw: number;
  bays: number;
  floors: number;
  seed: number;
  /** shopfronts on the lowest storey */
  shops?: boolean;
  /** Asked per bay with its world position. Bit 1: the full bay, not the flat LOD. Bit 2: small dressing (AC, cages, washing, pipes). */
  detail: (p: THREE.Vector3) => number;
  /** blade and box signs on the lower storeys */
  signs?: number;
  /** skip bays: return true to leave a hole (for a bridge mouth, a gate) */
  skip?: (bay: number, floor: number) => boolean;
}

const PAINTS: [number, number, number][] = [
  [1, 1, 1], [0.72, 0.86, 0.8], [1.0, 0.84, 0.74], [0.78, 0.87, 1.0], [0.6, 0.6, 0.6], [1.05, 0.93, 0.68], [0.5, 0.48, 0.45],
  [0.9, 0.74, 0.62], [0.66, 0.78, 0.7],
];
const PIPE_TINTS: [number, number, number][] = [[0.42, 0.13, 0.08], [0.55, 0.56, 0.56], [0.85, 0.85, 0.82], [0.3, 0.33, 0.3]];
const BLADE_SIGNS = ['wonton', 'pharmacy', 'mahjong', 'restaurant', 'inn', 'electric', 'dentist', 'goldsmith', 'clinic', 'herbal', 'watch', 'bonesetter', 'incense', 'tolet', 'kowloon-red'];
const FLAT_SIGNS = ['roast', 'congee', 'cafe', 'barber', 'store', 'seafood', 'laundry', 'hardware', 'pawn', 'noodle', 'wine', 'tea'];

const _p = new THREE.Vector3();

export function dressFacade(look: Look, chunk: KitChunk, o: FacadeOpts): void {
  const r = rng(o.seed * 977 + 13);
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.yaw);
  const one = new THREE.Vector3(1, 1, 1);
  const base = new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.y, o.z), q, one);
  const at = (lx: number, ly: number, lz = 0, ry = 0) => {
    const l = new THREE.Matrix4().compose(new THREE.Vector3(lx, ly, lz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), one);
    return new THREE.Matrix4().multiplyMatrices(base, l);
  };
  const world = (lx: number, ly: number, lz = 0) => _p.set(lx, ly, lz).applyMatrix4(base);

  let b = 0;
  while (b < o.bays) {
    const tw = Math.min(o.bays - b, r.int(2, 5));
    const paint = r.pick(PAINTS);
    const habit = r(); // what this tenement favours
    const pBalcony = habit < 0.25 ? 0.55 : 0.12;
    const pWide = habit > 0.7 ? 0.45 : 0.1;
    const pCage = r.range(0.25, 0.65), pAC = r.range(0.3, 0.65), pWash = r.range(0.15, 0.45);
    const pRoom = habit > 0.4 && habit < 0.75 ? 0.3 : 0.08;
    const pipeTint = r.pick(PIPE_TINTS);
    const hasBig = r.chance(0.35);
    for (let i = b; i < b + tw; i++) {
      const lx = (i + 0.5) * BAY_W;
      for (let f = 0; f < o.floors; f++) {
        if (o.skip?.(i, f)) { r(); r(); r(); continue; }
        const ly = f * ST;
        const det = o.detail(world(lx, ly + ST / 2, 0));
        const seed = r();
        const k = r();
        const flat = r.chance(0.12) ? r.pick(PAINTS) : paint;
        const shade = r.range(0.82, 1.08);
        const tint: [number, number, number] = [flat[0] * shade, flat[1] * shade, flat[2] * shade];
        const m = at(lx, ly);
        const lod = !(det & 1);
        let type: string;
        if (o.shops && f === 0) type = r.chance(0.85) ? 'bay.shop' : 'bay.blank';
        else if (k < pBalcony) type = 'bay.balcony';
        else if (k < pBalcony + pWide) type = 'bay.wide';
        else if (k < pBalcony + pWide + pRoom) type = 'bay.room';
        else if (k < pBalcony + pWide + pRoom + 0.07) type = 'bay.blank';
        else type = 'bay.window';
        chunk.add(type, m, seed, { tint, lod });
        if (!(det & 2) || type === 'bay.shop') {
          // far bays still roll the dice, so nearer walls do not change when the tier does
          r(); r(); r(); r();
          continue;
        }
        const d1 = r(), d2 = r(), d3 = r(), d4 = r();
        if (type === 'bay.window' || type === 'bay.wide') {
          if (d1 < pCage) chunk.add('attach.cage', at(lx, ly + 0.85, 0.0), seed);
          else if (d1 < pCage + 0.12) chunk.add('attach.awning', at(lx, ly + 3.05, 0.0), seed, { tint: [0.9, 0.9, 0.9] });
          if (d2 < pAC) chunk.add('attach.ac', at(lx + (d2 * 7 % 1 - 0.5) * 1.6, ly + 0.18, d1 < pCage ? 0.62 : 0.0), seed);
          if (d3 < pWash && d1 >= pCage) chunk.add('attach.laundry', at(lx + (d3 * 5 % 1 - 0.5) * 1.2, ly + 1.15, 0.05), seed);
        } else if (type === 'bay.balcony') {
          if (d1 < 0.5) chunk.add('planter', at(lx + (d1 - 0.25) * 3, ly + 0.16, 0.6), seed);
          if (d2 < 0.35) chunk.add('attach.laundry', at(lx + 0.8, ly + 2.3, 0.3), seed);
          if (d3 < 0.3) chunk.add('attach.ac', at(lx - 1.0, ly + 2.6, 0.0), seed);
        } else if (type === 'bay.room') {
          if (d2 < 0.5) chunk.add('attach.ac', at(lx + 0.9, ly + 0.5, 1.3), seed);
          if (d3 < 0.4) chunk.add('attach.laundry', at(lx, ly + 1.2, 1.4), seed);
        } else if (d1 < 0.5) {
          chunk.add('attach.ac', at(lx, ly + 1.2, 0.0), seed);
        }
        if (d4 < 0.3) chunk.add('attach.cables', at(lx, ly + ST - 0.35, 0.02), seed);
        // a light left on outside: a tube over the window, or a bulb under the balcony above
        if (d4 > 0.87 && f >= 1 && f <= 8) {
          if (type === 'bay.balcony') chunk.add('bulb', at(lx + 0.6, ly + ST - 0.14, 0.55), seed, { lampScale: 0.55 });
          else if (type !== 'bay.room') chunk.add('tube.light', at(lx, ly + 2.95, 0.09), seed, { lampScale: 0.5 });
        }
      }
      // a downpipe on the seam between flats
      {
        if (i === b || r.chance(0.25)) {
          for (let f = 0; f < o.floors; f++) {
            if (!(o.detail(world(i * BAY_W + 0.1, f * ST, 0)) & 2)) continue;
            const big = hasBig && i === b;
            chunk.add(big ? 'attach.pipe.big' : 'attach.pipe', at(i * BAY_W + (big ? 0.2 : 0.08), f * ST), f * 0.137 % 1, { tint: pipeTint });
          }
        }
      }
    }
    b += tw;
  }

  // signs on the lower storeys: blades out from the wall, boards over the shops
  const ns = o.signs ?? 0;
  const rs = rng(o.seed * 31 + 5);
  for (let s = 0; s < ns; s++) {
    const bi = rs.int(0, Math.max(0, o.bays - 1));
    const blade = rs.chance(0.65);
    if (blade) {
      const f = rs.int(1, Math.min(7, o.floors - 1));
      const h = rs.range(2.2, 4.6);
      const id = rs.pick(BLADE_SIGNS);
      const rect = look.atlas.rect(id);
      const w = h * rect.aspect;
      const lx = bi * BAY_W, ly = f * ST + rs.range(0.2, 1.2) + h / 2;
      const out = 0.35 + w / 2;
      look.sign(chunk, id, at(lx, ly, out, Math.PI / 2), h, { depth: 0.18 });
      chunk.add('sign.bracket', at(lx, ly + h / 2 + 0.05, 0, -Math.PI / 2), 0);
    } else if (o.shops) {
      const id = rs.pick(FLAT_SIGNS);
      const rect = look.atlas.rect(id);
      const h = Math.min(0.75, (BAY_W * 0.8) / rect.aspect);
      look.sign(chunk, id, at((bi + 0.5) * BAY_W, 3.05, 0.2), h, { depth: 0.14 });
    }
  }
}
