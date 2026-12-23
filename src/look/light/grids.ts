// The two light grids on the graphics chip (row L5). The fine one goes with the player, the coarse one holds the whole zone.
// Each keeps a cell at its own place in the world, wrapped round, so moving a grid only writes numbers: nothing slides, and
// where the fine one ends it fades into the coarse one. The writing is done in slices, never more than `SLICE` bytes a frame.
//
// 20 bytes a cell: see Baked in bake.ts. Read them with `read`. A material may use 16 pictures on every machine, so `lamps` and
// `bounce` stand on top of each other in one, each with its first and last layer once more on the other side: along z the
// wrapping is done by hand.
import { common } from '../common';
import * as THREE from 'three/webgpu';
import { Fn, If, texture3D } from 'three/tsl';
import { abs, clamp, dot, float, fract, length, max, min, mix, smoothstep, vec3 } from '../tsl';
import type { Baked, Block } from './bake';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export const FINE: Block = { cell: 1.5, nx: 84, ny: 56, nz: 84 };
export const COARSE: Block = { cell: 5.4, nx: 96, ny: 96, nz: 96 };
export const PHONE: { fine: Block; coarse: Block } = { fine: { cell: 2, nx: 48, ny: 32, nz: 48 }, coarse: { cell: 8, nx: 64, ny: 64, nz: 64 } };
const SLICE = 1_300_000;

type Part = 'lamps' | 'bounce' | 'way';
const PARTS: readonly Part[] = ['lamps', 'bounce', 'way'];
type Picture = 'light' | 'way';
const PICTURES: readonly Picture[] = ['light', 'way'], picture = (p: Part): Picture => (p === 'way' ? 'way' : 'light');

export class Grid {
  readonly picture: Record<Picture, THREE.Data3DTexture>;
  /** where the grid may be read, m */
  readonly lo = common(new THREE.Vector3(1e6, 1e6, 1e6)); readonly hi = common(new THREE.Vector3(1e6, 1e6, 1e6));
  /** the lowest cell of what is wholly written */
  low: [number, number, number] | null = null;
  private job: { b: Baked; part: number; row: number } | null = null;
  readonly bytes: number;

  constructor(private readonly renderer: THREE.WebGPURenderer, readonly block: Block, name: string) {
    const { nx, ny, nz } = block, n = nx * ny * nz * 4; this.bytes = n * 5;
    const make = (part: Picture): THREE.Data3DTexture => {
      const t = part === 'way' ? new THREE.Data3DTexture(new Uint8Array(n), nx, ny, nz) : new THREE.Data3DTexture(new Uint16Array(nx * ny * (nz + 2) * 8), nx, ny, (nz + 2) * 2);
      t.format = THREE.RGBAFormat; t.type = part === 'way' ? THREE.UnsignedByteType : THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.name = `Light • ${name} ${part}`; t.needsUpdate = true;
      return t;
    };
    this.picture = { light: make('light'), way: make('way') };
    for (const p of PICTURES) { renderer.initTexture(this.picture[p]); (this.picture[p].image as { data: unknown }).data = null; }
  }

  take(b: Baked): void {
    this.job = { b, part: 0, row: 0 };
    // until it is all written, only what the old and the new place share may be read
    if (this.low) this.window(this.low.map((v, i) => Math.max(v, b.low[i])) as [number, number, number], this.low.map((v, i) => Math.min(v, b.low[i]) + [this.block.nx, this.block.ny, this.block.nz][i]) as [number, number, number]);
  }
  private window(a: readonly number[], b: readonly number[]): void { const c = this.block.cell; (this.lo.value as THREE.Vector3).set(a[0], a[1], a[2]).multiplyScalar(c); (this.hi.value as THREE.Vector3).set(b[0], b[1], b[2]).multiplyScalar(c); }
  get busy(): boolean { return this.job !== null; }

