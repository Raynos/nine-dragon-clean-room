// The wells seen from afar: for every well and every level it passes through, a cheap ring of facades,
// signs, floor and sky strip, so that looking up or down a shaft shows nine cities stacked in neon mist.
// A level's ring hides when that level is the fully built, active one. Slab rims are always drawn.
import * as THREE from 'three';
import { LevelCtx, type BoxCol, type TriCol, type Anchor, type PropSpot } from './ctx';
import { CABLE, PAGODA } from './rail';
import { NEON } from './theme';
import { walkFan } from './lmkit';
import { THEMES } from './theme';
import type { SignAtlas } from './signs';
import { type WellDef, WELLS, LEVEL_COUNT, floorY, ceilY, SLAB_T, wellPierces, wellTouches, THROAT_BRIDGES, WATER_Y } from '../core/constants';
import { mul, mix3 } from './geo';
import * as K from './kit';
import { skyScreenMaterial } from '../render/sky';
import { RING } from './level';

export interface ShaftBuild {
  /** always visible: slab rims, neon trim */
  skeleton: THREE.Group;
  /** per level impostor ring (index = level) */
  lod: (THREE.Group | null)[];
  /** approximate neon light per level until the real level is built */
  light: (Float32Array | null)[];
  /** colliders and grapple points of the always-there structure (the well stairs) */
  colliders: BoxCol[];
  tris: TriCol;
  anchors: Anchor[];
  spots: PropSpot[];
}

// ---- the well stairs: one helix of stone steps clinging to the inside of each minor well,
// flat for a few metres wherever it passes a street so you can step off.
const STAIR_TURN = Math.PI * 2 * 0.86;
const STAIR_W = 3.3;
const STAIR_LAND = 8; // metres of flat landing
const STAIR_BASE: Record<string, number> = { ink: 0.6, coin: 2.4, lantern: -2.2, rain: -0.9 };

export function hasStair(w: WellDef): boolean {
  return w.id in STAIR_BASE;
}
/** angle at which the flight up from `level` starts (the landing ends here) */
export function stairAngle(w: WellDef, level: number): number {
  return STAIR_BASE[w.id] + (level - w.from) * STAIR_TURN;
}
/** rim openings on `level` where the stair landing meets the street */
export function stairGaps(w: WellDef, level: number): { a: number; w: number }[] {
  if (!hasStair(w) || !wellPierces(w, level)) return [];
  const land = STAIR_LAND / w.r;
  return [{ a: stairAngle(w, level) - land / 2, w: land / 2 - 0.02 }];
}

