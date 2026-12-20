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
  /**
   * Asked per bay with its world position. Bit 1: the full bay, not the flat LOD. Bit 2: small dressing (AC,
   * cages, washing, pipes). Bit 4: no bay at all (the caller has a wall of its own behind, drawn more cheaply).
   */
  detail: (p: THREE.Vector3) => number;
  /** blade and box signs on the lower storeys */
  signs?: number;
  /** skip bays: return true to leave a hole (for a bridge mouth, a gate) */
  skip?: (bay: number, floor: number) => boolean;
  /** bays are this many times their 3.2 m wide, so a wall of any width is filled from end to end */
  bayScale?: number;
  /** nothing on the wall reaches further out than this (m); balconies, cages and blades drop out first */
  out?: number;
  /** the paints its houses pick from, in place of the kept city's pale ones */
  paints?: [number, number, number][];
}

export const PAINTS: [number, number, number][] = [
  [1, 0.97, 0.88], [0.72, 0.86, 0.8], [1.0, 0.84, 0.74], [0.78, 0.87, 1.0], [1.0, 0.66, 0.56], [1.05, 0.93, 0.68], [1.02, 0.8, 0.46],
  [0.9, 0.52, 0.44], [0.6, 0.82, 0.7],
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
  const bs = o.bayScale ?? 1, bw = 3.2 * bs, out = o.out ?? 9, wide = new THREE.Vector3(bs, 1, 1);

  let b = 0;
  while (b < o.bays) {
    const tw = Math.min(o.bays - b, r.int(2, 5));
    const paints = o.paints ?? PAINTS;
    const paint = r.pick(paints);
    const habit = r(); // what this tenement favours
    const pBalcony = habit < 0.25 ? 0.55 : 0.12;
    const pWide = habit > 0.7 ? 0.45 : 0.1;
    const pCage = r.range(0.25, 0.65), pAC = r.range(0.3, 0.65), pWash = r.range(0.15, 0.45);
    const pRoom = habit > 0.4 && habit < 0.75 ? 0.3 : 0.08;
    const pipeTint = r.pick(PIPE_TINTS);
    const hasBig = r.chance(0.35);
    for (let i = b; i < b + tw; i++) {
      const lx = (i + 0.5) * bw;
      for (let f = 0; f < o.floors; f++) {
        if (o.skip?.(i, f)) { r(); r(); r(); continue; }
        const ly = f * ST;
        const det = o.detail(world(lx, ly + ST / 2, 0));
        if (det & 4) { r(); r(); r(); continue; }
        const seed = r();
        const k = r();
        const flat = r.chance(0.12) ? r.pick(paints) : paint;
        const shade = r.range(0.82, 1.08);
        const tint: [number, number, number] = [flat[0] * shade, flat[1] * shade, flat[2] * shade];
        const m = bs === 1 ? at(lx, ly) : at(lx, ly).scale(wide);
        const lod = !(det & 1);
        let type: string;
        if (o.shops && f === 0) type = r.chance(0.85) ? 'bay.shop' : 'bay.blank';
        else if (k < pBalcony) type = 'bay.balcony';
        else if (k < pBalcony + pWide) type = 'bay.wide';
        else if (k < pBalcony + pWide + pRoom) type = 'bay.room';
        else if (k < pBalcony + pWide + pRoom + 0.07) type = 'bay.blank';
        else type = 'bay.window';
        // nothing may reach further out than the air the wall has
        if ((type === 'bay.room' && out < 1.5) || (type === 'bay.balcony' && out < 1.1)) type = 'bay.window';
        chunk.add(type, m, seed, { tint, lod });
        if (!(det & 2) || type === 'bay.shop') {
          // far bays still roll the dice, so nearer walls do not change when the tier does
          r(); r(); r(); r();
          continue;
        }
        const d1 = r(), d2 = r(), d3 = r(), d4 = r();
        if (type === 'bay.window' || type === 'bay.wide') {
          if (d1 < pCage && out >= 0.7) chunk.add('attach.cage', at(lx, ly + 0.85, 0.0), seed);
          else if (d1 >= pCage && d1 < pCage + 0.12 && out >= 1.2) chunk.add('attach.awning', at(lx, ly + 3.05, 0.0), seed, { tint: [0.9, 0.9, 0.9] });
          if (d2 < pAC && out >= (d1 < pCage ? 1.1 : 0.5)) chunk.add('attach.ac', at(lx + (d2 * 7 % 1 - 0.5) * 1.6 * bs, ly + 0.18, d1 < pCage && out >= 0.7 ? 0.62 : 0.0), seed);
          if (d3 < pWash && d1 >= pCage && out >= 0.9) chunk.add('attach.laundry', at(lx + (d3 * 5 % 1 - 0.5) * 1.2, ly + 1.15, 0.05), seed);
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
            if (!(o.detail(world(i * bw + 0.1, f * ST, 0)) & 2)) continue;
            const big = hasBig && i === b;
            chunk.add(big ? 'attach.pipe.big' : 'attach.pipe', at(i * bw + (big ? 0.2 : 0.08), f * ST), f * 0.137 % 1, { tint: pipeTint });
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
      const lx = bi * bw, ly = f * ST + rs.range(0.2, 1.2) + h / 2;
      if (0.35 + w > out) continue;
      look.sign(chunk, id, at(lx, ly, 0.35 + w / 2, Math.PI / 2), h, { depth: 0.18 });
      chunk.add('sign.bracket', at(lx, ly + h / 2 + 0.05, 0, -Math.PI / 2), 0);
    } else if (o.shops) {
      const id = rs.pick(FLAT_SIGNS);
      const rect = look.atlas.rect(id);
      const h = Math.min(0.75, (bw * 0.8) / rect.aspect);
      look.sign(chunk, id, at((bi + 0.5) * bw, 3.05, 0.2), h, { depth: 0.14 });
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

/** Room on a wall for something built out from it, as the greybox city gives it (world/dress.ts `Slot`). */
export interface SlotSpec { u: number; v: number; width: number; height: number; depth: number }
/** A flat upright wall, as the greybox city gives it (world/dress.ts `WallFace`); read by shape, nothing imported. */
export interface WallSpec {
  x: number; y: number; z: number; yaw: number;
  width: number; floors: number; seed: number;
  shops?: boolean;
  /** how far flat things may stick out all over it (m) */
  clear?: number;
  slots?: readonly SlotSpec[];
}
export interface WallOpts {
  detail: FacadeOpts['detail'];
  signs?: number;
  /** the dressing stands this far off the grey wall, so window reveals are not buried in it (m) */
  skin?: number;
  /** 0..1: the share of slot room left bare */
  spare?: number;
  /** shadow the lamp field with the additions */
  occlude?: boolean;
}

/**
 * One wall from the city's data: bays from end to end (stretched a little to fit any width), and
 * in each slot a stack of additions that stay inside it: rooms built out one to four metres with
 * their own windows, cheeks and soffits, roofs with tanks and sheds on them, gantries, tank racks
 * and blade signs. The same seed gives the same wall. Yaw must be a quarter turn.
 */
export function dressWall(look: Look, chunk: KitChunk, w: WallSpec, o: WallOpts): void {
  const skin = o.skin ?? 0.22, spare = o.spare ?? 0.22;
  const s = Math.sin(w.yaw), c = Math.cos(w.yaw), ox = w.x + skin * s, oz = w.z + skin * c;
  const W = (lx: number, ly: number, lz: number) => V3(ox + lx * c + lz * s, w.y + ly, oz - lx * s + lz * c);
  const M = (lx: number, ly: number, lz: number, ry = 0, sx = 1) => xform(ox + lx * c + lz * s, w.y + ly, oz - lx * s + lz * c, w.yaw + ry, sx, 1, 1);
  const G = new Geo();
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex: number, surf: number = S.concrete) => {
    const a = W(x0, y0, z0), b = W(x1, y1, z1);
    G.hex(hex).surf(surf as never);
    G.box(Math.abs(b.x - a.x), Math.abs(b.y - a.y), Math.abs(b.z - a.z), (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  const near = (lx: number, ly: number, lz: number) => o.detail(W(lx, ly, lz));
  const r = rng(w.seed * 131 + 3);
  const pipeCols = [0x8f989b, 0x6a2a1c, 0x5d6f62, 0x9a958a];
  const nb = Math.max(1, Math.round(w.width / BAY_W)), bs = w.width / (nb * BAY_W), bw = BAY_W * bs;

  // ---- plan the additions: each slot in columns 4 to 10 m wide, each column a stack of parts ----
  interface Part { u0: number; u1: number; f0: number; f1: number; nf: number; d: number; room: number; kind: 'room' | 'gantry' | 'rack' | 'sign' }
  const parts: Part[] = [];
  for (const sl of w.slots ?? []) {
    const uEnd = sl.u + sl.width, F0 = Math.round(sl.v / ST), F1 = F0 + Math.max(1, Math.round(sl.height / ST));
    let u = sl.u;
    while (uEnd - u >= 4 - 1e-3) {
      let pw = Math.min(uEnd - u, 2 * r.int(2, 5));
      if (uEnd - u - pw < 4) pw = uEnd - u;
      let f = F0, last = -1;
      while (f < F1) {
        const left = F1 - f, h = left <= 3 ? left : r.int(2, Math.min(7, left));
        let d = r.chance(spare) ? 0 : Math.max(1, Math.round(sl.depth * r.pick([0.5, 0.75, 1, 1])));
        if (d === last && sl.depth > 1) d = d > 1 ? d - 1 : d + 1; // a step between a part and the one under it, always
        last = d;
        const kind = d === 0 ? 'sign' : h === 1 ? (d >= 2 && r.chance(0.45) ? 'rack' : 'gantry') : 'room';
        if (d > 0 || (h >= 2 && r.chance(0.6))) parts.push({ u0: u, u1: u + pw, f0: f, f1: f + h, nf: kind === 'room' && h >= 3 && r.chance(0.65) ? h - 1 : h, d, room: sl.depth, kind });
        f += h;
      }
      u += pw;
    }
  }
  const rooms = parts.filter(p => p.kind === 'room');
  const p0 = W(0, 0, 0);
  dressFacade(look, chunk, {
    x: p0.x, y: p0.y, z: p0.z, yaw: w.yaw, bays: nb, floors: w.floors, seed: w.seed, shops: w.shops, detail: o.detail, signs: o.signs,
    bayScale: bs, out: Math.max(0.3, (w.clear ?? 1.5) - skin),
    // a bay wholly behind a room is never seen
    skip: rooms.length ? (bay, fl) => rooms.some(p => !(near((p.u0 + p.u1) / 2, (p.f0 + p.f1) * ST / 2, p.d - skin) & 4) && fl >= p.f0 && fl < p.f0 + p.nf && bay * bw >= p.u0 + 0.05 && (bay + 1) * bw <= p.u1 - 0.05) : undefined,
  });

  for (const p of parts) {
    const { u0, u1, f0, f1, d } = p, y0 = f0 * ST, zf = d - skin, pw = u1 - u0, h = f1 - f0;
    const det = near((u0 + u1) / 2, (f0 + f1) * ST / 2, zf);
    if (det & 4) continue;
    if (p.kind === 'room') {
      // the top storey of a tall part is left to the roof and what stands on it
      const nf = p.nf, roof = nf < h, yt = (f0 + nf) * ST;
      const n = Math.max(1, Math.round(pw / BAY_W)), a = W(u0, y0, zf);
      dressFacade(look, chunk, { x: a.x, y: a.y, z: a.z, yaw: w.yaw, bays: n, floors: nf, seed: w.seed * 7 + Math.round(u0 * 3) + f0 * 31, detail: o.detail, bayScale: pw / (n * BAY_W), out: p.room - d + 0.7 });
      const wallCol = r.pick([0x6b6862, 0x77746d, 0x5f5c57, 0x6e675c]);
      box(u0, y0, -skin, u0 + 0.07, yt, zf, wallCol);
      box(u1 - 0.07, y0, -skin, u1, yt, zf, wallCol);
      box(u0, y0, -skin, u1, y0 + 0.12, zf, 0x4f4d49);
      box(u0, yt - 0.14, -skin, u1, yt, zf + 0.05, 0x5a5852);
      if (o.occlude) {
        const q0 = W(u0, y0, -skin), q1 = W(u1, yt, zf);
        look.lamps.occlude(Math.min(q0.x, q1.x), q0.y, Math.min(q0.z, q1.z), Math.max(q0.x, q1.x), q1.y, Math.max(q0.z, q1.z));
      }
      if (roof) {
        box(u0, yt, zf - 0.1, u1, yt + 0.6, zf, 0x77746d, S.plaster);
        const mid = (zf - skin) / 2;
        if (det & 2 || d >= 3) for (let x = u0 + 1.5; x < u1 - 1.1; x += r.range(2.6, 4.2)) {
          const roll = r();
          if (roll < 0.3 && d >= 2) chunk.add('tank', M(x, yt, mid, r() * 6, Math.min(0.78, d / 3.2)), r());
          else if (roll < 0.6 && d >= 2) chunk.add('roof.shed', M(x, yt, mid - 0.1, 0, Math.min(1, (d - 0.3) / 2.4)), r());
          else if (roll < 0.8) chunk.add('roof.mast', M(x, yt, mid, 0, 0.7), r());
          else chunk.add('planter', M(x, yt, zf - 0.5, 0, 1.3), r());
        }
        if (det & 2 && r.chance(0.5)) chunk.add('vine', M(u0 + r.range(1, pw - 1), yt + 0.4, zf + 0.02), r());
      }
      // a fat pipe up the cheek of a deep part, turning the corner onto its face
      if (d >= 2 && nf >= 2 && r.chance(0.5)) {
        const rad = r.range(0.14, 0.26), left = r.chance(0.5), px = left ? u0 - rad - 0.06 : u1 + rad + 0.06, fx = left ? u0 + 0.5 : u1 - 0.5, ym = y0 + (yt - y0) * r.range(0.35, 0.75);
        if (px > rad && px < w.width - rad) {
          G.hex(r.pick(pipeCols)).surf(S.paintedMetal);
          G.tube([W(px, y0 + 0.3, 0.02 + rad), W(px, ym, 0.02 + rad), W(px, ym, zf + rad + 0.08), W(fx, ym, zf + rad + 0.08), W(fx, yt - 0.3, zf + rad + 0.08), W(fx, yt - 0.3, zf - 0.2)], rad, 7);
        }
      }
    } else if (p.kind === 'gantry' || p.kind === 'rack') {
      // a deck hung on the wall: brackets under it inside the slot, a rail, a light; or tanks stood on it
      const out = Math.min(d, p.kind === 'rack' ? 2.6 : 1.5) - skin, yd = y0 + 0.5;
      box(u0 + 0.1, yd - 0.1, -skin, u1 - 0.1, yd, out, 0x3b3f40, S.bareMetal);
      for (let x = u0 + 0.5; x < u1 - 0.2; x += 2) { G.hex(0x2f3233).surf(S.bareMetal); G.tube([W(x, y0 + 0.05, -skin + 0.05), W(x, yd - 0.1, out - 0.1)], 0.05, 5); }
      if (det & 2) {
        const n = Math.max(1, Math.round((pw - 0.2) / 2)), len = (pw - 0.2) / n;
        for (let i = 0; i < n; i++) chunk.add('railing', M(u0 + 0.1 + (i + 0.5) * len, yd, out - 0.05, 0, len / 2), r());
        if (r.chance(0.6)) chunk.add('tube.light', M((u0 + u1) / 2, yd + 2.4, 0.09), r(), { lampScale: 0.5 });
      }
      if (p.kind === 'rack') for (let x = u0 + 1.4; x < u1 - 1.0; x += r.range(2.4, 3.4)) chunk.add('tank', M(x, yd, (out - skin) / 2, r() * 6, Math.min(0.66, (out + skin) / 3.2)), r());
    } else {
      // a blade sign standing out into the room, as tall as the part allows
      const id = r.pick(BLADE_SIGNS), rect = look.atlas.rect(id);
      const hs = Math.min(h * ST - 1.0, 7.5, (p.room - 0.5) / rect.aspect), ws = hs * rect.aspect;
      if (hs < 1.6) continue;
      const lx = u0 + r.range(0.6, pw - 0.6), ly = y0 + (h * ST) / 2;
      look.sign(chunk, id, M(lx, ly, 0.3 + ws / 2, Math.PI / 2), hs, { depth: 0.2, gain: hs > 5 ? 1.25 : undefined });
      for (const by of [ly + hs / 2 - 0.15, ly - hs / 2 + 0.15]) { G.hex(0x2f3233).surf(S.bareMetal); G.tube([W(lx, by, -skin), W(lx, by, 0.3 + ws)], 0.035, 4); }
    }
  }
  chunk.addGeo(G, undefined, (w.seed * 0.0173) % 1);
}

/** Slots as the city would cut them, for a wall that has open air before it: for trying walls outside the city. */
export function slotsFor(width: number, floors: number, depth: number, seed: number, from = 2): SlotSpec[] {
  const r = rng(seed * 57 + 11), out: SlotSpec[] = [];
  let u = r.int(0, 2) * 2;
  while (width - u >= 4) {
    const sw = Math.min(Math.floor((width - u) / 2) * 2, 2 * r.int(2, 9));
    let f = from + r.int(0, 3);
    while (floors - f >= 1) {
      const sh = Math.min(floors - f, r.int(1, 12));
      out.push({ u, v: f * ST, width: sw, height: sh * ST, depth: Math.max(1, Math.min(4, Math.round(depth * r.pick([0.5, 1, 1])))) });
      f += sh + r.int(0, 4);
    }
    u += sw + r.int(0, 3) * 2;
  }
  return out;
}
