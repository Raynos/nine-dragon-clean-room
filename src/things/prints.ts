// Whatever is flat on a wall: posters, notices, a painted advertisement, sprayed words, the number of a floor, the stain under an air conditioner, the glow round a lamp.
// All of it lies on one printed sheet (papers.webp, baked by tools/look/wall-papers.py, its words set in type) and is one mesh, one draw, laid over the wall in the order in which somebody put it there.
import * as THREE from 'three/webgpu';
import { attribute, float, mix, smoothstep, texture, uv, vec3 } from 'three/tsl';
import type { V3 } from '../look/parts/shape';
import { sheet } from '../look/sheet';
import CELLS from './papers.json';
import papersUrl from './papers.webp?url';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export type Print = keyof typeof CELLS; const SHEET = [2048, 1536] as const;
/** width by height of what is on the sheet */ export const shape = (is: Print): number => CELLS[is][2]! / CELLS[is][3]!;
export interface How { /** 0 to 2 times its own colours */ tint?: V3; /** 0 new, 1 hardly anything left of it */ age?: number; /** it is on the wall itself, no paper */ paint?: boolean; /** light of its own, 0 to 1 */ glow?: number; /** m to the left that its upper edge leans, per m of its height */ lean?: number; /** 0 to 1, how much of its height is torn off below, and on which side */ torn?: number; left?: boolean; /** m its loose lower corner stands off the wall */ curl?: number; /** in how many pieces, across and down */ grid?: readonly [number, number]; /** nothing of it past these: left, right, lowest, highest, on the wall. For what lies straight */ within?: readonly [number, number, number, number] }

export class Prints {
  private readonly p: number[] = []; private readonly n: number[] = []; private readonly t: number[] = []; private readonly w: number[] = []; private readonly k: number[] = []; private readonly h: number[] = []; private readonly i: number[] = [];
  /** `at`: its middle; w and h in metres; `own`: a number that differs from its neighbours', so no two are worn alike */
  puts(is: Print, [x, y, z]: V3, w: number, h: number, own: number, { tint = [1, 1, 1], age = 0, paint = false, glow = 0, lean = 0, torn = 0, left = false, curl = 0, grid = [1, 1], within }: How = {}): void {
    const [cx, cy, cw, ch] = CELLS[is] as [number, number, number, number], from = this.p.length / 3, [nu, nv] = grid, cut = (v: number): number => Math.min(1, Math.max(0, v)), [u0, u1, v0, v1] = within ? [cut((within[0] - x) / w + 0.5), cut((within[1] - x) / w + 0.5), cut(0.5 - (within[3] - y) / h), cut(0.5 - (within[2] - y) / h)] as const : [0, 1, 0, 1] as const; if (u1 - u0 < 0.02 || v1 - v0 < 0.02) return;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = u0 + (u1 - u0) * i / nu, side = left ? 1 - u : u, v = (v0 + (v1 - v0) * j / nv) * (1 - torn * Math.max(0, side * 1.7 - 0.7) * (0.8 + 0.2 * Math.sin(u * 23 + own))), off = curl * Math.max(0, side - 0.45) ** 2 * Math.max(0, v - 0.55) * 7, px = (u - 0.5) * w, py = (0.5 - v) * h;
      this.p.push(x + px + lean * py, y + py - lean * px, z + off); const nx = off * (left ? 3 : -3), ny = off * 3, l = Math.hypot(nx, ny, 1); this.n.push(nx / l, ny / l, 1 / l); this.t.push((cx + u * cw) / SHEET[0], 1 - (cy + v * ch) / SHEET[1]); this.w.push(x + px + own * 0.37, y + py + own * 0.21);
      this.k.push(...tint.map((c) => Math.min(255, Math.max(0, c * 127.5))), age * 255); this.h.push(glow * 255, paint ? 255 : 0, 0, 255);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = from + j * (nu + 1) + i, b = a + 1, e = a + nu + 1, f = e + 1; this.i.push(a, e, f, a, f, b); }
  }
  get triangles(): number { return this.i.length / 3; }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), floats = (name: string, of: number[], n: number): void => { g.setAttribute(name, new THREE.Float32BufferAttribute(of, n)); }, bytes = (name: string, of: number[]): void => { g.setAttribute(name, new THREE.BufferAttribute(Uint8Array.from(of, Math.round), 4, true)); };
    floats('position', this.p, 3); floats('normal', this.n, 3); floats('uv', this.t, 2); floats('aWall', this.w, 2); bytes('aInk', this.k); bytes('aHow', this.h); g.setIndex(this.i); return g;
  }
}

export const printSheet = (): Promise<THREE.Texture> => sheet(papersUrl, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; });
// An empty Near is drawn during loading to warm its shader. Do not make that
// degenerate triangle upload the 2048 × 1536 sheet. It is already decoded and
// shared, so a successful reservation can bind it synchronously before drawing.
const waiting = new WeakMap<THREE.Material, () => void>();
export function posted(m: THREE.Material): void { waiting.get(m)?.(); }
function whenPosted(m: THREE.Material, ink: THREE.TextureNode, sheet: THREE.Texture): void {
  const pixel = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  pixel.colorSpace = sheet.colorSpace; pixel.anisotropy = sheet.anisotropy;
  pixel.magFilter = sheet.magFilter; pixel.minFilter = sheet.minFilter;
  pixel.generateMipmaps = sheet.generateMipmaps; pixel.needsUpdate = true;
  ink.value = pixel;
  function release(): void {
    m.removeEventListener('dispose', release);
    waiting.delete(m);
    pixel.dispose();
  }
  m.addEventListener('dispose', release);
  waiting.set(m, () => { ink.value = sheet; release(); });
}
/** `noise`: the city's own (scans/material.ts), so its dirt is the wall's */
export function printSkin(papers: THREE.Texture, noise: THREE.Texture, warm = false): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, metalness: 0, roughness: 0.86 }), ink: N = attribute('aInk', 'vec4'), how: N = attribute('aHow', 'vec4'), wall: N = attribute('aWall', 'vec2'), is: N = texture(papers, uv()); m.name = 'papers on the walls';
  if (warm) whenPosted(m, is, papers);
  const big: N = texture(noise, wall.mul(0.62)), fine: N = texture(noise, wall.mul(3.1)), run: N = texture(noise, wall.mul(vec3(2.3, 0.17, 0).xy)).b, paint: N = how.y, lamp: N = smoothstep(0, 0.02, how.x);
  // paper goes in shreds with a pale rim of its own torn middle; paint wears off in grains, and more of it where the wall is rough
  const left: N = mix(big.g.mul(0.75).add(fine.r.mul(0.25)), big.r.mul(0.35).add(fine.g.mul(0.65)), paint), gone: N = ink.w.mul(0.62), there: N = smoothstep(gone, gone.add(mix(float(0.012), float(0.16), paint)), left.add(0.001)), rim: N = smoothstep(gone.add(0.012), gone.add(0.05), left).oneMinus().mul(smoothstep(0.02, 0.06, ink.w)).mul(paint.oneMinus());
  const dirt: N = mix(float(1), float(0.5), smoothstep(0.42, 0.95, run.mul(0.65).add(big.r.mul(0.45)))), own: N = is.rgb.mul(ink.rgb).mul(2);
  m.colorNode = mix(mix(own, vec3(0.5, 0.45, 0.36), rim.mul(0.7)).mul(dirt), vec3(0), lamp); m.opacityNode = is.a.mul(mix(there, float(1), lamp)); m.emissiveNode = own.mul(how.x).mul(1.6); return m;
}
