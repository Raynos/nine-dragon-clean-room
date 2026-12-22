// The light a screen throws (row R7): one to four of the city's 128 real lamps in front of it, each with the colour of its own
// part of the picture, so the wet street under a screen changes with the show. No draws. About 0.02 ms a frame.
import * as THREE from 'three/webgpu';
import type { Source } from '../look/light/light';
import { COLUMNS } from './channel';
import { cropOf, frameOf, shineOf, type Screen, type Screens } from './screens';

/** what a picture gives on average: a warm man in a dark blue room (linear). The grids are baked with this */
export const USUAL = [0.105, 0.075, 0.058] as const;
/** smaller ones throw no light worth a lamp, m */
const LEAST = 0.5;
/** The picture of a screen is held down so that one can see it, as every window's and tube's is. Its light on the street is not: this many times what the shown brightness would give. By eye, beside the shops' lamps */
const THROW = 3.5;
export interface Beam { /** which screen of the list */ screen: number; /** the columns of the picture it shows */ from: number; to: number; /** candela for a picture that is all white */ power: number }

/** The lamps of these screens, for the list of CityLight, and what each one follows. */
export function lampsOf(list: readonly Screen[]): { sources: Source[]; beams: Beam[] } {
  const sources: Source[] = [], beams: Beam[] = [], v = new THREE.Vector3();
  list.forEach((s, i) => {
    if (s.wide < LEAST) return;
    const n = s.wide < 2 ? 1 : s.wide < 6 ? 2 : 4, m = frameOf(s), out = 0.3 + Math.min(1.6, s.wide * 0.16), [crop] = cropOf(s.wide, s.tall), k = s.tint ?? [1, 1, 1], power = (THROW * shineOf(s) * s.wide * s.tall) / n;
    for (let q = 0; q < n; q++) {
      v.set(((q + 0.5) / n - 0.5) * s.wide, 0, out).applyMatrix4(m);
      const at = (x: number): number => (0.5 + (x / n - 0.5) * crop) * COLUMNS;
      sources.push({ at: [v.x, v.y, v.z], colour: [USUAL[0] * k[0], USUAL[1] * k[1], USUAL[2] * k[2]], power, reach: 4.5 + Math.min(20, s.wide * 1.5), circuit: s.circuit }); beams.push({ screen: i, from: at(q), to: at(q + 1), power });
    }
  });
  return { sources, beams };
}

/** the mean of the picture's columns `from` to `to`, whole and part ones */
export function mean(light: Float32Array, from: number, to: number, out: [number, number, number]): void {
  out[0] = out[1] = out[2] = 0; let all = 0;
  for (let c = Math.max(0, Math.floor(from)); c < Math.min(COLUMNS, Math.ceil(to)); c++) { const w = Math.min(to, c + 1) - Math.max(from, c); if (w <= 0) continue; all += w; for (let k = 0; k < 3; k++) out[k] += light[c * 3 + k] * w; }
  if (all) for (let k = 0; k < 3; k++) out[k] /= all;
}

/** Hands every beam its colour of this moment. `tint` is the near lamps' (src/look/light/near.ts); `first` is where the screens' lamps begin in the city's list. */
export function burn(screens: Screens, beams: readonly Beam[], light: Float32Array, first: number, tint: (lamp: number, r: number, g: number, b: number) => void): void {
  const c: [number, number, number] = [0, 0, 0];
  beams.forEach((b, i) => { const s = screens.list[b.screen], on = screens.level(b.screen) * b.power, k = s.tint ?? [1, 1, 1]; mean(light, b.from, b.to, c); tint(first + i, c[0] * k[0] * on, c[1] * k[1] * on, c[2] * k[2] * on); });
}