/** The server pagoda: a drum of four halls hung in the Throat under the Crown, with a ramp winding down its outside. */
function buildPagoda(sk: LevelCtx) {
  const g = sk.g, th = THEMES[8], R = PAGODA.r, hubY = PAGODA.hubY;
  const dark = mul(th.roof, 0.5), red = mul(th.cinnabar, 0.55), gold = th.gold, stone = mul(th.stone, 0.8);
  const oct = (r: number, n = 16) => { const p: number[][] = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };
  const near = (a: number, b: number, w: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < w;
  // ---- the hub: where the Crown's three bridges meet
  g.cyl('ground', 0, hubY - 1.2, 0, R, R, 1.2, 16, stone, { params: [1, 0, 0, 0] });
  walkFan(sk, oct(R), hubY);
  g.cyl('solid', 0, hubY - 1.3, 0, R + 0.3, R + 0.3, 0.2, 16, gold, { caps: false, params: [0.3, 0, 0, 0] });
  const hubGaps = [-Math.PI / 2, Math.PI / 6, (Math.PI * 5) / 6, PAGODA.doors[0] + 0.1];
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 1) / 16) * Math.PI * 2;
    if (hubGaps.some((q) => near((a0 + a1) / 2, q, 0.24))) continue;
    K.balustrade(sk, [[Math.cos(a0) * (R - 0.3), Math.sin(a0) * (R - 0.3)], [Math.cos(a1) * (R - 0.3), Math.sin(a1) * (R - 0.3)]], hubY, false, 'iron');
  }
  // ---- four halls
  const ys = [hubY, ...PAGODA.tiers];
  for (let t = 0; t < 4; t++) {
    const yT = PAGODA.tiers[t], top = ys[t] - (t === 0 ? 1.2 : 0.6), h = top - yT, door = PAGODA.doors[t + 1];
    g.cyl('ground', 0, yT - 0.6, 0, R, R, 0.6, 16, mul(stone, 0.9), { params: [1, 0, 0, 0] });
    walkFan(sk, oct(R), yT);
    g.cyl('solid', 0, yT - 0.75, 0, R + 0.5, R + 0.5, 0.3, 16, gold, { caps: false, params: [0.3, 0, 0, 0] });
    for (let i = 0; i < 24; i++) {
      const a0 = (i / 24) * Math.PI * 2, a1 = ((i + 1) / 24) * Math.PI * 2, am = (a0 + a1) / 2;
      const ax = Math.cos(a0) * (R - 0.3), az = Math.sin(a0) * (R - 0.3), bx = Math.cos(a1) * (R - 0.3), bz = Math.sin(a1) * (R - 0.3);
      const len = Math.hypot(bx - ax, bz - az), rot = Math.atan2(-(bz - az), bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      g.box('solid', ax, yT + h / 2, az, 0.7, h, 0.7, red, { rotY: -a0 });
      if (near(am, door, 0.14)) {
        // the door: a lintel and a lit frame
        g.box('solid', mx, yT + h / 2 + 2, mz, len, h - 4, 0.5, dark, { rotY: rot });
        sk.col(mx, yT + h / 2 + 2, mz, len, h - 4, 0.5, rot);
        g.box('neon', mx, yT + 4, mz, len, 0.12, 0.6, NEON.violet, { rotY: rot, params: [2.6, 0, 0, 0] });
        continue;
      }
      g.box('solid', mx, yT + h / 2, mz, len, h, 0.5, dark, { rotY: rot, grad: 0.3 });
      sk.col(mx, yT + h / 2, mz, len, h, 0.5, rot);
      // server light bleeding through the lattice, inside and out
      const colN = (i + t) % 3 === 0 ? NEON.cyan : NEON.violet;
      for (let k = 0; k < 3; k++) g.box('neon', mx, yT + 1.6 + k * ((h - 3) / 2), mz, len * 0.55, 0.5, 0.62, colN, { rotY: rot, params: [1.1 + ((i * 7 + k * 3) % 5) * 0.25, 0, 0, 0.5] });
    }
    // racks: the abbot's congregation
    const nR = t === 3 ? 0 : 6;
    for (let i = 0; i < nR; i++) {
      const a = (i / nR) * Math.PI * 2 + t * 0.5 + 0.3;
      if (near(a, door, 0.5)) continue;
      const px = Math.cos(a) * 8.2, pz = Math.sin(a) * 8.2;
      g.box('solid', px, yT + 1.7, pz, 1.2, 3.4, 2.6, [0.05, 0.06, 0.09], { rotY: -a });
      for (let k = 0; k < 5; k++) g.box('neon', px - Math.cos(a) * 0.62, yT + 0.5 + k * 0.62, pz - Math.sin(a) * 0.62, 0.04, 0.1, 2.0, k % 2 ? NEON.cyan : NEON.jade, { rotY: -a, params: [1.8, 0, 0, 0.8] });
      sk.col(px, yT + 1.7, pz, 1.2, 3.4, 2.6, -a);
    }
    if (t < 3) {
      g.cyl('solid', 0, yT, 0, 1.3, 1.3, h, 8, [0.06, 0.07, 0.1]);
      g.cyl('neon', 0, yT, 0, 1.36, 1.36, h, 4, NEON.violet, { caps: false, params: [1.6, 0, 0, 0.2], rot: 0.4 });
      sk.col(0, yT + h / 2, 0, 2.3, h, 2.3);
    } else {
      // the root: the vein ends in a knot of light above the last hall
      g.ball('neon', 0, top - 1.8, 0, 1.5, 1.5, 1.5, NEON.violet, { params: [2.6, 0, 0, 0.3], seg: 8, rings: 6 });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; K.cable(sk, [0, top - 1.2, 0], [Math.cos(a) * 12.6, yT + 5 + (i % 3), Math.sin(a) * 12.6], 2.2, 0.06); }
      sk.spot('arena', 0, yT, 0, 0, { id: 'pagoda_root', r: 12 });
    }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78 + t; K.lantern(sk, Math.cos(a) * 11.6, yT + h - 1, Math.sin(a) * 11.6, 0.5, NEON.violet, 0); }
  }
  // tapering root under the last hall
  g.cyl('solid', 0, PAGODA.tiers[3] - 8, 0, 1.2, R, 7.4, 16, dark);
  // ---- the outside ramp, door to door
  const A0 = PAGODA.doors[0], A1 = PAGODA.doors[4] + 0.22, LW = 0.2, SPAN = 2.1;
  const yAt = (a: number) => {
    const k = Math.min(3, Math.max(0, Math.floor((a - A0) / SPAN)));
    const u = a - PAGODA.doors[k], f0 = k === 0 ? 0.12 : LW;
    return ys[k] - 10 * Math.min(1, Math.max(0, (u - f0) / (SPAN - LW - f0)));
  };
  const rIn = R + 0.15, rOut = R + 3.0;
  const P = (a: number, r: number, dy = 0) => [Math.cos(a) * r, yAt(a) + dy, Math.sin(a) * r];
  const N = Math.ceil((A1 - A0) / 0.085);
  const id = g.nextId();
  for (let i = 0; i < N; i++) {
    const t0 = A0 + ((A1 - A0) * i) / N, t1 = A0 + ((A1 - A0) * (i + 1)) / N;
    const i0 = P(t0, rIn), i1 = P(t1, rIn), o0 = P(t0, rOut), o1 = P(t1, rOut);
    g.quad('ground', i0, i1, o1, o0, stone, id, undefined, [1, 0, 0, 0]);
    sk.walkQuad(i0, i1, o1, o0);
    g.quad('solid', P(t0, rOut, -0.5), P(t1, rOut, -0.5), P(t1, rIn, -0.5), P(t0, rIn, -0.5), dark, id);
    g.beam('solid', P(t0, rOut, -0.3), P(t1, rOut, -0.3), 0.3, 0.7, dark, id);
    const p0 = P(t0, rOut - 0.12), p1 = P(t1, rOut - 0.12);
    g.box('solid', p0[0], p0[1] + 0.6, p0[2], 0.14, 1.2, 0.14, dark, { id });
    g.beam('solid', [p0[0], p0[1] + 1.1, p0[2]], [p1[0], p1[1] + 1.1, p1[2]], 0.12, 0.12, gold, id, [0.25, 0, 0, 0]);
    g.beam('solid', [p0[0], p0[1] + 0.55, p0[2]], [p1[0], p1[1] + 0.55, p1[2]], 0.05, 0.05, dark, id);
    const len = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), lo = Math.min(p0[1], p1[1]), hi = Math.max(p0[1], p1[1]) + 1.2;
    sk.col((p0[0] + p1[0]) / 2, (lo + hi) / 2, (p0[2] + p1[2]) / 2, len + 0.1, hi - lo, 0.2, Math.atan2(-(p1[2] - p0[2]), p1[0] - p0[0]));
    if (i % 7 === 3) { K.lantern(sk, p0[0], p0[1] + 2.6, p0[2], 0.3, NEON.violet, 0); g.box('solid', p0[0], p0[1] + 1.9, p0[2], 0.08, 1.5, 0.08, dark, { id }); sk.anchor(p0[0], p0[1] + 3, p0[2]); }
    if (i % 5 === 0) g.beam('solid', P(t0, rOut, -0.5), [Math.cos(t0) * (R - 0.2), yAt(t0) - 3.4, Math.sin(t0) * (R - 0.2)], 0.2, 0.2, dark, id);
  }
  // end stop + gates
  { const e = P(A1, (rIn + rOut) / 2); sk.col(e[0], e[1] + 0.7, e[2], 0.3, 1.4, 3.2, -A1); g.box('solid', e[0], e[1] + 0.6, e[2], 0.2, 1.2, 3.0, dark, { rotY: -A1 }); }
  for (let k = 0; k < 4; k++) {
    const a = PAGODA.doors[k] + (k === 0 ? 0.1 : LW + 0.06);
    sk.spot('gate', Math.cos(a) * (rIn + rOut) / 2, yAt(a), Math.sin(a) * (rIn + rOut) / 2, -a, { id: k === 0 ? 'door_pagoda' : `pagoda_gate_${k}`, w: 3 });
  }
}

