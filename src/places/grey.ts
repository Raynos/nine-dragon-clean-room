// Draws a hand-built place in plain shades by day: the sun with its shadows, and the light gathered in light.ts. Everything still is welded into one
// piece a block and a material, without the faces that lie against something, so a whole view is a few dozen draws.
import * as THREE from 'three/webgpu';
import { attribute, color, dot, float, fract, fwidth, max, min, mix, normalWorld, positionWorld, smoothstep, texture3D, uniform, vec3 } from 'three/tsl';
import { LIT, type Part, type Shade } from './build';
import type { Night } from './light';

const TONE: Record<Shade, number> = {
  floor: 0x98968e, wall: 0xd9cdb6, mint: 0xb3cdb8, blush: 0xe0b39c, pale: 0xb4c6d0, ochre: 0xdcb867, mass: 0xb3a994, slab: 0xbdb7aa, trim: 0x4a4f56, room: 0xb9b09a, dark: 0x3b4b5a, metal: 0xa2abb2, rail: 0x2f7d73, bars: 0x2f7d73, wood: 0x8f6239, cloth: 0xe8e4da, red: 0xd5402b, plant: 0x4f9440, far: 0xa8b2ba, folk: 0x8d8a86,
  warm: 0xffbb6a, dim: 0xb08654, cold: 0xdcefff, jade: 0xa5ecc4, rose: 0xff8a66, glow: 0xff4a2c, gold: 0xffc24a, lamp: 0xffe2ae, tube: 0xeefaff, ember: 0xff8a58, sign: 0xfff0cf,
};
const GAIN: Partial<Record<Shade, number>> = { warm: 0.75, dim: 0.5, cold: 0.8, jade: 0.55, rose: 0.6, glow: 1.15, gold: 1.5, lamp: 1.6, tube: 1.5, ember: 1.5, sign: 1 };
/** washing and awnings carry the colour of the place */
const DYE: Partial<Record<Shade, readonly number[]>> = { cloth: [0xf3eee2, 0xf3eee2, 0x2f7fb8, 0xf2b32c, 0xe2557a, 0x2fa38c, 0xd5402b, 0x6f62b5], red: [0xd5402b, 0xd5402b, 0xd5402b, 0xe0662a], folk: [0x35506e, 0x8f3b33, 0x5d6b48, 0xb98b3a, 0x6d5a7a, 0x3f7d78, 0xcfc6b4] };
/** lit things with bars or frames across them */
const PANES: ReadonlySet<Shade> = new Set<Shade>(['warm', 'dim', 'cold', 'jade', 'rose']);
const BLOCK = 36;
type Sort = 'shade' | 'lit' | 'bars';
interface Weld { at: number[]; n: number[]; c: number[]; k: number[]; idx: number[] }

export class Grey {
  readonly group = new THREE.Group();
  readonly counts = { parts: 0, meshes: 0, triangles: 0, hidden: 0, ms: 0 };
  /** how much of the gathered light there is, against the sun */
  readonly ambient = uniform(0.92);

