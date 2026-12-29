// The power of each district (row L7): one number, 0 to 1, that every lamp, sign, window and patch of haze hangs on.
//
// A district is a list of streets, and a street is a circuit: what a lamp names. Switched off, its streets drop out one after
// another over six seconds, each with a stutter. What is drawn asks a coarse picture of the city how much power there is at a
// place, so nothing on a mesh has to know its street, and a change writes only the cells of that street.
import * as THREE from 'three/webgpu';
import { texture3D } from 'three/tsl';
import { vec3 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** a street: its circuit's number, and the space whose lamps hang on it, m */
export interface Street { circuit: number; lo: readonly [number, number, number]; hi: readonly [number, number, number] }
export interface District { id: string; streets: readonly Street[]; /** a circuit the other way round: its candles, out as long as there is power */ candles?: number }
/** s after the last street has gone: people find their matches */
export const MATCHES = 1.4;
/** seconds from the first street to the last */
export const FALL = 6;
const CELL = 5.4, SIDE = 96, HALF = (SIDE * CELL) / 2;
/** seconds one street takes to go, and to come back */
const GO = 0.45;

/** One street's power, `t` seconds after its switch was thrown: it dips, catches, and is gone. */
export function dying(t: number): number { if (t <= 0) return 1; if (t >= GO) return 0; const k = t / GO; return k < 0.18 ? 1 - k / 0.18 * 0.85 : k < 0.3 ? 0.15 : k < 0.45 ? 0.7 : k < 0.6 ? 0.1 : k < 0.72 ? 0.4 : 0.4 * (1 - (k - 0.72) / 0.28); }

/**
 * How firmly the camera's eye is held (dark.ts `hold`): wholly while streets go out or come back, and for as long as he stands in
 * a street without power, or the eye would open and give the light back. In a lit street it is let go in four seconds.
 */
export function held(was: number, busy: boolean, here: number, dt: number): number { return busy ? 1 : here < 0.5 ? was : Math.max(0, was - dt / 4); }

export class Power {
  /** by circuit */
  private levels: Float32Array;
  get now(): Float32Array { return this.levels; }
  readonly picture: THREE.Data3DTexture;
  private readonly data: Uint8Array;
  private readonly cells = new Map<number, Uint32Array>();
  private readonly jobs: { circuit: number; at: number; to: 0 | 1 }[] = [];
  private time = 0;
  /** streets that changed since somebody last looked */
  changed = false;
  constructor(private readonly renderer: THREE.WebGPURenderer | null, readonly districts: readonly District[], private readonly grew?: (levels: Float32Array) => void) {
    const all = districts.flatMap((d) => d.streets);
    this.levels = new Float32Array(Math.max(256, ...all.map(s => s.circuit + 1), ...districts.map(d => (d.candles ?? 0) + 1))).fill(1);
    this.now.fill(0, 240, 256); // (hand lamps: hands.ts)
    for (const d of districts) if (d.candles) this.now[d.candles] = 0;
    this.data = new Uint8Array(SIDE ** 3).fill(255);
    for (const s of all) this.lays(s);
    const t = this.picture = new THREE.Data3DTexture(this.data as Uint8Array<ArrayBuffer>, SIDE, SIDE, SIDE); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.name = 'Light • power'; t.needsUpdate = true;
    renderer?.initTexture(t);
  }
  private lays(s: Street): void { const at = (v: number): number => Math.min(SIDE - 1, Math.max(0, Math.floor((v + HALF) / CELL))); const list: number[] = []; for (let k = at(s.lo[2]); k <= at(s.hi[2]); k++) for (let j = at(s.lo[1]); j <= at(s.hi[1]); j++) for (let i = at(s.lo[0]); i <= at(s.hi[0]); i++) list.push((k * SIDE + j) * SIDE + i); this.cells.set(s.circuit, Uint32Array.from(list)); }
  private readonly come: District[] = [];
  serves(circuit: number): boolean { return this.cells.has(circuit); }
  /** a district whose look has come into the city, with full power; and gone again */
  joins(d: District): void {
    this.leaves(d.id);
    // Only near lights and the bake worker read circuit numbers. The 3D
    // texture still has one byte per cell, independent of district count.
    const last = Math.max(d.candles ?? 0, ...d.streets.map(s => s.circuit));
    if (last >= this.levels.length) {
      const levels = new Float32Array(last + 1).fill(1);
      levels.set(this.levels);
      this.levels = levels;
      this.grew?.(levels);
    }
    this.come.push(d);
    for (const s of d.streets) { this.now[s.circuit] = 1; this.lays(s); }
    if (d.candles) this.now[d.candles] = 0;
  }
  leaves(id: string): void { const i = this.come.findIndex((d) => d.id === id); if (i < 0) return; const { candles, streets } = this.come.splice(i, 1)[0]!; if (candles) { this.off(candles); this.now[candles] = 0; } for (const { circuit } of streets) { this.off(circuit); if (this.now[circuit] < 1) { this.now[circuit] = 1; this.write(circuit, 1); this.changed = true; } this.cells.delete(circuit); } }
  private named(id: string): District | undefined { return this.districts.find((q) => q.id === id) ?? this.come.find((q) => q.id === id); }
  /** Throw a district's switch. Its streets go in a steady order, each district its own. */
  turn(id: string, on: boolean, seconds = FALL): void {
    const d = this.named(id); if (!d) throw new Error(`no district ${id}`);
    const n = d.streets.length, last = Math.max(0, seconds - GO);
    d.streets.forEach((s, i) => { this.off(s.circuit); this.jobs.push({ circuit: s.circuit, at: this.time + (n > 1 ? (i / (n - 1)) * last : 0), to: on ? 1 : 0 }); });
    // (they count as part of the cut: the wide light is made anew once, when they burn, and not twice)
    if (d.candles) { this.off(d.candles); if (!on || this.now[d.candles] > 0) this.jobs.push({ circuit: d.candles, at: this.time + (on ? 0 : seconds + MATCHES), to: on ? 0 : 1 }); }
  }
  private off(circuit: number): void { for (let j = this.jobs.length - 1; j >= 0; j--) if (this.jobs[j].circuit === circuit) this.jobs.splice(j, 1); }
  /** the mean of a district, 0 to 1 */
  of(id: string): number { const d = this.named(id)!; return d.streets.reduce((n, s) => n + this.now[s.circuit], 0) / d.streets.length; }
  /** how far a district's candles burn, 0 to 1 */
  candles(id: string): number { return this.now[this.named(id)?.candles ?? -1] ?? 0; }
  /** how much power there is at a place, 0 to 1 */
  here(p: { x: number; y: number; z: number }): number { const at = (v: number): number => Math.min(SIDE - 1, Math.max(0, Math.floor((v + HALF) / CELL))); return this.data[(at(p.z) * SIDE + at(p.y)) * SIDE + at(p.x)] / 255; }
  /** is any street without its full power? */
  get dark(): boolean { return this.jobs.length > 0 || [...this.districts, ...this.come].some((d) => d.streets.some((s) => this.now[s.circuit] < 1)); }
  get busy(): boolean { return this.jobs.length > 0; }
  tick(dt: number): void {
    this.time += dt;
    for (let i = this.jobs.length - 1; i >= 0; i--) { const j = this.jobs[i], t = this.time - j.at; if (t < 0) continue; const v = j.to ? 1 - dying(t) : dying(t); if (t >= GO) this.jobs.splice(i, 1); if (v !== this.now[j.circuit]) { this.now[j.circuit] = v; this.write(j.circuit, v); this.changed = true; } }
  }
  private write(circuit: number, v: number): void {
    const list = this.cells.get(circuit); if (!list) return; const byte = Math.round(v * 255); let lo = SIDE, hi = -1;
    for (const c of list) { this.data[c] = byte; const k = Math.floor(c / (SIDE * SIDE)); if (k < lo) lo = k; if (k > hi) hi = k; }
    if (hi < 0 || !this.renderer) return;
    const backend = this.renderer.backend as N, held = backend.get(this.picture);
    if (backend.isWebGPUBackend) backend.device.queue.writeTexture({ texture: held.texture, origin: { x: 0, y: 0, z: lo } }, this.data, { offset: lo * SIDE * SIDE, bytesPerRow: SIDE, rowsPerImage: SIDE }, { width: SIDE, height: SIDE, depthOrArrayLayers: hi - lo + 1 });
    else this.picture.needsUpdate = true;
  }
  /** TSL: how much power there is at a place */
  at(p: N): N { return (texture3D(this.picture, p.add(HALF).div(vec3(HALF * 2)) as N) as N).level(0).r; }
}
