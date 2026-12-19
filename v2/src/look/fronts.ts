// What a wall of homes has besides its bays: the kind of front it is. There are three, so that a street is not one
// house many times: a block of flats with tiled balconies and a planted roof, an old shophouse with shutters, iron
// balconies, piers between its bays and a pediment, and a plain works block with pipes, cages and tin on its roof.
// Everything here that has no need to be a module is merged into the District's static mesh: it costs triangles and
// no draw, and being static it is in the sun's far shadow and in the picture from above (day.ts), so a parapet and a
// roof garden throw shade as the walls do. Only the small things many walls share are modules (modules.ts).
import * as THREE from 'three/webgpu';
import { Geo, S, V3, NX, NY, NZ, PX, PY } from './geo';
import type { Rng } from './rng';

type RGB = readonly [number, number, number];

export interface Front {
  /** 0 flats, 1 shophouse, 2 works block */
  kind: 0 | 1 | 2;
  /** which balcony its bays have (modules.ts bay.balcony variants) */
  balcony: number;
  /** its shutters' paint, as an instance tint */
  shutter: [number, number, number];
  /** piers, cornice and parapet, in linear RGB */
  trim: RGB;
}

/** shutter paints, as tints of the shutter module's pale base: teal, bottle green, oxblood, slate blue, ochre */
const SHUTTERS: [number, number, number][] = [[0.16, 0.5, 0.46], [0.14, 0.36, 0.2], [0.5, 0.13, 0.1], [0.24, 0.36, 0.56], [0.62, 0.44, 0.16]];
const LEAF: RGB[] = [[0.036, 0.1, 0.026], [0.05, 0.12, 0.03], [0.028, 0.082, 0.034], [0.066, 0.125, 0.028]];
/** bougainvillea, marigold, white jasmine is not used (white is the anchors'): magenta, orange, yellow, rose */
const BLOOM: RGB[] = [[0.56, 0.05, 0.3], [0.7, 0.26, 0.04], [0.72, 0.5, 0.06], [0.6, 0.14, 0.2]];
const DYES: RGB[] = [[0.62, 0.6, 0.52], [0.3, 0.44, 0.58], [0.6, 0.12, 0.09], [0.12, 0.18, 0.34], [0.66, 0.5, 0.16], [0.2, 0.42, 0.3], [0.66, 0.36, 0.42]];

/** The kind of front a wall is, from its own dice. A wall of one or two storeys is never the block of flats. */
export function pickFront(wr: Rng, storeys: number, paint: RGB): Front {
  const d = wr(), kind: 0 | 1 | 2 = storeys <= 2 ? (d < 0.6 ? 1 : 2) : d < 0.4 ? 0 : d < 0.75 ? 1 : 2;
  const balcony = kind === 0 ? wr.pick([2, 2, 0]) : kind === 1 ? wr.pick([1, 3, 3]) : wr.pick([0, 1, 2]);
  // trim is the wall's paint let down toward a pale stone, or a dark one on a pale wall
  const lum = paint[0] * 0.3 + paint[1] * 0.55 + paint[2] * 0.15, pale = lum < 0.9;
  const trim: RGB = pale ? [0.3 + paint[0] * 0.06, 0.28 + paint[1] * 0.06, 0.235 + paint[2] * 0.05] : [0.2 * paint[0], 0.19 * paint[1], 0.17 * paint[2]];
  return { kind, balcony, shutter: wr.pick(SHUTTERS), trim };
}

/** A few lumps of leaf, some in flower, in a trough: `w` wide along x from `x`, on `y`, at `z`. */
function trough(g: Geo, r: Rng, x: number, y: number, z: number, w: number, light: boolean, bloom: number): void {
  g.color(0.2, 0.185, 0.16).surf(S.concrete).box(w, 0.34, 0.5, x + w / 2, y + 0.17, z, NY);
  const n = Math.max(2, Math.round(w / 0.8)), fl = BLOOM[Math.floor(r() * BLOOM.length)];
  for (let i = 0; i < n; i++) {
    const c = r() < bloom ? fl : LEAF[Math.floor(r() * LEAF.length)], rad = 0.3 + r() * 0.22;
    const bx = x + ((i + 0.5) / n) * w + (r() - 0.5) * 0.2, by = y + 0.34 + rad * 0.62, bz = z + (r() - 0.5) * 0.16, sy = 0.8 + r() * 0.3, sd = r();
    g.color(c[0] * 0.6, c[1] * 0.6, c[2] * 0.6).surf(S.foliage).blob(rad * 0.82, bx, by, bz, light ? 5 : 6, 3, sy, 0.18, sd);
    g.color(c[0], c[1], c[2]).leaves(rad, bx, by, bz, light ? 6 : 12, rad * 0.7, sy, sd, 2);
  }
}

