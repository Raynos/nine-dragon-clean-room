// The wells seen from afar: for every well and every level it passes through, a cheap ring of facades,
// signs, floor and sky strip, so that looking up or down a shaft shows nine cities stacked in neon mist.
// A level's ring hides when that level is the fully built, active one. Slab rims are always drawn.
import * as THREE from 'three';
import { LevelCtx } from './ctx';
import { THEMES } from './theme';
import type { SignAtlas } from './signs';
import { WELLS, LEVEL_COUNT, floorY, ceilY, SLAB_T, wellPierces, wellTouches, THROAT_BRIDGES, WATER_Y } from '../core/constants';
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
      const rin = pierced ? w.r : 0;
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

  const skeleton = sk.g.build();
  skeleton.name = 'skeleton';
  void WATER_Y;
  return { skeleton, lod, light };
}
