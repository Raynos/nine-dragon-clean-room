// Procedural skinned humanoid. One generator builds the Courier, every townsperson, triad, jiangshi and boss
// from a RigSpec: proportions, outfit pieces and colours. Local space: +Y up, +Z forward, +X is the figure's left.
import * as THREE from 'three';
import { inkMaterial } from '../render/materials';

export type RGB = readonly [number, number, number];
const hex = (h: number): RGB => {
  const c = new THREE.Color(h);
  return [c.r, c.g, c.b];
};

export const B = {
  root: 0, hips: 1, spine: 2, chest: 3, neck: 4, head: 5,
  armL: 6, foreL: 7, handL: 8, armR: 9, foreR: 10, handR: 11,
  thighL: 12, shinL: 13, footL: 14, thighR: 15, shinR: 16, footR: 17,
  tail1: 18, tail2: 19, tail3: 20,
  flapF: 21, flapB: 22, flapL: 23, flapR: 24,
  COUNT: 25,
} as const;
export type BoneId = number;

export interface RigSpec {
  /** overall scale (1 = 1.75 m) */
  scale?: number;
  /** torso / limb thickness */
  bulk?: number;
  /** shoulder width multiplier */
  shoulders?: number;
  headScale?: number;
  skin?: RGB;
  hair?: RGB;
  top?: RGB;
  bottom?: RGB;
  trim?: RGB;
  accent?: RGB;
  boots?: RGB;
  robe?: 'tunic' | 'long' | 'jacket' | 'vest' | 'armor' | 'none';
  hat?: 'none' | 'douli' | 'qing' | 'hood' | 'cap' | 'bun' | 'helmet' | 'topknot' | 'crown';
  hatColor?: RGB;
  /** trailing scarf / ponytail / talisman ribbon driven by the tail bones */
  tail?: 'scarf' | 'ponytail' | 'braid' | 'none';
  tailColor?: RGB;
  sleeves?: 'wide' | 'tight' | 'bare';
  /** glowing visor across the eyes (triads) */
  visor?: RGB;
  /** glowing eyes (jiangshi, androids) */
  eyes?: RGB;
  /** paper talisman on the forehead (jiangshi) */
  talisman?: boolean;
  /** chrome arm on this side */
  cyberArm?: 'L' | 'R' | 'both';
  /** brass grapple bracer on the left forearm (the Courier) */
  bracer?: boolean;
  /** pauldrons / chest plate colour for armoured types */
  armor?: RGB;
  /** tank or pack on the back */
  pack?: RGB;
  /** glow strength of trims */
  glow?: number;
  /** hunch the rest pose (drowned, elders) */
  beard?: RGB;
  belly?: number;
}

