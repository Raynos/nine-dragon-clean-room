// The drawn paving lies on the floor he walks on, all over the city: he neither wades in it nor falls through it.
import { beforeAll, expect, it } from 'vitest';
import { cityBody, here } from './city-body';

let city: Awaited<ReturnType<typeof cityBody>>;
beforeAll(async () => { if (here) city = await cityBody(); }, 300_000);

/** m2 of paving that may lie off its floor, by district: hairlines between two floors, and what is still to be mended. No new one, and none of these larger */
const SEAMS: Readonly<Record<string, number>> = {
  // kerbs and the low cheek walls of steps, a hand wide: he steps over them, not on to them
  'four-towers': 70, 'west-market': 45, 'porters-row': 42, 'station-road-north': 71, 'round-hall': 26, 'radio-lane': 18, 'kite-fall': 21, 'dam-gardens': 13, 'lantern-terrace': 10,
  // the edges of the board walks, seen from the roof under them
  'kite-roofs': 79, 'kite-makers': 10, 'engine-row-last': 40,
  // drawn out over an edge behind a railing or a wall, where he does not come on foot
  'swallow-walk': 15, 'mask-yard': 12, foundry: 11, 'new-tower': 11,
  // still to be looked at: along its edges over the drop, a strip here and there
  'red-door': 101,
  // still to be mended: the end of a chalk line of its court hangs over the landing
  'goodnight-bridge-end': 22,
};
const SMALL = 5;
it.skipIf(!here)('the paving lies on the floor under his feet: he neither wades in it nor falls through it', { timeout: 300_000 }, () => {
  const { place: { phys }, laid } = city, off: Record<string, { m2: number; most: number; at: string }> = {};
  for (const { id, at, wet } of laid) {
    const seen = new Set<string>();
    wet?.each?.((a, b, c) => {
      const ux = b[0]! - a[0]!, uy = b[1]! - a[1]!, uz = b[2]! - a[2]!, vx = c[0]! - a[0]!, vy = c[1]! - a[1]!, vz = c[2]! - a[2]!, ny = uz * vx - ux * vz, l = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx);
      if (l < 1e-6 || Math.abs(ny) / l < .94) return; /* (no floor: a kerb's side, a wall) */
      const n = Math.min(60, Math.ceil(Math.max(Math.hypot(ux, uz), Math.hypot(vx, vz), Math.hypot(ux - vx, uz - vz)) / .5));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
        const u = (i + .33) / (n + 1), v = (j + .33) / (n + 1), x = at.x + a[0]! + ux * u + vx * v, y = at.y + a[1]! + uy * u + vy * v, z = at.z + a[2]! + uz * u + vz * v, key = `${Math.round(x)} ${Math.round(y * 2)} ${Math.round(z)}`;
        if (seen.has(key)) continue; seen.add(key);
        if (phys.cast(x, y + 1.1, z, 0, -1, 0, 1.06)) continue; /* (something stands or lies on it there) */
        const under = phys.cast(x, y + .04, z, 0, -1, 0, 2.5), by = under ? under.t - .04 : 2.5; if (by <= .055) continue;
        const d = off[id] ??= { m2: 0, most: 0, at: '' }; d.m2++; if (by > d.most) { d.most = by; d.at = [x, y, z].map((q) => q.toFixed(1)).join(' '); }
      }
    });
  }
  expect(Object.entries(off).filter(([id, d]) => d.m2 > (SEAMS[id] ?? SMALL)).map(([id, d]) => `${id}: ${d.m2} m2 over the floor, by up to ${d.most.toFixed(2)} m at ${d.at}`)).toEqual([]);
});