  constructor(parts: readonly Part[], private readonly n: Night) {
    const t0 = performance.now(), blocks = new Map<string, Weld>(), covered = covers(parts), drum = new THREE.CylinderGeometry(0.5, 0.5, 1, 10).toNonIndexed(), dp = drum.getAttribute('position'), dn = drum.getAttribute('normal');
    const q = new THREE.Quaternion(), v = new THREE.Vector3(), w = new THREE.Vector3(), c = new THREE.Color();
    for (const p of parts) {
      if (p.ghost) continue;
      const sort: Sort = p.shade === 'bars' ? 'bars' : LIT.has(p.shade) ? 'lit' : 'shade', key = `${[p.x, p.y, p.z].map((u) => Math.floor(u / BLOCK)).join()}|${sort}`;
      let g = blocks.get(key); if (!g) blocks.set(key, (g = { at: [], n: [], c: [], k: [], idx: [] }));
      if (p.rot) q.set(p.rot.x, p.rot.y, p.rot.z, p.rot.w); else q.identity();
      // (no two neighbours quite the same, or a wall of homes is one flat sheet)
      const pick = Math.abs(Math.sin(p.x * 41.3 + p.y * 17.1 + p.z * 63.9) * 9177.3) % 1, dye = p.drum && p.shade === 'red' ? undefined : DYE[p.shade]; c.set(dye ? dye[Math.floor(pick * dye.length)] : TONE[p.shade]).multiplyScalar((GAIN[p.shade] ?? 1) * (0.93 + (Math.abs(Math.sin(p.x * 12.9 + p.y * 78.2 + p.z * 37.7) * 43758.5) % 1) * 0.12));
      const put = (): number => { g.at.push(v.x + p.x, v.y + p.y, v.z + p.z); g.n.push(w.x, w.y, w.z); g.c.push(c.r, c.g, c.b); g.k.push(PANES.has(p.shade) && !p.drum ? 1 : 0); return g.at.length / 3 - 1; };
      this.counts.parts++;
      if (p.drum) { for (let i = 0; i < dp.count; i++) { v.fromBufferAttribute(dp, i).multiply(w.set(p.hx * 2, p.hy * 2, p.hz * 2)).applyQuaternion(q); w.fromBufferAttribute(dn, i).applyQuaternion(q); g.idx.push(put()); } continue; }
      // (two things flush with each other would flicker: each stands proud by its own hair)
      const hair = sort === 'bars' ? 0 : (this.counts.parts % 11) * 0.0007, h = [p.hx + hair, p.hy + hair, p.hz + hair], thin = h.indexOf(Math.min(...h));
      for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
        if (sort === 'bars' && (a !== thin || s < 0)) continue;
        if (!p.rot && sort !== 'bars' && covered(p, a, s)) { this.counts.hidden++; continue; }
        const b = (a + 1) % 3, e = (a + 2) % 3, first = g.at.length / 3;
        for (const [m, n] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const l = [0, 0, 0]; l[a] = s * h[a]; l[b] = m * h[b]; l[e] = n * h[e]; v.set(l[0], l[1], l[2]).applyQuaternion(q); const o = [0, 0, 0]; o[a] = s; w.set(o[0], o[1], o[2]).applyQuaternion(q); put(); }
        g.idx.push(...(s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((i) => i + first));
      }
    }
    const mats: Record<Sort, THREE.Material> = { shade: this.material(), lit: this.panes(), bars: this.bars() };
    for (const [key, g] of blocks) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.at, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3));
      const sort = key.split('|')[1] as Sort; if (sort === 'lit') geo.setAttribute('pane', new THREE.Float32BufferAttribute(g.k, 1)); geo.setIndex(g.idx);
      const mesh = new THREE.Mesh(geo, mats[sort]); mesh.castShadow = sort !== 'lit'; mesh.receiveShadow = sort === 'shade'; this.group.add(mesh); this.counts.meshes++; this.counts.triangles += g.idx.length / 3;
    }
    this.counts.ms = performance.now() - t0;
  }
  private light(): any {
    const n = this.n, at = positionWorld.add(normalWorld.mul(1.1)).sub(uniform(n.min)).div(uniform(n.size));
    const lamps = texture3D(n.light, at, float(0)).rgb, way = texture3D(n.way, at, float(0)).rgb.sub(128 / 255).mul(2);
    const facing = max(dot(normalWorld, way), 0), open = float(1).sub(smoothstep(0, 1, way.length()));
    const all = lamps.mul(facing.mul(1.25).add(open.mul(0.5)).add(0.22)).mul(this.ambient);
    return all.div(all.mul(0.12).add(1) as any);
  }
  /** a plain shade under the place's own light; with `hex`, for a body that is not part of it */
  material(hex?: number): THREE.MeshLambertNodeMaterial { const m = new THREE.MeshLambertNodeMaterial(), own: any = hex === undefined ? attribute('color', 'vec3') : color(hex); m.colorNode = own; m.emissiveNode = own.mul(this.light()); return m; }
  /** lit windows: frames every half metre across and one at head height, brighter low down where the lamp is */
  private panes(): THREE.MeshBasicNodeMaterial {
    const m = new THREE.MeshBasicNodeMaterial(), along = positionWorld.x.add(positionWorld.z), k = attribute('pane', 'float'), line = (u: any, gap: number, wide: number): any => { const t = fract(u.div(gap)), w = fwidth(u).div(gap); return smoothstep(float(wide / gap), float(wide / gap).add(w), min(t, float(1).sub(t)).mul(2)); };
    const frame = line(along, 0.62, 0.07).mul(line(positionWorld.y.add(along.mul(0)), 0.9, 0.06)), flat = normalWorld.y.abs().lessThan(0.5).select(frame, float(1));
    m.colorNode = (attribute('color', 'vec3') as any).mul(mix(float(1), flat.mul(0.85).add(0.15), k)); return m;
  }
  private bars(): THREE.MeshBasicNodeMaterial {
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), along = positionWorld.x.add(positionWorld.z), u = along.div(0.16), t = fract(u), w = fwidth(u), v = fract(positionWorld.y.div(0.55)), wv = fwidth(positionWorld.y.div(0.55));
    const up = smoothstep(float(0.24).add(w), float(0.24).sub(w).max(0.001), min(t, float(1).sub(t)).mul(2)), over = smoothstep(float(0.09).add(wv), float(0.09).sub(wv).max(0.001), min(v, float(1).sub(v)).mul(2));
    // far off the bars are finer than a pixel: the sheet is then a quarter there
    m.opacityNode = mix(max(up, over), float(0.3), smoothstep(0.35, 0.9, w)); m.alphaToCoverage = true; m.colorNode = (attribute('color', 'vec3') as any).mul(this.light()); return m;
  }
}