class SkinBuilder {
  pos: number[] = [];
  nrm: number[] = [];
  col: number[] = [];
  prm: number[] = [];
  si: number[] = [];
  sw: number[] = [];
  idx: number[] = [];
  private idc = 3;
  id(): number {
    this.idc++;
    return ((this.idc * 0.6180339887) % 1) * 0.98 + 0.01;
  }
  get n() {
    return this.pos.length / 3;
  }
  v(p: readonly number[], n: readonly number[], c: RGB, id: number, w: readonly (readonly [number, number])[], glow = 0): number {
    this.pos.push(p[0], p[1], p[2]);
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    this.nrm.push(n[0] / l, n[1] / l, n[2] / l);
    this.col.push(c[0], c[1], c[2], id);
    this.prm.push(glow, 0, 0, 0);
    let tot = 0;
    for (const x of w) tot += x[1];
    for (let i = 0; i < 4; i++) {
      this.si.push(w[i] ? w[i][0] : 0);
      this.sw.push(w[i] ? w[i][1] / tot : 0);
    }
    return this.n - 1;
  }
  /**
   * Tube through rings. Each ring: centre, ellipse radii (x, z), colour, weights. `axis` 'y' rings lie in XZ;
   * 'z' rings lie in XY (feet), 'x' rings lie in YZ.
   */
  tube(rings: { c: readonly number[]; rx: number; rz: number; col: RGB; w: readonly (readonly [number, number])[]; glow?: number }[], sides: number, id: number, o: { capStart?: boolean; capEnd?: boolean; axis?: 'y' | 'z'; angle0?: number } = {}) {
    const base = this.n;
    const ax = o.axis ?? 'y';
    for (let j = 0; j < rings.length; j++) {
      const r = rings[j];
      // slope for normals
      const prev = rings[Math.max(0, j - 1)], next = rings[Math.min(rings.length - 1, j + 1)];
      const dAxis = ax === 'y' ? next.c[1] - prev.c[1] : next.c[2] - prev.c[2];
      const dr = (next.rx + next.rz - prev.rx - prev.rz) / 2;
      const slope = Math.abs(dAxis) > 1e-5 ? -dr / dAxis : 0;
      for (let i = 0; i <= sides; i++) {
        const a = (o.angle0 ?? 0) + (i / sides) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        if (ax === 'y') this.v([r.c[0] + ca * r.rx, r.c[1], r.c[2] + sa * r.rz], [ca * r.rz, slope * Math.max(r.rx, r.rz), sa * r.rx], r.col, id, r.w, r.glow ?? 0);
        else this.v([r.c[0] + ca * r.rx, r.c[1] + sa * r.rz, r.c[2]], [ca * r.rz, sa * r.rx, slope * Math.max(r.rx, r.rz)], r.col, id, r.w, r.glow ?? 0);
      }
    }
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < sides; i++) {
      const a = base + j * (sides + 1) + i, b = a + 1, c = a + sides + 1, d = c + 1;
      // outward winding depends on ring direction; material is double sided, so only normals matter
      this.idx.push(a, c, b, b, c, d);
    }
    const cap = (j: number, dir: number) => {
      const r = rings[j];
      const nrm = ax === 'y' ? [0, dir, 0] : [0, 0, dir];
      const ci = this.v(r.c, nrm, r.col, id, r.w, r.glow ?? 0);
      for (let i = 0; i < sides; i++) this.idx.push(ci, base + j * (sides + 1) + i, base + j * (sides + 1) + i + 1);
    };
    if (o.capStart) cap(0, rings[0].c[ax === 'y' ? 1 : 2] < rings[rings.length - 1].c[ax === 'y' ? 1 : 2] ? -1 : 1);
    if (o.capEnd) cap(rings.length - 1, rings[0].c[ax === 'y' ? 1 : 2] < rings[rings.length - 1].c[ax === 'y' ? 1 : 2] ? 1 : -1);
  }
  ball(c: readonly number[], rx: number, ry: number, rz: number, col: RGB, id: number, w: readonly (readonly [number, number])[], glow = 0, seg = 8, rings = 6, colTop?: RGB) {
    const base = this.n;
    for (let j = 0; j <= rings; j++) {
      const ph = (j / rings) * Math.PI;
      const sy = Math.cos(ph), sr = Math.sin(ph);
      for (let i = 0; i <= seg; i++) {
        const th = (i / seg) * Math.PI * 2;
        const nx = Math.cos(th) * sr, nz = Math.sin(th) * sr;
        const k = sy * 0.5 + 0.5;
        const cc: RGB = colTop ? [col[0] + (colTop[0] - col[0]) * k, col[1] + (colTop[1] - col[1]) * k, col[2] + (colTop[2] - col[2]) * k] : col;
        this.v([c[0] + nx * rx, c[1] + sy * ry, c[2] + nz * rz], [nx / rx, sy / ry, nz / rz], cc, id, w, glow);
      }
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const a = base + j * (seg + 1) + i, b = a + 1, c2 = a + seg + 1, d = c2 + 1;
      this.idx.push(a, b, c2, b, d, c2);
    }
  }
  box(c: readonly number[], sx: number, sy: number, sz: number, col: RGB, id: number, w: readonly (readonly [number, number])[], glow = 0) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const f = (n: number[], pts: number[][]) => {
      const b = this.n;
      for (const p of pts) this.v([c[0] + p[0], c[1] + p[1], c[2] + p[2]], n, col, id, w, glow);
      this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    f([0, 0, 1], [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]]);
    f([0, 0, -1], [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]]);
    f([1, 0, 0], [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]]);
    f([-1, 0, 0], [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]]);
    f([0, 1, 0], [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]]);
    f([0, -1, 0], [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]]);
  }
  /** flat ribbon through points, width w along `side` */
  ribbon(pts: { p: readonly number[]; w: readonly (readonly [number, number])[]; width: number }[], side: readonly number[], col: RGB, id: number, glow = 0, colEnd?: RGB) {
    const base = this.n;
    for (let i = 0; i < pts.length; i++) {
      const q = pts[i];
      const t = i / (pts.length - 1);
      const cc: RGB = colEnd ? [col[0] + (colEnd[0] - col[0]) * t, col[1] + (colEnd[1] - col[1]) * t, col[2] + (colEnd[2] - col[2]) * t] : col;
      const hw = q.width / 2;
      this.v([q.p[0] - side[0] * hw, q.p[1] - side[1] * hw, q.p[2] - side[2] * hw], [0, 0.3, -1], cc, id, q.w, glow);
      this.v([q.p[0] + side[0] * hw, q.p[1] + side[1] * hw, q.p[2] + side[2] * hw], [0, 0.3, -1], cc, id, q.w, glow);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = base + i * 2;
      this.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    const n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nrm), 3));
    const col = new Uint8Array(n * 4);
    for (let i = 0; i < n * 4; i++) col[i] = Math.max(0, Math.min(255, Math.round(this.col[i] * 255)));
    g.setAttribute('aColorId', new THREE.BufferAttribute(col, 4, true));
    g.setAttribute('aParams', new THREE.BufferAttribute(new Float32Array(this.prm), 4));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(this.si), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(this.sw), 4));
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.idx), 1) : new THREE.BufferAttribute(new Uint16Array(this.idx), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.4);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(-1.5, -0.5, -1.5), new THREE.Vector3(1.5, 2.6, 1.5));
    return g;
  }
}

