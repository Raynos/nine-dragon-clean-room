import type { Offshore } from '../ferry';
import { hourAt } from '../hours';

// Walk a narrow map from the sun towards the opposite horizon. In
// light space, a roof casts a horizontal shadow to the end of its lane.
// Reproject that line at each building to find its first sunlit floor.
const times = [6.3, 7.9, 9.5, 11, 12.5, 14.35, 16.2, 18.5];
export const sampleSuns = times.map(at => {
  const sun = hourAt(at), a = sun.bearing * Math.PI / 180;
  const x = Math.sin(a), z = -Math.cos(a);
  return { x, z, azimuth: Math.PI - a, slope: Math.tan(sun.height * Math.PI / 180) };
});

// The bank ends at 2,610 metres. A lane is 4 m across and a depth
// slice is 2 m thick. Query a whole slice before adding it so that
// a tower and its own roof see the same light.
const CELLS = 1400, METRES = 4;
export function terraces(lots: readonly Offshore[]) {
  const east = new Uint8Array(lots.length * 4), west = new Uint8Array(lots.length * 4);
  const u = new Float32Array(lots.length), v = new Float32Array(lots.length);
  for (let i = 0; i < lots.length; i++) {
    u[i] = Math.cos(lots[i]!.turn);
    v[i] = Math.sin(lots[i]!.turn);
  }
  const front = new Int32Array(CELLS * 2), next = new Int32Array(lots.length);
  const rise = new Float32Array(CELLS);
  for (let k = 0; k < sampleSuns.length; k++) {
    const { x, z, slope } = sampleSuns[k]!;
    const out = k < 4 ? east : west;
    front.fill(-1); rise.fill(-Infinity);
    for (let j = lots.length - 1; j >= 0; j--) {
      const p = lots[j]!;
      if (p.velocity || (p.part ?? 0) < -1 || p.pier < -1) continue;
      const row = CELLS + Math.floor((x * p.x + z * p.z) / 2);
      next[j] = front[row]!;
      front[row] = j;
    }
    for (let r = front.length - 1; r >= 0; r--) {
      if (front[r] < 0) continue;
      const height = slope * 2 * (r - CELLS + .5);
      for (let i = front[r]; i !== -1; i = next[i]) {
        const b = lots[i]!;
        const lane = CELLS / 2 + Math.round((x * b.z - z * b.x) / METRES);
        const shade = rise[lane]! + height;
        if (shade > 0) out[i * 4 + (k & 3)] = Math.min(255, Math.round(shade / 2));
      }
      for (let i = front[r]; i !== -1; i = next[i]) {
        const b = lots[i]!;
        const lane = CELLS / 2 + (x * b.z - z * b.x) / METRES;
        const half = (.5 / METRES) * (b.wide * Math.abs(x * u[i]! + z * v[i]!) + b.deep * Math.abs(x * v[i]! - z * u[i]!));
        const top = b.base + b.high - height;
        for (let j = Math.ceil(lane - half); j <= lane + half; j++) if (top > rise[j]!) rise[j] = top;
      }
    }
  }
  return [east, west] as const;
}
