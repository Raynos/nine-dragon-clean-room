// Dress one wall of a block from the kit: a reference for the city generator, and
// what the proof scene uses. A wall is cut into tenements a few bays wide, each
// with its own paint, bay mix and habits, so the face reads as many buildings
// grown together (ADR 0001), never one grid.
import * as THREE from 'three/webgpu';
import { BAY_W, ST } from './modules';
import { Geo, S, V3, xform } from './geo';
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

export interface BlockOpts extends FacadeOpts {
  /** how far, in metres, a part of the wall may step out of or back from its line; 0 keeps it flat */
  relief?: number;
  /** storeys at the foot that stay on the line (the shops, the street) */
  footFloors?: number;
  /** how far behind the line the block's sides and roofs are closed */
  body?: number;
  /** storeys by which roof lines may drop from `floors` */
  vary?: number;
}

/**
 * A whole face of a block with form at every scale: tenements of different heights, each a stack
 * of parts that step out of and back from the line, slots of darkness between some, terraces with
 * sheds, tanks and green where a part sets back, outside stairs, and fat pipes that turn corners.
 * The wall must face one of the four axes (yaw a multiple of a quarter turn).
 */
export function dressBlock(look: Look, chunk: KitChunk, o: BlockOpts): void {
  const r = rng(o.seed * 613 + 7);
  const relief = o.relief ?? 2.4, foot = o.footFloors ?? (o.shops ? 2 : 0), body = o.body ?? 6, vary = o.vary ?? 0;
  const s = Math.sin(o.yaw), c = Math.cos(o.yaw);
  const W = (lx: number, ly: number, lz: number) => V3(o.x + lx * c + lz * s, o.y + ly, o.z - lx * s + lz * c);
  const M = (lx: number, ly: number, lz: number, ry = 0, sx = 1) => xform(o.x + lx * c + lz * s, o.y + ly, o.z - lx * s + lz * c, o.yaw + ry, sx, 1, 1);
  const G = new Geo();
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex: number, surf: number = S.concrete) => {
    const a = W(x0, y0, z0), b = W(x1, y1, z1);
    G.hex(hex).surf(surf as never);
    G.box(Math.abs(b.x - a.x), Math.abs(b.y - a.y), Math.abs(b.z - a.z), (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  const near = (lx: number, ly: number, lz: number) => o.detail(W(lx, ly, lz));
  const pipeCols = [0x8f989b, 0x6a2a1c, 0x5d6f62, 0x9a958a];
  let b = 0, signsLeft = o.signs ?? 0;
  while (b < o.bays) {
    // a slot of darkness: a lightwell one bay wide, its back wall far in, a duct and a lamp or two down it
    if (b > 1 && o.bays - b > 3 && r.chance(0.2) && !o.skip?.(b, 0)) {
      const x0 = b * BAY_W, x1 = x0 + BAY_W, back = -Math.min(body - 0.5, 4.5);
      box(x0, 0, back - 0.1, x1, o.floors * ST, back, 0x2e2d2b);
      const px = x0 + r.range(0.6, 2.4);
      G.hex(r.pick(pipeCols)).surf(S.paintedMetal);
      G.tube([W(px, 0, back + 0.4), W(px, o.floors * ST, back + 0.4)], 0.26, 7);
      for (let f = 2; f < o.floors; f += r.int(4, 7)) {
        box(x0, f * ST - 0.12, back, x1, f * ST, -0.2, 0x4a4946);
        if (near((x0 + x1) / 2, f * ST, 0) & 2) chunk.add('tube.light', M(x0 + 1.6, f * ST - 0.2, back + 0.6), r(), { lampScale: 0.45 });
      }
      b += 1;
      continue;
    }
    const tw = Math.min(o.bays - b, r.int(2, 5));
    const top = Math.max(foot + 3, o.floors - (vary ? r.int(0, vary) : 0));
    const x0 = b * BAY_W, x1 = (b + tw) * BAY_W;
    // the stack: the foot on the line, then parts of three to nine storeys, each with its own step
    const segs: { f0: number; f1: number; d: number }[] = [];
    let f = 0;
    if (foot > 0) { segs.push({ f0: 0, f1: Math.min(foot, top), d: 0 }); f = Math.min(foot, top); }
    while (f < top) {
      const h = top - f < 5 ? top - f : r.int(3, 9);
      segs.push({ f0: f, f1: f + h, d: relief * r.pick([-1, -0.5, 0, 0, 0.5, 1]) });
      f += h;
    }
    for (let k = 0; k < segs.length; k++) {
      const g = segs[k], up = segs[k + 1], down = segs[k - 1];
      const y0 = g.f0 * ST, y1 = g.f1 * ST, d = g.d;
      const ns = g.f0 === 0 ? Math.min(signsLeft, Math.round(((o.signs ?? 0) * tw) / o.bays + 0.4)) : 0;
      signsLeft -= ns;
      const p = W(x0, y0, d);
      dressFacade(look, chunk, {
        x: p.x, y: p.y, z: p.z, yaw: o.yaw, bays: tw, floors: g.f1 - g.f0, seed: o.seed * 31 + b * 7 + g.f0,
        shops: !!o.shops && g.f0 === 0, detail: o.detail, signs: ns, skip: o.skip ? (i, fl) => o.skip!(i + b, fl + g.f0) : undefined,
      });
      // close what the step shows: two cheeks, the soffit of an overhang, the top
      const wallCol = 0x6b6862;
      // (never across a gate or a bridge mouth)
      const open = (bay: number) => !!o.skip && (o.skip(bay, g.f0) || o.skip(bay - 1, g.f0));
      if (!open(b)) box(x0 + 0.03, y0, -body, x0 + 0.1, y1, d, wallCol);
      if (!open(b + tw)) box(x1 - 0.1, y0, -body, x1 - 0.03, y1, d, wallCol);
      if (down && d > down.d + 0.3) box(x0, y0 - 0.14, down.d - 0.05, x1, y0, d, 0x4f4d49);
      const backTo = up ? up.d : -body;
      if (!up || d > up.d + 0.3) {
        box(x0, y1, backTo - 0.05, x1, y1 + 0.16, d + 0.06, 0x5a5852);
        // a terrace or a roof: a parapet, and whatever people put up there
        const deep = d - backTo, det = near((x0 + x1) / 2, y1, d);
        box(x0, y1 + 0.16, d - 0.1, x1, y1 + 0.16 + (up ? 0.95 : 0.6), d + 0.02, 0x77746d, S.plaster);
        if (deep > 1.0 && (det & 2 || !up)) {
          const mid = (backTo + d) / 2;
          for (let x = x0 + 1.6; x < x1 - 1.2; x += r.range(2.6, 4.4)) {
            const roll = r();
            if (roll < 0.3 && deep > 2.2) chunk.add('tank', M(x, y1 + 0.16, mid, r() * 6, Math.min(1, deep / 3.2)), r());
            else if (roll < 0.62 && deep > 2.0) chunk.add('roof.shed', M(x, y1 + 0.16, mid - 0.1, 0, Math.min(1, (deep - 0.3) / 2.4)), r());
            else if (roll < 0.8) chunk.add('roof.mast', M(x, y1 + 0.16, mid), r());
            else chunk.add('planter', M(x, y1 + 0.16, d - 0.5, 0, 1.3), r());
          }
        }
        if (det & 2) for (let x = x0 + 1.2; x < x1 - 0.8; x += r.range(2.2, 5.5)) if (r.chance(0.55)) chunk.add('vine', M(x, y1 + 0.5, d + 0.02), r());
      }
      // a fat pipe up this part: out of the wall, up, across, up, back in
      if (r.chance(0.42) && g.f1 - g.f0 >= 3) {
        const px = x0 + r.range(0.3, (x1 - x0) - 0.3), jog = Math.max(x0 + 0.3, Math.min(x1 - 0.3, px + r.range(-4, 4)));
        const ym = y0 + (y1 - y0) * r.range(0.3, 0.7), rad = r.range(0.16, 0.34), z = d + rad + 0.12;
        G.hex(r.pick(pipeCols)).surf(S.paintedMetal);
        G.tube([W(px, y0 + 0.5, d - 0.2), W(px, y0 + 0.5, z), W(px, ym, z), W(jog, ym, z), W(jog, y1 - 0.5, z), W(jog, y1 - 0.5, d - 0.2)], rad, 7);
      }
      // outside stairs up a part that stands back, if it is near enough to matter
      if (d <= 0 && g.f0 >= foot && r.chance(0.3) && tw >= 2) {
        const ex = x0 + BAY_W * (r.int(0, tw - 1) + 0.5);
        for (let fl = g.f0; fl < g.f1; fl++) if (near(ex, fl * ST, d) & 2) chunk.add('escape', M(ex, fl * ST + 0.02, d + 0.02), 0.2, { variant: fl % 2 });
      }
      // a gantry along a part that steps out: a walkway hung on its face
      if (d > 0 && r.chance(0.35) && g.f1 - g.f0 >= 4) {
        const fl = g.f0 + r.int(1, g.f1 - g.f0 - 2), y = fl * ST;
        box(x0 + 0.1, y - 0.1, d, x1 - 0.1, y, d + 1.1, 0x3b3f40, S.bareMetal);
        if (near((x0 + x1) / 2, y, d) & 2) {
          const n = Math.max(1, Math.round((x1 - x0 - 0.2) / 2)), len = (x1 - x0 - 0.2) / n;
          for (let i = 0; i < n; i++) chunk.add('railing', M(x0 + 0.1 + (i + 0.5) * len, y, d + 1.05, 0, len / 2), r());
        }
      }
    }
    b += tw;
  }
  chunk.addGeo(G, undefined, (o.seed * 0.173) % 1);
}