/** does this face of a box lie against other boxes all over? */
function covers(parts: readonly Part[]): (p: Part, axis: number, sign: number) => boolean {
  const S = 3, cells = new Map<number, Part[]>(), id = (i: number, j: number, k: number): number => ((i + 200) * 400 + j + 50) * 400 + k + 200;
  for (const p of parts) {
    if (p.ghost || p.drum || p.rot || p.shade === 'bars' || Math.min(p.hx, p.hy, p.hz) < 0.05) continue;
    for (let i = Math.floor((p.x - p.hx) / S); i <= Math.floor((p.x + p.hx) / S); i++) for (let j = Math.floor((p.y - p.hy) / S); j <= Math.floor((p.y + p.hy) / S); j++) for (let k = Math.floor((p.z - p.hz) / S); k <= Math.floor((p.z + p.hz) / S); k++) { const c = id(i, j, k), l = cells.get(c); if (l) l.push(p); else cells.set(c, [p]); }
  }
  const inside = (x: number, y: number, z: number, not: Part): boolean => (cells.get(id(Math.floor(x / S), Math.floor(y / S), Math.floor(z / S))) ?? []).some((p) => p !== not && Math.abs(x - p.x) < p.hx - 1e-4 && Math.abs(y - p.y) < p.hy - 1e-4 && Math.abs(z - p.z) < p.hz - 1e-4);
  return (p, a, s) => {
    const h = [p.hx, p.hy, p.hz], o = [p.x, p.y, p.z], b = (a + 1) % 3, e = (a + 2) % 3, nb = Math.min(9, Math.max(1, Math.ceil(h[b] / 0.5))), ne = Math.min(9, Math.max(1, Math.ceil(h[e] / 0.5)));
    for (let i = 0; i <= nb; i++) for (let j = 0; j <= ne; j++) { const t = [...o]; t[a] += s * (h[a] + 0.012); t[b] += ((i / nb) * 2 - 1) * h[b] * 0.985; t[e] += ((j / ne) * 2 - 1) * h[e] * 0.985; if (!inside(t[0], t[1], t[2], p)) return false; }
    return true;
  };
}

/** the Courier in grey: hat, scarf, coat, boots, sword, so a picture has its hero and its scale */
export function courier(g: Grey): THREE.Group {
  const body = new THREE.Group(), add = (geo: THREE.BufferGeometry, hex: number, x: number, y: number, z: number, rx = 0, rz = 0): void => { const m = new THREE.Mesh(geo, g.material(hex)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); body.add(m); };
  add(new THREE.CylinderGeometry(0.2, 0.34, 0.95, 12), 0x4a5e92, 0, 0.86, 0); add(new THREE.CylinderGeometry(0.2, 0.21, 0.3, 12), 0x4a5e92, 0, 1.38, 0);
  add(new THREE.SphereGeometry(0.13, 12, 10), 0xc59a78, 0, 1.63, 0); add(new THREE.ConeGeometry(0.42, 0.24, 18), 0xe0c084, 0, 1.79, 0); add(new THREE.CylinderGeometry(0.17, 0.2, 0.14, 12), 0xd2402f, 0, 1.5, 0);
  add(new THREE.BoxGeometry(0.2, 0.85, 0.04), 0xd2402f, -0.1, 1.12, -0.27, 0.16, 0.1); for (const s of [-0.13, 0.13]) { add(new THREE.BoxGeometry(0.16, 0.42, 0.22), 0x2b2f3a, s, 0.21, 0.02); add(new THREE.CylinderGeometry(0.065, 0.06, 0.6, 8), 0x4a5e92, s * 2.2, 1.16, 0, 0, s * 1.2); }
  add(new THREE.BoxGeometry(0.04, 0.95, 0.06), 0x4a3426, 0.31, 0.85, -0.12, 0.5);
  return body;
}
