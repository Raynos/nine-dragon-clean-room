// The proof of row L9: no rain under any roof. Thousands of places round the eye are asked twice whether rain falls there: once
// on the graphics chip, with the very rule the drops use (rain.ts `falls`), and once here, by looking back along the way the
// rain comes, box by box. Where the chip says rain and a roof stands in its way, the check counts one wrong.
import * as THREE from 'three/webgpu';
import { texture, uv } from 'three/tsl';
import { vec4 } from '../../src/look/tsl';
import { upright, type Turned } from '../../src/look/light/boxes';
import type { Rain } from '../../src/look/light/rain';

export interface Dry { /** places in the open air */ places: number; roofed: number; /** rain under a roof, and the share of all roofed places */ wrong: number; share: number; /** open places without rain, which only cost some drops */ missed: number; /** how far those lie from the nearest house or place under a roof, m: the middle one, the farthest, and how many more than 1.5 m */ off: number[]; /** some of the wrong ones: x, y, z, and how far up the roof is */ list: number[][] }

const SIDE = 128;
/** `skew` moves the rain that is looked back along, so that the check must fail */
export async function dry(renderer: THREE.WebGPURenderer, rain: Rain, eye: THREE.Vector3, solids: readonly Turned[], wide: readonly [number, number, number] = [36, 26, 36], skew = 0): Promise<Dry> {
  const n = SIDE * SIDE, a = upright(solids), at = new Float32Array(n * 4), lean = rain.lean.value as THREE.Vector2, up = [-lean.x - skew, 1, -lean.y] as const; let s = 7; const dice = (): number => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const inside = (x: number, y: number, z: number): boolean => { for (let o = 0; o < a.length; o += 6) if (x > a[o] && x < a[o + 3] && y > a[o + 1] && y < a[o + 4] && z > a[o + 2] && z < a[o + 5]) return true; return false; };
  for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0; for (let k = 0; k < 40; k++) { x = eye.x + (dice() - 0.5) * wide[0]; y = eye.y + (dice() - 0.5) * wide[1]; z = eye.z + (dice() - 0.5) * wide[2]; if (!inside(x, y, z)) break; } at.set([x, y, z, 1], i * 4); }
  /** metres up the rain's way to the first roof, or 0 */
  const roof = (x: number, y: number, z: number): number => {
    let near = 1e9; const p = [x, y, z];
    for (let o = 0; o < a.length; o += 6) {
      let lo = 0, hi = 400;
      for (let k = 0; k < 3 && lo < hi; k++) { const d = up[k]; if (Math.abs(d) < 1e-6) { if (p[k] < a[o + k] || p[k] > a[o + 3 + k]) hi = -1; continue; } const u = (a[o + k] - p[k]) / d, v = (a[o + 3 + k] - p[k]) / d; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)); }
      if (lo < hi && lo < near) near = lo;
    }
    return near < 1e9 ? near : 0;
  };
  const where = new THREE.DataTexture(at, SIDE, SIDE, THREE.RGBAFormat, THREE.FloatType); where.needsUpdate = true;
  const m = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false, fog: false, toneMapped: false }), p = (texture(where, uv()) as unknown as { level(n: number): { xyz: never } }).level(0).xyz; m.fragmentNode = vec4(p, rain.falls(p)) as never;
  const out = new THREE.RenderTarget(SIDE, SIDE, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }), quad = new THREE.QuadMesh(m), was = renderer.getRenderTarget();
  renderer.setRenderTarget(out); quad.render(renderer); renderer.setRenderTarget(was);
  const got = (await renderer.readRenderTargetPixelsAsync(out, 0, 0, SIDE, SIDE)) as Float32Array; out.dispose(); where.dispose(); m.dispose();
  const r: Dry = { places: 0, roofed: 0, wrong: 0, share: 0, missed: 0, off: [], list: [] }, off: number[] = [];
  const beside = (x: number, y: number, z: number): number => { for (const d of [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 5]) for (let k = 0; k < 12; k++) { const u = x + Math.cos(k * Math.PI / 6) * d, w = z + Math.sin(k * Math.PI / 6) * d; if (inside(u, y, w) || roof(u, y, w) > 0) return d; } return 9; };
  for (let i = 0; i < n; i++) {
    const [x, y, z, f] = got.subarray(i * 4, i * 4 + 4); if (inside(x, y, z)) continue; r.places++; const h = roof(x, y, z);
    if (h > 0) { r.roofed++; if (f > 0.5) { r.wrong++; if (r.list.length < 8) r.list.push([x, y, z, h].map((v) => Math.round(v * 100) / 100)); } } else if (f < 0.5) { r.missed++; off.push(beside(x, y, z)); }
  }
  off.sort((x, y) => x - y); r.off = off.length ? [off[off.length >> 1], off[off.length - 1], off.filter((d) => d > 1.5).length] : [];
  r.share = r.wrong / Math.max(1, r.roofed); if (r.places < n / 2 || r.roofed < 200) throw new Error(`too few places to say anything: ${r.places}, ${r.roofed} under roofs`); return r;
}