/** A small tree in a tub, `h` tall. */
function tubTree(g: Geo, r: Rng, x: number, y: number, z: number, h: number, light: boolean): void {
  g.color(0.24, 0.12, 0.07).surf(S.concrete).cyl(0.42, 0.5, 0.55, light ? 6 : 9, x, y, z, 'y', false);
  g.color(0.14, 0.09, 0.05).surf(S.timber).tube([V3(x, y + 0.5, z), V3(x + (r() - 0.5) * 0.3, y + h * 0.6, z + (r() - 0.5) * 0.3)], 0.09, light ? 4 : 5);
  const flower = r() < 0.3, fl = BLOOM[Math.floor(r() * BLOOM.length)];
  for (let i = 0, n = light ? 3 : 4; i < n; i++) {
    const a = r() * 6.28, out = i === 0 ? 0 : h * 0.22, c = flower && i === n - 1 ? fl : LEAF[Math.floor(r() * LEAF.length)], rad = h * (i === 0 ? 0.3 : 0.2 + r() * 0.06);
    const lx = x + Math.cos(a) * out, ly = y + h * (i === 0 ? 0.78 : 0.62 + r() * 0.16), lz = z + Math.sin(a) * out, sd = r();
    g.color(c[0] * 0.55, c[1] * 0.55, c[2] * 0.55).surf(S.foliage).blob(rad * 0.84, lx, ly, lz, light ? 5 : 7, light ? 3 : 4, 0.82, 0.18, sd);
    g.color(c[0], c[1], c[2]).leaves(rad, lx, ly, lz, light ? 12 : 22, rad * 0.62, 0.82, sd, 2);
  }
}

/** A water tank on legs, 1.9 m across. */
function tank(g: Geo, r: Rng, x: number, y: number, z: number, light: boolean): void {
  const rad = 0.85 + r() * 0.2, h = 1.6 + r() * 0.6, leg = 0.8, seg = light ? 8 : 12, red = r() < 0.4;
  g.color(0.16, 0.17, 0.18).surf(S.bareMetal);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(0.1, leg, 0.1, x + sx * rad * 0.62, y + leg / 2, z + sz * rad * 0.62, PY | NY);
  if (red) g.color(0.3, 0.09, 0.05).surf(S.paintedMetal); else g.color(0.3, 0.33, 0.34).surf(S.bareMetal);
  g.cyl(rad, rad, h, seg, x, y + leg, z, 'y', false);
  g.cyl(rad + 0.03, 0.1, 0.42, seg, x, y + leg + h, z, 'y', false);
  g.cyl(rad, rad, 0.02, seg, x, y + leg, z, 'y', true);
}

/** The stair's hut onto the roof: a room, a door, a tin roof with a slope. */
function hut(g: Geo, r: Rng, x: number, y: number, z: number, paint: RGB): void {
  const w = 2.3 + r() * 0.6, d = 2.2, h = 2.2;
  g.color(paint[0] * 0.3, paint[1] * 0.28, paint[2] * 0.24).surf(S.plaster).box(w, h, d, x, y + h / 2, z, NY | PY);
  g.color(0.07, 0.16, 0.14).surf(S.paintedMetal).box(0.8, 1.85, 0.06, x - w * 0.18, y + 0.925, z + d / 2 + 0.02, NZ | NY);
  g.color(0.3, 0.32, 0.33).surf(S.corrugated).quad(V3(x - w / 2 - 0.2, y + h, z + d / 2 + 0.3), V3(x + w / 2 + 0.2, y + h, z + d / 2 + 0.3), V3(x + w / 2 + 0.2, y + h + 0.35, z - d / 2 - 0.1), V3(x - w / 2 - 0.2, y + h + 0.35, z - d / 2 - 0.1), w + 0.4, d + 0.4);
}

/** A line of washing between two poles, along x. */
function washing(g: Geo, r: Rng, x: number, y: number, z: number, w: number): void {
  g.color(0.4, 0.34, 0.2).surf(S.timber);
  for (const px of [x, x + w]) g.box(0.06, 2.0, 0.06, px, y + 1.0, z, NY);
  for (let at = x + 0.25; at < x + w - 0.5;) {
    const cw = 0.45 + r() * 0.5, ch = 0.6 + r() * 0.6, c = DYES[Math.floor(r() * DYES.length)];
    g.color(c[0], c[1], c[2]).surf(S.cloth).quad(V3(at, y + 1.9 - ch, z + 0.04 * (r() - 0.5)), V3(at + cw, y + 1.9 - ch, z + 0.04), V3(at + cw, y + 1.9, z), V3(at, y + 1.9, z), cw, ch);
    at += cw + 0.08 + r() * 0.25;
  }
}

/**
 * The front's own masonry and its roof, into `g`, in the wall's own frame (x from its left end, y from its foot,
 * +z out of it): piers, the cornice and parapet of its kind, and on a roof deep enough to stand on, what a roof in
 * this city has: tanks, the stair's hut, troughs of green and flower, small trees, washing. `light` is the phone.
 */