export class Rig {
  group = new THREE.Group();
  mesh: THREE.SkinnedMesh;
  bones: THREE.Bone[] = [];
  material: THREE.ShaderMaterial;
  /** attach points */
  handR = new THREE.Group();
  handL = new THREE.Group();
  back = new THREE.Group();
  hip = new THREE.Group();
  headTop = new THREE.Group();
  scale: number;
  /** rest positions of bones in model space (y of hips etc.) */
  hipsY: number;

  constructor(public spec: RigSpec = {}) {
    const s = spec;
    const bulk = s.bulk ?? 1;
    const sh = s.shoulders ?? 1;
    const hs = s.headScale ?? 1;
    const skin = s.skin ?? hex(0xd9b08c);
    const hair = s.hair ?? hex(0x14161c);
    const top = s.top ?? hex(0x24304a);
    const bottom = s.bottom ?? hex(0x3a4558);
    const trim = s.trim ?? hex(0xb5382a);
    const accent = s.accent ?? hex(0xd0a850);
    const boots = s.boots ?? hex(0x161a24);
    const glow = s.glow ?? 0;
    const dk = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

    // ---- skeleton (rest pose: arms hang, slightly away from the body)
    const def: [number, number, number, number, number][] = [
      // id, parent, x, y, z (model space)
      [B.root, -1, 0, 0, 0],
      [B.hips, B.root, 0, 0.98, 0],
      [B.spine, B.hips, 0, 1.1, 0],
      [B.chest, B.spine, 0, 1.26, 0],
      [B.neck, B.chest, 0, 1.47, 0],
      [B.head, B.neck, 0, 1.55, 0],
      [B.armL, B.chest, 0.2 * sh, 1.41, 0],
      [B.foreL, B.armL, 0.22 * sh, 1.14, 0],
      [B.handL, B.foreL, 0.235 * sh, 0.88, 0.02],
      [B.armR, B.chest, -0.2 * sh, 1.41, 0],
      [B.foreR, B.armR, -0.22 * sh, 1.14, 0],
      [B.handR, B.foreR, -0.235 * sh, 0.88, 0.02],
      [B.thighL, B.hips, 0.095, 0.93, 0],
      [B.shinL, B.thighL, 0.1, 0.5, 0.01],
      [B.footL, B.shinL, 0.1, 0.08, 0],
      [B.thighR, B.hips, -0.095, 0.93, 0],
      [B.shinR, B.thighR, -0.1, 0.5, 0.01],
      [B.footR, B.shinR, -0.1, 0.08, 0],
      [B.tail1, B.neck, 0, 1.46, -0.1],
      [B.tail2, B.tail1, 0, 1.36, -0.3],
      [B.tail3, B.tail2, 0, 1.24, -0.52],
      [B.flapF, B.hips, 0, 1.04, 0.1],
      [B.flapB, B.hips, 0, 1.04, -0.1],
      [B.flapL, B.hips, 0.13, 1.04, 0],
      [B.flapR, B.hips, -0.13, 1.04, 0],
    ];
    const world: THREE.Vector3[] = [];
    for (const [id, parent, x, y, z] of def) {
      const bone = new THREE.Bone();
      bone.name = Object.keys(B)[id];
      const wp = new THREE.Vector3(x, y, z);
      world[id] = wp;
      if (parent >= 0) {
        bone.position.copy(wp).sub(world[parent]);
        this.bones[parent].add(bone);
      } else bone.position.copy(wp);
      this.bones[id] = bone;
    }
    this.hipsY = 0.98;

    // ---- mesh
    const sb = new SkinBuilder();
    const W = (...w: [number, number][]) => w;
    const one = (b: number) => [[b, 1]] as [number, number][];

    // legs
    const leg = (side: number, thigh: number, shin: number, foot: number) => {
      const x = 0.1 * side;
      const idL = sb.id();
      const legC = s.robe === 'long' ? dk(bottom, 0.8) : bottom;
      sb.tube([
        { c: [x * 0.95, 0.96, 0], rx: 0.092 * bulk, rz: 0.1 * bulk, col: legC, w: W([thigh, 0.6], [B.hips, 0.4]) },
        { c: [x, 0.74, 0.005], rx: 0.082 * bulk, rz: 0.088 * bulk, col: legC, w: one(thigh) },
        { c: [x, 0.5, 0.012], rx: 0.062 * bulk, rz: 0.066 * bulk, col: legC, w: W([thigh, 0.5], [shin, 0.5]) },
        { c: [x, 0.36, -0.006], rx: 0.064 * bulk, rz: 0.07 * bulk, col: legC, w: one(shin) },
        { c: [x, 0.3, 0], rx: 0.055 * bulk, rz: 0.058 * bulk, col: legC, w: one(shin) },
      ], 7, idL);
      // boot
      const idB = sb.id();
      sb.tube([
        { c: [x, 0.33, 0], rx: 0.062 * bulk, rz: 0.066 * bulk, col: boots, w: one(shin) },
        { c: [x, 0.3, 0], rx: 0.064 * bulk, rz: 0.068 * bulk, col: boots, w: one(shin) },
        { c: [x, 0.1, 0], rx: 0.052 * bulk, rz: 0.058 * bulk, col: dk(boots, 0.9), w: W([shin, 0.5], [foot, 0.5]) },
        { c: [x, 0.0, 0.005], rx: 0.056 * bulk, rz: 0.07 * bulk, col: dk(boots, 0.8), w: one(foot) },
      ], 7, idB, { capEnd: true });
      sb.tube([
        { c: [x, 0.05, 0.02], rx: 0.055 * bulk, rz: 0.05, col: boots, w: one(foot) },
        { c: [x, 0.04, 0.15], rx: 0.052 * bulk, rz: 0.04, col: boots, w: one(foot) },
        { c: [x, 0.03, 0.22], rx: 0.036 * bulk, rz: 0.028, col: dk(boots, 0.9), w: one(foot) },
      ], 6, idB, { axis: 'z', capEnd: true });
    };
    leg(1, B.thighL, B.shinL, B.footL);
    leg(-1, B.thighR, B.shinR, B.footR);

    // torso
    const idT = sb.id();
    const belly = s.belly ?? 0;
    const torsoC = s.robe === 'none' ? skin : top;
    sb.tube([
      { c: [0, 0.9, 0], rx: 0.15 * bulk, rz: 0.115 * bulk, col: dk(torsoC, 0.85), w: one(B.hips) },
      { c: [0, 1.0, 0], rx: 0.155 * bulk, rz: 0.118 * bulk, col: dk(torsoC, 0.9), w: one(B.hips) },
      { c: [0, 1.1, 0.01 + belly * 0.05], rx: (0.128 + belly * 0.05) * bulk, rz: (0.1 + belly * 0.08) * bulk, col: torsoC, w: W([B.hips, 0.5], [B.spine, 0.5]) },
      { c: [0, 1.24, 0.012], rx: 0.155 * bulk * (0.9 + 0.1 * sh), rz: 0.112 * bulk, col: torsoC, w: W([B.spine, 0.5], [B.chest, 0.5]) },
      { c: [0, 1.36, 0.008], rx: 0.175 * bulk * sh, rz: 0.115 * bulk, col: torsoC, w: one(B.chest) },
      { c: [0, 1.435, 0], rx: 0.16 * bulk * sh, rz: 0.095 * bulk, col: torsoC, w: one(B.chest) },
      { c: [0, 1.475, -0.005], rx: 0.06 * bulk, rz: 0.06 * bulk, col: s.robe === 'none' ? skin : dk(torsoC, 1.1), w: W([B.chest, 0.6], [B.neck, 0.4]) },
    ], 10, idT, { capStart: true });
    // crossed collar: a wuxia robe's V of trim
    if (s.robe !== 'none' && s.robe !== 'armor') {
      const idC = sb.id();
      sb.ribbon([
        { p: [-0.06, 1.46, 0.07], w: one(B.chest), width: 0.035 },
        { p: [0.0, 1.33, 0.118 * bulk], w: one(B.chest), width: 0.04 },
        { p: [0.08, 1.14, 0.108 * bulk + belly * 0.07], w: W([B.spine, 0.6], [B.hips, 0.4]), width: 0.04 },
      ], [1, 0, 0], trim, idC, glow * 0.4);
      sb.ribbon([
        { p: [0.06, 1.46, 0.07], w: one(B.chest), width: 0.035 },
        { p: [0.02, 1.36, 0.116 * bulk], w: one(B.chest), width: 0.04 },
      ], [1, 0, 0], trim, idC, glow * 0.4);
    }
    // sash / belt
    const idS = sb.id();
    sb.tube([
      { c: [0, 1.06, 0.006 + belly * 0.04], rx: (0.142 + belly * 0.05) * bulk, rz: (0.11 + belly * 0.08) * bulk, col: trim, w: W([B.hips, 0.7], [B.spine, 0.3]), glow: glow * 0.3 },
      { c: [0, 1.125, 0.01 + belly * 0.05], rx: (0.136 + belly * 0.05) * bulk, rz: (0.106 + belly * 0.08) * bulk, col: trim, w: W([B.hips, 0.5], [B.spine, 0.5]), glow: glow * 0.3 },
    ], 10, idS);
    sb.box([0.0, 1.09, 0.115 * bulk + belly * 0.1], 0.07, 0.06, 0.03, accent, idS, one(B.hips), 0.25);

    // neck + head
    const idH = sb.id();
    sb.tube([
      { c: [0, 1.46, -0.005], rx: 0.048 * bulk, rz: 0.05 * bulk, col: dk(skin, 0.85), w: one(B.neck) },
      { c: [0, 1.56, 0.0], rx: 0.045, rz: 0.048, col: dk(skin, 0.9), w: W([B.neck, 0.5], [B.head, 0.5]) },
    ], 7, idH);
    const hc = [0, 1.635, 0.012];
    sb.ball(hc, 0.092 * hs, 0.112 * hs, 0.1 * hs, dk(skin, 0.88), idH, one(B.head), 0, 9, 7, skin);
    // jaw taper + nose hint
    sb.box([0, 1.615 , 0.105 * hs], 0.022, 0.03, 0.03, dk(skin, 0.92), idH, one(B.head));
    // eyes / brows: two ink strokes
    const idE = sb.id();
    if (s.visor) {
      sb.box([0, 1.652, 0.085 * hs], 0.2 * hs, 0.036, 0.07, dk(s.visor, 0.5), idE, one(B.head), 3.2);
      sb.box([0, 1.652, 0.02], 0.196 * hs, 0.03, 0.2 * hs, hex(0x0c0e14), idE, one(B.head));
    } else {
      const ec = s.eyes ?? hex(0x0c0e14);
      const eg = s.eyes ? 3.0 : 0;
      sb.box([0.036 * hs, 1.652, 0.093 * hs], 0.032, 0.012, 0.012, ec, idE, one(B.head), eg);
      sb.box([-0.036 * hs, 1.652, 0.093 * hs], 0.032, 0.012, 0.012, ec, idE, one(B.head), eg);
      sb.box([0.036 * hs, 1.672, 0.09 * hs], 0.04, 0.008, 0.012, dk(hair, 1.2), idE, one(B.head));
      sb.box([-0.036 * hs, 1.672, 0.09 * hs], 0.04, 0.008, 0.012, dk(hair, 1.2), idE, one(B.head));
    }
    if (s.beard) {
      const idBd = sb.id();
      sb.tube([
        { c: [0, 1.6, 0.085], rx: 0.05, rz: 0.03, col: s.beard, w: one(B.head) },
        { c: [0, 1.5, 0.1], rx: 0.03, rz: 0.02, col: s.beard, w: one(B.head) },
        { c: [0, 1.38, 0.105], rx: 0.006, rz: 0.006, col: dk(s.beard, 1.2), w: one(B.head) },
      ], 5, idBd);
    }
    if (s.talisman) {
      const idTa = sb.id();
      sb.box([0, 1.6, 0.112 * hs], 0.055, 0.2, 0.008, hex(0xe8d890), idTa, one(B.head), 0.5);
      sb.box([0, 1.62, 0.118 * hs], 0.012, 0.13, 0.004, hex(0xb5382a), idTa, one(B.head), 1.4);
    }
    // hair
    const idHr = sb.id();
    const hat = s.hat ?? 'none';
    if (hat !== 'hood' && hat !== 'helmet') {
      sb.ball([0, 1.66, -0.012], 0.098 * hs, 0.105 * hs, 0.108 * hs, hair, idHr, one(B.head), 0, 9, 6);
      sb.box([0, 1.7, 0.07 * hs], 0.15 * hs, 0.05, 0.05, hair, idHr, one(B.head)); // fringe
    }
    if (hat === 'bun' || hat === 'topknot' || hat === 'douli') sb.ball([0, 1.775 * (hat === 'douli' ? 0.985 : 1), -0.03], 0.04, 0.045, 0.04, hair, idHr, one(B.head), 0, 6, 4);
    if (hat === 'topknot') sb.box([0, 1.77, -0.03], 0.16, 0.012, 0.012, accent, idHr, one(B.head), 0.2);
    const hatC = s.hatColor ?? hex(0xc8b88a);
    if (hat === 'douli') {
      // wide conical bamboo hat, tipped forward to shade the eyes
      const idHt = sb.id();
      const tilt = (z: number) => 0.035 * (z / 0.36);
      const rings = [0.02, 0.14, 0.26, 0.37].map((r, i) => ({ r, y: 1.86 - i * 0.052 }));
      const base = sb.n;
      const sides = 12;
      for (const rg of rings) for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const x = Math.cos(a) * rg.r, z = Math.sin(a) * rg.r;
        const shade = 0.82 + 0.18 * (i % 2);
        sb.v([x, rg.y - tilt(z), z + 0.01], [Math.cos(a) * 0.45, 0.9, Math.sin(a) * 0.45], dk(hatC, shade * (0.75 + 0.25 * (rg.r / 0.37))), idHt, one(B.head));
      }
      for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < sides; i++) {
        const a = base + j * (sides + 1) + i, b = a + 1, c2 = a + sides + 1, d = c2 + 1;
        sb.idx.push(a, b, c2, b, d, c2);
      }
      sb.ball([0, 1.872, 0.01], 0.022, 0.022, 0.022, accent, idHt, one(B.head), 0.3, 5, 3);
      // chin cord
      sb.ribbon([{ p: [0.09, 1.74, 0.02], w: one(B.head), width: 0.008 }, { p: [0.06, 1.55, 0.06], w: one(B.head), width: 0.008 }], [0, 0, 1], trim, idHt);
      sb.ribbon([{ p: [-0.09, 1.74, 0.02], w: one(B.head), width: 0.008 }, { p: [-0.06, 1.55, 0.06], w: one(B.head), width: 0.008 }], [0, 0, 1], trim, idHt);
    } else if (hat === 'qing') {
      // Qing official's cap: jiangshi
      const idHt = sb.id();
      sb.tube([{ c: [0, 1.7, 0], rx: 0.14, rz: 0.145, col: hatC, w: one(B.head) }, { c: [0, 1.73, 0], rx: 0.125, rz: 0.13, col: hatC, w: one(B.head) }, { c: [0, 1.8, 0], rx: 0.1, rz: 0.105, col: dk(hatC, 0.8), w: one(B.head) }], 10, idHt, { capEnd: true });
      sb.ball([0, 1.83, 0], 0.028, 0.03, 0.028, trim, idHt, one(B.head), 0.6, 6, 4);
      sb.tube([{ c: [0, 1.695, 0], rx: 0.155, rz: 0.16, col: dk(hatC, 0.6), w: one(B.head) }, { c: [0, 1.715, 0], rx: 0.15, rz: 0.155, col: dk(hatC, 0.6), w: one(B.head) }], 10, idHt);
    } else if (hat === 'hood') {
      const idHt = sb.id();
      sb.ball([0, 1.655, -0.02], 0.118 * hs, 0.13 * hs, 0.125 * hs, hatC, idHt, one(B.head), 0, 9, 6);
      sb.tube([{ c: [0, 1.52, -0.02], rx: 0.13, rz: 0.11, col: dk(hatC, 0.85), w: W([B.chest, 0.5], [B.neck, 0.5]) }, { c: [0, 1.6, -0.03], rx: 0.115, rz: 0.115, col: hatC, w: one(B.head) }], 9, idHt);
    } else if (hat === 'cap') {
      const idHt = sb.id();
      sb.tube([{ c: [0, 1.7, 0], rx: 0.1 * hs, rz: 0.108 * hs, col: hatC, w: one(B.head) }, { c: [0, 1.76, 0], rx: 0.085 * hs, rz: 0.09 * hs, col: hatC, w: one(B.head) }], 9, idHt, { capEnd: true });
      sb.box([0, 1.705, 0.12 * hs], 0.13, 0.012, 0.09, dk(hatC, 0.7), idHt, one(B.head));
    } else if (hat === 'helmet' || hat === 'crown') {
      const idHt = sb.id();
      sb.ball([0, 1.665, -0.005], 0.108 * hs, 0.118 * hs, 0.118 * hs, hatC, idHt, one(B.head), 0, 9, 6);
      sb.box([0, 1.72, 0.1 * hs], 0.13 * hs, 0.03, 0.04, accent, idHt, one(B.head), 0.3);
      if (hat === 'crown') for (const hx of [-0.07, 0, 0.07]) sb.box([hx, 1.82 + (hx === 0 ? 0.04 : 0), 0.02], 0.022, 0.12 + (hx === 0 ? 0.08 : 0), 0.022, accent, idHt, one(B.head), 0.5);
      else { sb.box([0, 1.8, -0.02], 0.02, 0.07, 0.2, trim, idHt, one(B.head), glow); }
    }

    // arms
    const arm = (side: number, up: number, fore: number, hand: number) => {
      const sx = 0.2 * sh * side, ex = 0.22 * sh * side, wx = 0.235 * sh * side;
      const cyber = s.cyberArm === 'both' || (s.cyberArm === 'L' && side > 0) || (s.cyberArm === 'R' && side < 0);
      const chrome = hex(0x8a94a4);
      const sleeveC = cyber ? chrome : s.sleeves === 'bare' ? skin : top;
      const idA = sb.id();
      // shoulder cap
      sb.ball([sx * 0.96, 1.415, 0], 0.07 * bulk, 0.065 * bulk, 0.07 * bulk, s.armor ?? sleeveC, idA, W([up, 0.5], [B.chest, 0.5]), 0, 7, 5);
      sb.tube([
        { c: [sx, 1.4, 0], rx: 0.058 * bulk, rz: 0.06 * bulk, col: sleeveC, w: W([up, 0.7], [B.chest, 0.3]) },
        { c: [(sx + ex) / 2, 1.27, 0], rx: 0.054 * bulk, rz: 0.056 * bulk, col: sleeveC, w: one(up) },
        { c: [ex, 1.14, 0], rx: 0.046 * bulk, rz: 0.048 * bulk, col: sleeveC, w: W([up, 0.5], [fore, 0.5]) },
      ], 7, idA);
      const idF = sb.id();
      const wide = (s.sleeves ?? 'wide') === 'wide' && !cyber;
      const foreC = cyber ? dk(chrome, 0.8) : s.sleeves === 'bare' ? skin : wide ? top : dk(top, 0.8);
      sb.tube([
        { c: [ex, 1.14, 0], rx: 0.046 * bulk, rz: 0.048 * bulk, col: foreC, w: W([up, 0.5], [fore, 0.5]) },
        { c: [(ex + wx) / 2, 1.02, 0.008], rx: (wide ? 0.062 : 0.045) * bulk, rz: (wide ? 0.07 : 0.046) * bulk, col: foreC, w: one(fore) },
        { c: [wx, 0.915, 0.018], rx: (wide ? 0.07 : 0.036) * bulk, rz: (wide ? 0.085 : 0.038) * bulk, col: wide ? dk(foreC, 0.85) : foreC, w: one(fore) },
      ], 7, idF);
      if (wide) {
        // sleeve lining + cuff trim
        sb.tube([
          { c: [wx, 0.915, 0.018], rx: 0.07 * bulk, rz: 0.085 * bulk, col: trim, w: one(fore), glow: glow * 0.3 },
          { c: [wx, 0.9, 0.018], rx: 0.071 * bulk, rz: 0.086 * bulk, col: trim, w: one(fore), glow: glow * 0.3 },
        ], 7, sb.id());
      }
      if (cyber) {
        sb.tube([{ c: [ex, 1.16, 0], rx: 0.058, rz: 0.06, col: hex(0x30363f), w: one(up) }, { c: [ex, 1.12, 0], rx: 0.058, rz: 0.06, col: hex(0x30363f), w: one(fore) }], 7, sb.id());
        sb.box([(ex + wx) / 2 + 0.045 * side, 1.02, 0], 0.012, 0.14, 0.02, s.eyes ?? hex(0x22e0ff), idF, one(fore), 2.5);
      }
      if (s.bracer && side > 0) {
        const idBr = sb.id();
        sb.tube([
          { c: [(ex + wx) / 2 + 0.004, 1.03, 0.01], rx: 0.064, rz: 0.066, col: accent, w: one(fore), glow: 0.2 },
          { c: [wx - 0.002, 0.93, 0.018], rx: 0.058, rz: 0.06, col: dk(accent, 0.8), w: one(fore), glow: 0.2 },
        ], 8, idBr);
        sb.box([wx + 0.055, 0.97, 0.02], 0.04, 0.09, 0.05, hex(0x3a3f4a), idBr, one(fore));
        sb.box([wx + 0.078, 0.97, 0.02], 0.012, 0.05, 0.03, hex(0x2dffa8), idBr, one(fore), 3.0);
      }
      // hand
      const idHd = sb.id();
      sb.ball([wx + 0.002 * side, 0.855, 0.024], 0.036 * bulk, 0.058 * bulk, 0.042 * bulk, cyber ? chrome : skin, idHd, one(hand), 0, 6, 4);
    };
    arm(1, B.armL, B.foreL, B.handL);
    arm(-1, B.armR, B.foreR, B.handR);

    // armour plates
    if (s.armor) {
      const idAr = sb.id();
      sb.box([0, 1.32, 0.115 * bulk], 0.26 * bulk * sh, 0.2, 0.04, s.armor, idAr, one(B.chest));
      sb.box([0, 1.32, -0.11 * bulk], 0.26 * bulk * sh, 0.22, 0.04, dk(s.armor, 0.8), idAr, one(B.chest));
      for (const side of [1, -1]) sb.box([0.235 * sh * side, 1.45, 0], 0.13 * bulk, 0.05, 0.17 * bulk, s.armor, idAr, W([side > 0 ? B.armL : B.armR, 0.5], [B.chest, 0.5]));
      sb.box([0, 1.36, 0.14 * bulk], 0.05, 0.05, 0.012, accent, idAr, one(B.chest), 0.4 + glow);
    }
    if (s.pack) {
      const idPk = sb.id();
      sb.tube([{ c: [0, 1.12, -0.19 * bulk], rx: 0.1, rz: 0.08, col: s.pack, w: one(B.chest) }, { c: [0, 1.42, -0.19 * bulk], rx: 0.1, rz: 0.08, col: s.pack, w: one(B.chest) }], 8, idPk, { capStart: true, capEnd: true });
      sb.box([0, 1.3, -0.275 * bulk], 0.04, 0.12, 0.012, trim, idPk, one(B.chest), 2.0);
    }

    // robe skirt
    const robe = s.robe ?? 'tunic';
    if (robe === 'tunic' || robe === 'long' || robe === 'jacket' || robe === 'armor') {
      const hem = robe === 'long' ? 0.14 : robe === 'jacket' ? 0.78 : 0.52;
      const flare = robe === 'long' ? 1.25 : 1.0;
      const idR = sb.id();
      const sides = 12;
      const rows = [
        { y: 1.09, rx: 0.142 * bulk, rz: 0.112 * bulk, k: 0 },
        { y: 1.09 - (1.09 - hem) * 0.4, rx: 0.19 * bulk * flare, rz: 0.165 * bulk * flare, k: 0.45 },
        { y: hem, rx: 0.235 * bulk * flare, rz: 0.215 * bulk * flare, k: 1 },
      ];
      const base = sb.n;
      for (const row of rows) for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * Math.PI * 2 + Math.PI / 2; // start at front (+z)
        const ca = Math.cos(a), sa = Math.sin(a);
        // flap weights by direction
        const wf = Math.max(0, sa), wb = Math.max(0, -sa), wl = Math.max(0, ca), wr = Math.max(0, -ca);
        const k = row.k;
        const w: [number, number][] = [[B.hips, 1 - k * 0.85]];
        if (wf > 0.01) w.push([B.flapF, wf * k * 0.85]);
        if (wb > 0.01) w.push([B.flapB, wb * k * 0.85]);
        if (wl > 0.01) w.push([B.flapL, wl * k * 0.85]);
        if (wr > 0.01) w.push([B.flapR, wr * k * 0.85]);
        w.sort((p, q) => q[1] - p[1]);
        // front slit: the tunic opens at the front, showing the trim
        const slit = robe !== 'long' && Math.abs(a - Math.PI / 2) < 0.2 && k > 0.2;
        const cc = k === 1 ? (i % 2 ? dk(top, 0.78) : dk(top, 0.9)) : dk(top, 0.95 - k * 0.1);
        sb.v([ca * row.rx, row.y, sa * row.rz], [ca, 0.35, sa], slit ? trim : cc, idR, w.slice(0, 4), slit ? glow * 0.3 : 0);
      }
      for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < sides; i++) {
        const a = base + j * (sides + 1) + i, b = a + 1, c2 = a + sides + 1, d = c2 + 1;
        sb.idx.push(a, b, c2, b, d, c2);
      }
      // hem trim band
      const base2 = sb.n;
      const row = rows[2];
      for (const dy of [0.0, 0.035]) for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * Math.PI * 2 + Math.PI / 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const wf = Math.max(0, sa), wb = Math.max(0, -sa), wl = Math.max(0, ca), wr = Math.max(0, -ca);
        const w: [number, number][] = [[B.hips, 0.15], [B.flapF, wf * 0.85], [B.flapB, wb * 0.85], [B.flapL, wl * 0.85], [B.flapR, wr * 0.85]];
        w.sort((p, q) => q[1] - p[1]);
        sb.v([ca * (row.rx + 0.004), row.y + dy, sa * (row.rz + 0.004)], [ca, 0.2, sa], trim, idR, w.slice(0, 4), glow * 0.5);
      }
      for (let i = 0; i < sides; i++) {
        const a = base2 + i, b = a + 1, c2 = a + sides + 1, d = c2 + 1;
        sb.idx.push(a, b, c2, b, d, c2);
      }
    }

    // tail: scarf / ponytail
    const tail = s.tail ?? 'none';
    if (tail !== 'none') {
      const tc = s.tailColor ?? trim;
      const idTl = sb.id();
      if (tail === 'scarf') {
        // wrap round the neck
        sb.tube([
          { c: [0, 1.465, 0], rx: 0.085, rz: 0.085, col: tc, w: W([B.neck, 0.6], [B.chest, 0.4]), glow: glow * 0.4 },
          { c: [0, 1.535, 0], rx: 0.078, rz: 0.08, col: dk(tc, 1.1), w: W([B.neck, 0.6], [B.chest, 0.4]), glow: glow * 0.4 },
        ], 8, idTl);
        for (const off of [-0.045, 0.05]) {
          sb.ribbon([
            { p: [off, 1.5, -0.07], w: one(B.neck), width: 0.1 },
            { p: [off * 1.1, 1.44, -0.2], w: one(B.tail1), width: 0.11 },
            { p: [off * 1.3, 1.34, -0.4], w: one(B.tail2), width: 0.12 },
            { p: [off * 1.5, 1.24, -0.6], w: one(B.tail3), width: 0.115 },
            { p: [off * 1.8, 1.16 + off, -0.82 - off], w: one(B.tail3), width: 0.07 },
          ], [1, 0, 0], tc, idTl, glow * 0.4, dk(tc, 0.75));
        }
      } else {
        sb.tube([
          { c: [0, 1.7, -0.09], rx: 0.03, rz: 0.03, col: hair, w: one(B.head) },
          { c: [0, 1.5, -0.14], rx: 0.034, rz: 0.03, col: hair, w: one(B.tail1) },
          { c: [0, 1.36, -0.2], rx: 0.03, rz: 0.026, col: hair, w: one(B.tail2) },
          { c: [0, 1.22, -0.24], rx: tail === 'braid' ? 0.022 : 0.012, rz: 0.012, col: tc, w: one(B.tail3) },
        ], 6, idTl, { capEnd: true });
      }
    }

    const geo = sb.build();
    this.material = inkMaterial({ kind: 'char', doubleSide: true });
    this.mesh = new THREE.SkinnedMesh(geo, this.material);
    this.mesh.add(this.bones[B.root]);
    const skeleton = new THREE.Skeleton(this.bones);
    this.mesh.bind(skeleton);
    this.mesh.frustumCulled = false;
    this.scale = (s.scale ?? 1);
    this.group.add(this.mesh);
    this.group.scale.setScalar(this.scale);

    // attach points
    this.bones[B.handR].add(this.handR);
    this.handR.position.set(0, -0.03, 0.03);
    this.bones[B.handL].add(this.handL);
    this.handL.position.set(0, -0.03, 0.03);
    this.bones[B.chest].add(this.back);
    this.back.position.set(0, 0.1, -0.14 * bulk);
    this.bones[B.hips].add(this.hip);
    this.hip.position.set(0.17 * bulk, 0.08, 0);
    this.bones[B.head].add(this.headTop);
    this.headTop.position.set(0, 0.35, 0);
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.mesh.skeleton.dispose();
  }
}