function buildStairs(sk: LevelCtx) {
  const g = sk.g;
  for (const w of WELLS) {
    if (!hasStair(w)) continue;
    const rIn = w.r - STAIR_W - 0.1, rOut = w.r - 0.1;
    const land = STAIR_LAND / w.r;
    for (let L = w.from; L < w.to; L++) {
      const th = THEMES[L];
      const ya = floorY(L), yb = floorY(L + 1);
      const a0 = stairAngle(w, L), a1 = a0 + STAIR_TURN;
      const N = Math.ceil((STAIR_TURN * w.r) / 1.5);
      const id = g.nextId();
      const stone = mul(th.stone, 0.9), dark = mul(th.stone, 0.45);
      const yAt = (a: number) => ya + (yb - ya) * Math.min(1, (a - a0) / (STAIR_TURN - land));
      const P = (a: number, r: number, dy = 0) => [w.x + Math.cos(a) * r, yAt(a) + dy, w.z + Math.sin(a) * r];
      for (let i = 0; i < N; i++) {
        const t0 = a0 + (STAIR_TURN * i) / N, t1 = a0 + (STAIR_TURN * (i + 1)) / N;
        const flat = yAt(t0) >= yb - 0.001;
        const i0 = P(t0, rIn), i1 = P(t1, rIn), o0 = P(t0, rOut), o1 = P(t1, rOut);
        g.quad('ground', i0, i1, o1, o0, stone, id, undefined, [1, 0, 0, 0]);
        sk.walkQuad(i0, i1, o1, o0);
        // underside + stringers
        g.quad('solid', P(t0, rOut, -0.5), P(t1, rOut, -0.5), P(t1, rIn, -0.5), P(t0, rIn, -0.5), dark, id);
        g.beam('solid', P(t0, rIn, -0.3), P(t1, rIn, -0.3), 0.3, 0.7, dark, id);
        g.beam('solid', P(t0, rOut, -0.3), P(t1, rOut, -0.3), 0.3, 0.7, dark, id);
        // risers: a dark ruled line across every tread
        if (!flat) g.beam('solid', P(t0, rIn + 0.1, 0.02), P(t0, rOut - 0.1, 0.02), 0.12, 0.06, dark, id);
        // inner rail (cinnabar), always; outer rail except along the landing where you step off
        const rail = (r: number, col: readonly [number, number, number], open: boolean) => {
          if (open) return;
          const p0 = P(t0, r), p1 = P(t1, r);
          g.box('solid', p0[0], p0[1] + 0.6, p0[2], 0.16, 1.2, 0.16, col, { id });
          g.beam('solid', [p0[0], p0[1] + 1.1, p0[2]], [p1[0], p1[1] + 1.1, p1[2]], 0.12, 0.12, mul(col, 1.15), id);
          g.beam('solid', [p0[0], p0[1] + 0.55, p0[2]], [p1[0], p1[1] + 0.55, p1[2]], 0.05, 0.05, col, id);
          const len = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
          const lo = Math.min(p0[1], p1[1]), hi = Math.max(p0[1], p1[1]) + 1.15;
          sk.col((p0[0] + p1[0]) / 2, (lo + hi) / 2, (p0[2] + p1[2]) / 2, len + 0.1, hi - lo, 0.2, Math.atan2(-(p1[2] - p0[2]), p1[0] - p0[0]));
        };
        rail(rIn + 0.12, th.cinnabar, false);
        // the outer side is open along the landing, and for the first steps of the next flight (the street rail is there)
        rail(rOut - 0.12, mul(th.dark, 1.6), flat || yAt(t0) - ya < 0.05);
        // hangers up to the slab, lanterns and grapple points
        if (i % 6 === 3) {
          const p = P((t0 + t1) / 2, rIn + 0.12);
          g.beam('solid', [p[0], p[1] + 1.2, p[2]], [p[0], Math.min(p[1] + 16, yb - SLAB_T), p[2]], 0.05, 0.05, dark, id);
          K.lantern(sk, p[0], p[1] + 2.9, p[2], 0.3, undefined, 0);
          g.box('solid', p[0], p[1] + 2.0, p[2], 0.1, 1.9, 0.1, dark, { id });
          sk.anchor(p[0], p[1] + 3.4, p[2]);
        }
        if (i % 6 === 0) {
          // bracket back to the shaft wall
          const p = P(t0, rIn, -0.5), q = P(t0, rOut + 0.4, -3.2);
          g.beam('solid', p, q, 0.22, 0.22, dark, id);
        }
      }
      void a1;
    }
  }
}