export function frontRelief(g: Geo, base: THREE.Matrix4, f: Front, wr: Rng, o: { span: number; storeys: number; cols: number; h: number; back: number; paint: RGB; light: boolean }): void {
  const { span, h, back, paint, light } = o, top = o.storeys * h, bw = span / o.cols, t = f.trim;
  const wall: RGB = [paint[0] * 0.3, paint[1] * 0.28, paint[2] * 0.24];
  g.push(base);
  // piers: at the ends of every front, and between the bays of a shophouse
  g.color(t[0], t[1], t[2]).surf(S.plaster);
  if (o.storeys > 1 || f.kind === 1) for (const x of [0.14, span - 0.14]) g.box(0.34, top, 0.2, x, top / 2, 0.06, NZ | NY | PY);
  if (f.kind === 1 && o.cols > 1) for (let i = 1; i < o.cols; i++) g.box(0.22, top, 0.13, i * bw, top / 2, 0.035, NZ | NY | PY);
  // a works block has its rain pipe down one end
  if (f.kind === 2 && o.storeys > 1) { g.color(0.2, 0.21, 0.2).surf(S.paintedMetal); g.cyl(0.07, 0.07, top, 5, 0.55, 0, 0.14, 'y', false); }
  if (back > 0.3) {
    const ry = top + 0.3;
    if (f.kind === 1) {
      // the cornice, a low parapet, and the pediment with the house's plaque over the middle
      g.color(t[0], t[1], t[2]).surf(S.plaster);
      g.box(span + 0.5, 0.2, 0.55, span / 2, ry + 0.1, 0.32, NZ);
      g.box(span + 0.3, 0.55, 0.18, span / 2, ry + 0.2 + 0.275, 0.4, NY);
      const pw = Math.min(span * 0.4, 5);
      if (span > 5) {
        g.box(pw, 0.7, 0.2, span / 2, ry + 0.75 + 0.35, 0.4, NY);
        g.box(pw * 0.6, 0.4, 0.2, span / 2, ry + 1.45 + 0.2, 0.4, NY);
        g.color(wall[0] * 0.8, wall[1] * 0.8, wall[2] * 0.8).surf(S.plaster).box(pw * 0.7, 0.42, 0.04, span / 2, ry + 1.08, 0.51, NZ);
      }
    } else if (f.kind === 0) {
      // a solid parapet in the wall's paint with a stone cap
      g.color(wall[0], wall[1], wall[2]).surf(S.plaster).box(span + 0.3, 0.85, 0.16, span / 2, ry + 0.425, 0.37, NY);
      g.color(t[0], t[1], t[2]).surf(S.concrete).box(span + 0.42, 0.09, 0.3, span / 2, ry + 0.895, 0.37);
    } else {
      // a pipe rail on posts
      g.color(0.16, 0.17, 0.17).surf(S.paintedMetal);
      for (let x = 0.2; x <= span - 0.1; x += Math.max(1.6, span / Math.ceil(span / 2.2))) g.box(0.06, 0.95, 0.06, x, ry + 0.475, 0.38, NY);
      g.box(span, 0.05, 0.05, span / 2, ry + 0.95, 0.38);
      g.box(span, 0.04, 0.04, span / 2, ry + 0.5, 0.38);
    }
    // the roof itself, when it is a roof and not a ledge
    if (back >= 2.6) {
      const deep = Math.min(back, 8), zf = -0.35, zb = -deep + 1.3;
      let x = 0.9 + wr() * 1.5;
      while (x < span - 2.4) {
        const d = wr(), room = span - x;
        if (d < 0.3 && f.kind !== 1) { trough(g, wr, x, ry, zf, Math.min(room - 0.6, 1.8 + wr() * 2.6), light, 0.3); x += 4.6; }
        else if (d < 0.46) { tubTree(g, wr, x + 0.6, ry, zf - 0.4 - wr() * Math.max(0, deep - 2.4) * 0.5, 2.4 + wr() * 1.8, light); x += 2.2; }
        else if (d < 0.64 && deep > 2.8) { tank(g, wr, x + 1.1, ry, Math.min(zf - 1.0, zb + wr() * 1.5), light); x += 3.0; }
        else if (d < 0.76 && deep > 3.4 && room > 3.6) { hut(g, wr, x + 1.5, ry, zb + 0.2, paint); x += 3.6; }
        else if (d < 0.9 && room > 3.4) { washing(g, wr, x, ry, zf - 0.7 - wr() * Math.max(0, deep - 2.6) * 0.6, Math.min(room - 0.8, 2.6 + wr() * 2.4)); x += 4.4; }
        x += 0.6 + wr() * 2.6;
      }
    } else if (f.kind === 0 && span > 4 && wr() < 0.5) {
      // a ledge has room for a trough behind its parapet: the green shows over it
      trough(g, wr, 0.8 + wr() * (span - 4), ry + 0.5, 0.1, 2 + wr() * 1.5, light, 0.35);
    }
  }
  g.pop();
}