  /** one slice of the writing; true when a bake is wholly in */
  step(budget = SLICE): boolean {
    const j = this.job; if (!j) return false;
    const { nx, ny, nz } = this.block;
    while (budget > 0) {
      const part = PARTS[j.part], row = nx * ny * (part === 'way' ? 4 : 8), rows = Math.min(nz - j.row, Math.max(1, Math.floor(budget / row)));
      this.write(part, j.b[part], j.row, rows); budget -= rows * row; j.row += rows;
      if (j.row < nz) continue;
      j.row = 0; j.part++;
      if (j.part === PARTS.length) { this.job = null; this.low = j.b.low; this.window(this.low, [this.low[0] + nx, this.low[1] + ny, this.low[2] + nz]); return true; }
    }
    return false;
  }
  private write(part: Part, data: Uint16Array<ArrayBuffer> | Uint8Array<ArrayBuffer>, row: number, rows: number): void {
    const { nz } = this.block; if (part === 'way') { this.put(part, data, row, row, rows); return; }
    const floor = part === 'lamps' ? 0 : nz + 2; this.put(part, data, row, floor + 1 + row, rows);
    if (row === 0) this.put(part, data, 0, floor + nz + 1, 1); if (row + rows === nz) this.put(part, data, nz - 1, floor, 1);
  }
  private put(part: Part, data: Uint16Array<ArrayBuffer> | Uint8Array<ArrayBuffer>, row: number, z: number, rows: number): void {
    const { nx, ny } = this.block, backend = this.renderer.backend as N, held = backend.get(this.picture[picture(part)]), line = nx * (part === 'way' ? 4 : 8);
    if (backend.isWebGPUBackend) { backend.device.queue.writeTexture({ texture: held.texture, origin: { x: 0, y: 0, z } }, data, { offset: row * ny * line, bytesPerRow: line, rowsPerImage: ny }, { width: nx, height: ny, depthOrArrayLayers: rows }); return; }
    const gl = backend.gl as WebGL2RenderingContext; backend.state.bindTexture(gl.TEXTURE_3D, held.textureGPU);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, z, nx, ny, rows, gl.RGBA, part === 'way' ? gl.UNSIGNED_BYTE : gl.HALF_FLOAT, data, row * nx * ny * 4);
    backend.state.unbindTexture();
  }

  /**
   * How far round the eye the grid is read. The grid itself moves in leaps of six cells; this goes with the eye, inside what is
   * written at any time, so that its edge glides. (With the edge tied to the grid, light jumped by half the scale at each leap.)
   */
  private readonly eye = common(new THREE.Vector3()); private readonly half = common(new THREE.Vector3(1, 1, 1)); private wide: number[] | null = null;
  /** only for the check that must fail: the edge then leaps with the grid, as it once did */
  leaps = false;
  follow(eye: THREE.Vector3, dt: number): void {
    if (this.leaps) { (this.eye.value as THREE.Vector3).addVectors(this.lo.value as THREE.Vector3, this.hi.value as THREE.Vector3).multiplyScalar(0.5); (this.half.value as THREE.Vector3).subVectors(this.hi.value as THREE.Vector3, this.lo.value as THREE.Vector3).multiplyScalar(0.5); return; }
    const lo = this.lo.value as THREE.Vector3, hi = this.hi.value as THREE.Vector3, h = this.half.value as THREE.Vector3; (this.eye.value as THREE.Vector3).copy(eye); if (hi.x <= lo.x) return;
    const most = [this.block.nx, this.block.ny, this.block.nz].map((n) => (n / 2 - 7) * this.block.cell), room = (['x', 'y', 'z'] as const).map((a, i) => Math.max(0.1, Math.min(most[i], eye[a] - lo[a] - this.block.cell, hi[a] - eye[a] - this.block.cell)));
    this.wide = this.wide ? this.wide.map((w, i) => Math.min(room[i], w + Math.max(0, room[i] - w) * Math.min(1, dt * 1.5))) : room; h.set(this.wide[0], this.wide[1], this.wide[2]);
  }
  /** TSL: 1 round the eye, 0 at the edge and beyond */
  inside(p: N): N { const d: N = abs(p.sub(this.eye)).div(this.half); return float(1).sub(smoothstep(0.66, 1, max(d.x, max(d.y, d.z)))); }
  /** TSL: one of the pictures at a place */
  at(part: Part, p: N): N {
    const { cell: c, nx, ny, nz } = this.block, q: N = p.div(vec3(nx * c, ny * c, nz * c)); if (part === 'way') return (texture3D(this.picture.way, q) as N).level(0);
    return (texture3D(this.picture.light, vec3(q.xy, fract(q.z).mul(nz).add(part === 'lamps' ? 1 : nz + 3).div((nz + 2) * 2)) as N) as N).level(0);
  }
}