export function buildShafts(atlas: SignAtlas): ShaftBuild {
  const lod: (THREE.Group | null)[] = [null];
  const light: (Float32Array | null)[] = [null];
  const sk = new LevelCtx(5, THEMES[5], atlas, 'skeleton');
  sk.g.chunk = 0;

  for (let L = 1; L <= LEVEL_COUNT; L++) {
    const th = THEMES[L];
    const c = new LevelCtx(L, th, atlas, `shaft-${L}`);
    c.g.chunk = 0;
    const r = c.rng;
    const y0 = floorY(L);
    const y1 = L < 9 ? ceilY(L) : y0 + 60;
    const skyTris: number[] = [];

    for (const w of WELLS) {
      if (!wellTouches(w, L)) continue;
      const ring = w.id === 'throat' ? RING : 7;
      const R = w.r + ring + 1.5;
      const pierced = wellPierces(w, L);

      // ---- slab rim (skeleton): the cut edge of this level's floor
      if (pierced) {
        const n = Math.max(28, Math.round(w.r * 1.5));
        const rimC = mul(th.stone, 0.5);
        const idr = sk.g.nextId();
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
          const p0 = [w.x + Math.cos(a0) * w.r, w.z + Math.sin(a0) * w.r], p1 = [w.x + Math.cos(a1) * w.r, w.z + Math.sin(a1) * w.r];
          // inner wall faces the well axis
          sk.g.quad('solid', [p0[0], y0 - SLAB_T, p0[1]], [p1[0], y0 - SLAB_T, p1[1]], [p1[0], y0, p1[1]], [p0[0], y0, p0[1]], mul(rimC, 0.7), idr, undefined, undefined, rimC);
          // neon trim: one tube under the lip
          if (i % 2 === 0) {
            const rr = w.r - 0.12;
            sk.g.beam('neon', [w.x + Math.cos(a0) * rr, y0 - 0.6, w.z + Math.sin(a0) * rr], [w.x + Math.cos(a1) * rr, y0 - 0.6, w.z + Math.sin(a1) * rr], 0.1, 0.1, th.neon[0][0], undefined, [2.2, 0, 0, 0]);
          }
          // girder ribs
          if (i % 4 === 0) sk.g.box('solid', w.x + Math.cos(a0) * (w.r - 0.15), y0 - SLAB_T / 2, w.z + Math.sin(a0) * (w.r - 0.15), 0.5, SLAB_T, 0.5, mul(rimC, 0.6), { rotY: -a0, id: idr });
        }
      }

      // ---- impostor facade ring
      const np = Math.round((Math.PI * 2 * R) / 12);
      for (let i = 0; i < np; i++) {
        const a = ((i + r.range(-0.15, 0.15)) / np) * Math.PI * 2;
        const wide = ((Math.PI * 2 * R) / np) * r.range(0.82, 1.02);
        const h = r.chance(0.22) ? y1 - y0 : Math.min(y1 - y0, r.range(th.hRange[0], th.hRange[1]));
        const rr = R + r.range(0, 3) + 3.5;
        const px = w.x + Math.cos(a) * rr, pz = w.z + Math.sin(a) * rr;
        const col = c.wallColor();
        const seed = r.range(1, 900);
        c.g.box('facade', px, y0 + h / 2, pz, 7, h, wide, col, { rotY: -a, v0: y0, u0: seed, params: [seed, th.litFrac * r.range(0.7, 1.5), 0, 0], grad: 0.4, skip: 32 });
        // signs facing the well
        const nx = -Math.cos(a), nz = -Math.sin(a);
        const fx = px + nx * 3.5, fz = pz + nz * 3.5;
        const ns = Math.round(r.range(0.6, 2.4) * th.signDensity);
        for (let k = 0; k < ns; k++) {
          const o = r.range(-wide / 2 + 0.6, wide / 2 - 0.6);
          const sh = r.range(4, 9);
          const sy = y0 + r.range(4, Math.max(5, Math.min(h - sh, 30)));
          if (sy + sh > y0 + h) continue;
          const sx = fx - nz * o, sz = fz + nx * o;
          // flat lit panel facing the well (cheaper than a blade and reads better across 80 m)
          const t = r.pick(atlas.vertical);
          const sw = sh * t.aspect;
          const colN = c.neonColor();
          const rx = nz, rz = -nx;
          c.g.quad('sign', [sx - rx * sw / 2 + nx * 0.2, sy, sz - rz * sw / 2 + nz * 0.2], [sx + rx * sw / 2 + nx * 0.2, sy, sz + rz * sw / 2 + nz * 0.2], [sx + rx * sw / 2 + nx * 0.2, sy + sh, sz + rz * sw / 2 + nz * 0.2], [sx - rx * sw / 2 + nx * 0.2, sy + sh, sz - rz * sw / 2 + nz * 0.2], colN, c.g.nextId(), [t.u0, t.v0, t.u1, t.v0, t.u1, t.v1, t.u0, t.v1], [r.range(2.4, 3.6), 0, 0, 0]);
          c.glow(sx + nx * 4, sz + nz * 4, colN, 0.6 * sh, 14);
        }
        if (r.chance(0.3 * th.signDensity)) K.boardSign(c, fx, y0 + r.range(8, Math.max(9, h - 4)), fz, nx, nz, Math.min(wide - 1, r.range(4, 8)));
        // shopfront glow at street level
        const warm = mix3(th.lantern, [1, 0.8, 0.5], 0.5);
        c.g.box('solid', fx + nx * 0.1, y0 + 1.7, fz + nz * 0.1, 0.2, 2.6, wide * 0.7, mul(warm, 0.5), { rotY: -a, params: [1.3, 0, 0, 0] });
        c.glow(fx + nx * 4, fz + nz * 4, warm, 1.0, 10);
      }

      // ---- floor ring + sky strip
      const n = Math.max(28, Math.round(w.r * 1.5));
      const gid = c.g.nextId();
      const rin = pierced ? w.r : 0.05;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const Ro = R + 6;
        if (L > 1 || !pierced) {
          c.g.quad('ground', [w.x + c0 * rin, y0, w.z + s0 * rin], [w.x + c1 * rin, y0, w.z + s1 * rin], [w.x + c1 * Ro, y0, w.z + s1 * Ro], [w.x + c0 * Ro, y0, w.z + s0 * Ro], th.ground, gid, undefined, [th.paving, 0, 0, 0]);
        }
        if (pierced) {
          // simple rail
          const rr = w.r + 0.25;
          c.g.beam('solid', [w.x + c0 * rr, y0 + 1.05, w.z + s0 * rr], [w.x + c1 * rr, y0 + 1.05, w.z + s1 * rr], 0.16, 0.16, th.stone, gid);
          c.g.beam('solid', [w.x + c0 * rr, y0 + 0.5, w.z + s0 * rr], [w.x + c1 * rr, y0 + 0.5, w.z + s1 * rr], 0.1, 0.8, mul(th.stone, 0.8), gid);
          if (i % 3 === 0) K.lantern(c, w.x + c0 * (rr + 0.4), y0 + 3.2, w.z + s0 * (rr + 0.4), 0.3, undefined, 0);
        }
        // sky strip: the bit of this level's ceiling you can see from inside the shaft
        if (L < 9) {
          const hasHoleAbove = wellPierces(w, L + 1);
          const si = hasHoleAbove ? w.r : 0;
          const so = R + 14;
          skyTris.push(
            w.x + c0 * si, y1, w.z + s0 * si, w.x + c1 * si, y1, w.z + s1 * si, w.x + c1 * so, y1, w.z + s1 * so,
            w.x + c0 * si, y1, w.z + s0 * si, w.x + c1 * so, y1, w.z + s1 * so, w.x + c0 * so, y1, w.z + s0 * so,
          );
        }
      }
      c.glow(w.x, w.z, th.neon[0][0], 2.0, w.r + 20);

      // ---- bridges over the Throat
      if (w.id === 'throat') {
        for (const [ax, az, bx, bz, bw] of THROAT_BRIDGES[L] ?? []) {
          const len = Math.hypot(bx - ax, bz - az);
          const rot = Math.atan2(-(bz - az), bx - ax);
          const id = c.g.nextId();
          c.g.box('solid', (ax + bx) / 2, y0 - 0.4, (az + bz) / 2, len, 0.8, bw, mul(th.stone, 0.7), { rotY: rot, id });
          const sx = -(bz - az) / len, sz = (bx - ax) / len;
          for (const s of [-1, 1]) {
            const o = (bw / 2 - 0.15) * s;
            c.g.beam('solid', [ax + sx * o, y0 + 1.05, az + sz * o], [bx + sx * o, y0 + 1.05, bz + sz * o], 0.14, 0.14, L === 5 ? th.cinnabar : th.stone, id);
            c.g.beam('solid', [ax + sx * o, y0 + 0.5, az + sz * o], [bx + sx * o, y0 + 0.5, bz + sz * o], 0.08, 0.8, L === 5 ? mul(th.cinnabar, 0.8) : mul(th.stone, 0.8), id);
            const nl = Math.max(2, Math.round(len / 9));
            for (let i = 0; i < nl; i++) {
              const t = (i + 0.5) / nl;
              K.lantern(c, ax + (bx - ax) * t + sx * o, y0 + 2.6, az + (bz - az) * t + sz * o, 0.3, undefined, 0);
            }
          }
          c.glow((ax + bx) / 2, (az + bz) / 2, th.lantern, 1.4, len * 0.5 + 6);
        }
        if (L === 5) {
          // Heart Pavilion silhouette
          const id = c.g.nextId();
          c.g.cyl('solid', 0, y0 - 1.4, 0, 10.5, 10.5, 1.4, 8, th.stone, { id, rot: Math.PI / 8 });
          c.g.roof(0, y0 + 6.3, 0, 19.5, 19.5, 2.6, th.roof, { lift: 1.5, ridge: 0, id });
          c.g.cyl('solid', 0, y0 + 7.9, 0, 3.66, 3.66, 1.4, 8, [0.72, 0.6, 0.38], { id, rot: Math.PI / 8, caps: false, params: [1.2, 0, 0, 0] });
          c.g.roof(0, y0 + 10.2, 0, 11.5, 11.5, 3.6, th.roof, { lift: 1.1, ridge: 0, id });
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
            c.g.cyl('solid', Math.cos(a) * 6.4, y0, Math.sin(a) * 6.4, 0.34, 0.3, 6.2, 6, th.cinnabar, { id });
            K.lantern(c, Math.cos(a) * 7.6, y0 + 5.6, Math.sin(a) * 7.6, 0.36, undefined, 0);
          }
          c.glow(0, 0, th.lantern, 3, 24);
        }
      }
    }

    const group = c.g.build();
    group.name = `shaft-lod-${L}`;
    if (skyTris.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(skyTris), 3));
      const m = new THREE.Mesh(geo, skyScreenMaterial(th));
      m.frustumCulled = false;
      group.add(m);
    }
    lod.push(group);
    light.push(c.light);
  }

  buildStairs(sk);
  buildPagoda(sk);
  // the cable car line, top station to bottom
  for (const o of [-0.5, 0.5]) sk.g.beam('solid', [CABLE.a.x + o, CABLE.a.y + 2.2, CABLE.a.z], [CABLE.b.x + o, CABLE.b.y + 2.2, CABLE.b.z], 0.07, 0.07, [0.05, 0.06, 0.08]);
  const skeleton = sk.g.build();
  skeleton.name = 'skeleton';
  void WATER_Y;
  return { skeleton, lod, light, colliders: sk.colliders, tris: sk.tris, anchors: sk.anchors, spots: sk.spots };
}
