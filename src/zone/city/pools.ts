// Pools of light in the plain city. Its lamps are baked into one field of 4 m cells (tools/city-light.ts), which knows that a lamp is near and not where: a stair under one was
// evenly yellow. So lamps that stand still can have a field of their own as well, of 1 m cells and only round them: which way their light comes there, and how strongly. A clear pool
// under each, steps that are light on top and dark in front, and the dark between.
//
//   day.pools = new Pools([{ lamps }, { lamps, box }]);   one entry a place; `box` cuts it off (else it is as large as its lamps reach). Before the city's look is made
//   pools.follow(feet) once a picture;   TSL: pools.falls(p, n), what they throw on a face there (pages/city/day.ts adds it)
//
// The LOADED nearest are on the graphics chip, 8 bytes a cell, and nothing stays on the page's side. A field is worked out when he comes near (5 ms for the 38 lamps of the main tower's
// stairs) and is in no file. A dot in its box costs one read, any other one comparison. The lamps throw no shade: each ends at its `reach`, and its cap lets nothing up.
// One field has ONE colour, its lamps' mean by their power: lamps of other colours are a place of their own.
import * as THREE from 'three/webgpu';
import { Fn, If } from 'three/tsl';
import { common } from '../../look/common';
import { clamp, dot, max, min, texture3D, vec3 } from '../../look/tsl';
import type { Lamp } from '../../look/parts/shape';
import { halfFloats } from '../../render/half-floats';
import type { Box } from './district';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
type V3 = readonly [number, number, number]; type At = { x: number; y: number; z: number };
export interface Place { lamps: readonly Pick<Lamp, 'at' | 'reach' | 'power' | 'colour'>[]; box?: Box }
const /** m from one place of the field to the next */ CELL = 1, /** no nearer does a lamp grow brighter (m²), as in near.ts */ CLOSE = 1.3, /** fields at a time, and over how many m the last one fades before another takes its place */ LOADED = 2, FADE = 6;
const axis = <T>(f: (a: 0 | 1 | 2) => T): [T, T, T] => [f(0), f(1), f(2)];

/** what a lamp of strength 1 throws at `p`, as an arrow to the lamp: a face that looks along `n` gets the part of it that lies along `n` */
export function throws({ at, reach }: Pick<Lamp, 'at' | 'reach'>, p: V3): V3 {
  const x = at[0] - p[0], y = at[1] - p[1], z = at[2] - p[2], dd = x * x + y * y + z * z, w = dd / (reach * reach); if (w >= 1) return [0, 0, 0];
  const t = Math.min(1, Math.max(0, (y + 0.5) / 0.6)), k = ((1 - w * w) ** 2 / Math.max(dd, CLOSE) / Math.max(Math.sqrt(dd), 1e-3)) * t * t * (3 - 2 * t); return [x * k, y * k, z * k];
}
export const boxOf = ({ lamps, box }: Place): Box => box ?? (([min, max]) => ({ min: { x: min![0], y: min![1], z: min![2] }, max: { x: max![0], y: max![1], z: max![2] } }))([axis((a) => Math.min(...lamps.map((l) => l.at[a] - l.reach))), axis((a) => Math.max(...lamps.map((l) => l.at[a] + l.reach)))]);
/** all lamps of a place together: at each step of the grid one arrow, x, y, z and a 0 */
export function fieldOf(place: Place, cell = CELL): { low: V3; n: V3; colour: V3; arrows: Float32Array } {
  const { lamps } = place, box = boxOf(place), low: V3 = [box.min.x, box.min.y, box.min.z], high: V3 = [box.max.x, box.max.y, box.max.z], n = axis((a) => Math.ceil((high[a] - low[a]) / cell) + 1), arrows = new Float32Array(n[0] * n[1] * n[2] * 4);
  const all = lamps.reduce((s, l) => s + l.power, 0) || 1, mean = axis((a) => lamps.reduce((s, l) => s + l.colour[a] * l.power, 0) / all);
  for (const l of lamps) {
    const from = axis((a) => Math.max(0, Math.floor((l.at[a] - l.reach - low[a]) / cell))), to = axis((a) => Math.min(n[a] - 1, Math.ceil((l.at[a] + l.reach - low[a]) / cell)));
    for (let z = from[2]; z <= to[2]; z++) for (let y = from[1]; y <= to[1]; y++) for (let x = from[0]; x <= to[0]; x++) { const o = ((z * n[1] + y) * n[0] + x) * 4; throws(l, [low[0] + x * cell, low[1] + y * cell, low[2] + z * cell]).forEach((v, a) => { arrows[o + a]! += v * l.power; }); }
  }
  return { low, n, colour: mean, arrows };
}
const away = (p: At, { min, max }: Box): number => Math.hypot(...(['x', 'y', 'z'] as const).map((a) => Math.max(min[a] - p[a], 0, p[a] - max[a])));
/** which are there, by how far each is (m), and how much of each (0 to 1): the last one is gone when another takes its place, so that none pops */
export function nearest(far: readonly number[], most = LOADED): { place: number; on: number }[] {
  const all = far.map((d, place) => ({ place, d })).sort((a, b) => a.d - b.d), end = all[most]?.d ?? Infinity;
  return all.slice(0, most).map(({ place, d }) => ({ place, on: Math.min(1, (end - d) / FADE) }));
}
interface Slot { place: number; picture: THREE.Data3DTexture; node: N; low: N; size: N; light: N }
const EMPTY = (): THREE.Data3DTexture => { const t = new THREE.Data3DTexture(new Uint16Array(4), 1, 1, 1); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };

export class Pools {
  /** all of them, times this: for a page to try it. 0: nothing is read */ readonly much: N = common(1.8);
  private readonly slots: Slot[]; private readonly boxes: Box[]; private readonly was = new THREE.Vector3(1e9, 0, 0);
  constructor(private readonly places: readonly Place[]) {
    this.boxes = places.map(boxOf);
    this.slots = Array.from({ length: Math.min(LOADED, places.length) }, () => { const picture = EMPTY(); return { place: -1, picture, node: texture3D(picture), low: common(new THREE.Vector3(1e9, 1e9, 1e9)), size: common(new THREE.Vector3(1, 1, 1)), light: common(new THREE.Vector3()) }; });
  }
  /** once a picture */
  follow(feet: At): void {
    if (this.was.distanceToSquared(feet as THREE.Vector3) < 0.04) return; this.was.set(feet.x, feet.y, feet.z);
    const now = nearest(this.boxes.map((b) => away(feet, b))); for (const s of this.slots) if (!now.some((q) => q.place === s.place)) s.place = -1;
    for (const { place, on } of now) {
      let s = this.slots.find((q) => q.place === place); if (!s) { s = this.slots.find((q) => q.place < 0)!; this.loads(s, place); }
      const { colour } = s.picture.userData as { colour: V3 }; (s.light.value as THREE.Vector3).set(...colour).multiplyScalar(on);
    }
  }
  private loads(s: Slot, place: number): void {
    const { low, n, colour, arrows } = fieldOf(this.places[place]!), t = new THREE.Data3DTexture(halfFloats(arrows), ...n); t.name = 'City • pools under the lamps'; t.userData.colour = colour;
    t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    // (once it is on the chip the page needs no copy: on a phone memory is what ends the page)
    t.onUpdate = () => { queueMicrotask(() => { (t.image as { data: unknown }).data = null; }); };
    s.picture.dispose(); s.place = place; s.picture = s.node.value = t; (s.low.value as THREE.Vector3).set(...low); (s.size.value as THREE.Vector3).set(...n).multiplyScalar(CELL);
  }
  readonly falls = (p: N, n: N): N => Fn(() => {
    const sum: N = vec3(0).toVar();
    for (const s of this.slots) {
      const at: N = p.sub(s.low).add(CELL / 2).div(s.size).toVar(), off: N = at.sub(clamp(at, 0, 1)).toVar();
      If(dot(off, off).equal(0).and(this.much.greaterThan(0)), () => {
        // (a field that is cut off by its box, or one that reaches farther than its lamps, ends softly and not in a line)
        const edge: N = min(at, at.oneMinus()).mul(s.size).toVar(), ends: N = min(edge.x, min(edge.y, edge.z)).clamp(0, 1);
        sum.addAssign(s.light.mul(max(dot(n, s.node.sample(at).level(0).xyz), 0)).mul(ends));
      });
    }
    return sum.mul(this.much);
  })();
  dispose(): void { for (const s of this.slots) s.picture.dispose(); }
}