export interface Read { /** light falling on the face from lamps, walls and all */ lamps: N; bounce: N; /** the bounce again, summed over the half of the air the face looks into: `way` is the mean way it comes from, and 1 + 2 cos is that sum when light changes evenly from side to side (within a tenth of the true sum on floors and walls of a sunny street) */ back: N; /** the sky's share, the sun's share, and how open the zenith is */ sky: N; sun: N; zenith: N; way: N }

export class Grids {
  readonly fine: Grid; readonly coarse: Grid;
  constructor(renderer: THREE.WebGPURenderer, fine = FINE, coarse = COARSE) { this.fine = new Grid(renderer, fine, 'fine'); this.coarse = new Grid(renderer, coarse, 'coarse'); }
  get bytes(): number { return this.fine.bytes + this.coarse.bytes; }

  /** the sun's thrown light is laid in this many times over (hours.ts `lift`); air shows it once */
  readonly lift = common(1);
  /**
   * TSL: everything the grids know at a place, as [lamps + sun, bounce + sky, way + zenith]. With a normal the place is read a
   * step off the face, so that a wall never reads its own inside.
   */
  both(p: N, n?: N, off = 0.8): { a: N; b: N; c: N } {
    const a: N = vec3(0).toVar(), s: N = float(0).toVar(), b: N = vec3(0).toVar(), sky: N = float(0).toVar(), c: N = vec3(0.5).toVar(), z: N = float(0).toVar();
    const f = this.fine, g = this.coarse, step = (q: Grid): N => (n ? p.add(n.mul(q.block.cell * off)) : p), k: N = f.inside(p).toVar();
    const add = (q: Grid, w: N): void => { const at: N = step(q).toVar(), A: N = q.at('lamps', at).toVar(), B: N = q.at('bounce', at).toVar(), C: N = q.at('way', at).toVar(); a.addAssign(A.rgb.mul(w)); s.addAssign(A.a.mul(w)); b.addAssign(B.rgb.mul(w)); sky.addAssign(B.a.mul(w)); c.addAssign(C.rgb.sub(0.5).mul(w)); z.addAssign(C.a.mul(w)); };
    If(k.greaterThan(0.002) as never, () => add(f, k));
    If(k.lessThan(0.998) as never, () => add(g, float(1).sub(k)));
    return { a: Object.assign(a, { share: s }), b: Object.assign(b, { share: sky }), c: Object.assign(c, { share: z }) };
  }

  /** TSL: the same on a face. Faces turned from the light go dark. */
  read(p: N, n: N): Read {
    const { a, b, c } = this.both(p, n), way: N = c.mul(2).sub(2 * 0.5).toVar(), len: N = clamp(length(way), 1e-3, 1);
    const facing: N = max(dot(n, way.div(len)).mul(0.75).add(0.25), 0), shape: N = mix(float(0.55), facing.mul(1.3).add(0.06), len);
    return { lamps: a.mul(shape), bounce: b.mul(mix(float(1), shape, 0.7)), back: b.mul(max(dot(n, way).mul(2).add(1), 0)), sky: b.share, sun: a.share, zenith: c.share, way };
  }
  /** TSL: light in the open air at a place, from all sides (for haze, steam and rain) */
  air(p: N): { light: N; sky: N; sun: N; zenith: N } { const { a, b, c } = this.both(p); return { light: a.add(b.div(this.lift)), sky: b.share, sun: a.share, zenith: c.share }; }
}
void Fn; void min;
