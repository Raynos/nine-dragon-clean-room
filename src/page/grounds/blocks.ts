// The engine study's other test block (docs/research/v2-for-real/sketch/engine/far.ts): 512 m of plain towers on a 32 m grid with
// streets at ten heights between them. Not the city, and nothing like it: only as large, to load, to see and to
// fall through. A load test and no place: its streets hang between the towers and touch none, and nobody is to mend that.
import type { Solid } from '../../core/place';
import type { Built, Ground } from '../ground';

const SIZE = 512, STEP = 32, LEVELS = 10, COVER = 0.45, GAP = 50;
export interface Block { solids: Solid[]; towers: number }
export function blocks(size = SIZE): Block {
  let seed = 7; const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const solids: Solid[] = [], n = SIZE / STEP, inside = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z)) <= size / 2;
  let towers = 0;
  const put = (x: number, y: number, z: number, hx: number, hy: number, hz: number, tone: Solid['tone'], of?: string) => { if (inside(x, z)) solids.push({ x, y, z, hx, hy, hz, tone, ...(of ? { of } : {}) }); };
  put(0, -0.2, 0, size / 2, 0.2, size / 2, 'floor');
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
    const x = -SIZE / 2 + (i + 0.5) * STEP, z = -SIZE / 2 + (k + 0.5) * STEP, tall = Math.min(LEVELS, 2 + Math.floor(rnd() * LEVELS * 1.15)), w = 9 + rnd() * 2.5, d = 9 + rnd() * 2.5, of = `tower ${i} ${k}`;
    towers++;
    for (let s = 0; s < tall; s++) {
      const thin = 1 - 0.25 * rnd(), y = s * GAP;
      put(x, y + GAP / 2, z, w * thin, GAP / 2, d * thin, 'wall', of);
      // ledges, a storey apart: about as many solids as a real house front has
      for (let f = 1; f < GAP / 5; f++) for (const [dx, dz, hx, hz] of [[0, 1, 1, 0], [0, -1, 1, 0], [1, 0, 0, 1], [-1, 0, 0, 1]]) put(x + dx * (w * thin + 0.3), y + f * 5, z + dz * (d * thin + 0.3), hx ? w * thin : 0.3, 0.15, hz ? d * thin : 0.3, 'pass', of);
    }
    for (let s = 1; s < LEVELS; s++) for (const [dx, dz, hx, hz] of [[STEP / 2, 0, 5, STEP / 2], [0, STEP / 2, STEP / 2, 5]]) if (rnd() < COVER) {
      put(x + dx, s * GAP - 0.3, z + dz, hx, 0.3, hz, 'floor');
      for (const side of [-1, 1]) for (let p = -3; p <= 3; p += 2) put(x + dx + (dx ? side * (hx - 0.1) : p * 4), s * GAP + 0.5, z + dz + (dz ? side * (hz - 0.1) : p * 4), 0.1, 0.5, 0.1, 'fail');
    }
  }
  return { solids, towers };
}
const make = (): Built => {
  // one lane with no decks in it from top to bottom, to fall down, and a deck at each start, whatever the dice said
  const solids = blocks().solids.filter((b) => b.of || b.y < 1 || Math.abs(b.x) > 6 || b.z < 0 || b.z > 32), at = (y: number) => ({ x: 0, y: y + 0.05, z: 0 });
  for (const s of [5, 9]) solids.push({ x: 0, y: s * GAP - 0.2, z: 0, hx: 4, hy: 0.2, hz: 4, tone: 'floor' });
  return { geo: { solids, anchors: [], updrafts: [], labels: [], spawn: at(0) }, stations: [{ id: 'low', name: 'On the ground', at: at(0), facing: 0 }, { id: 'mid', name: 'Half way up', at: at(5 * GAP), facing: 0 }, { id: 'top', name: 'High up', at: at(9 * GAP), facing: 0 }] };
};
export const grounds: Ground[] = [{ id: 'blocks', name: 'Load test: 512 m of towers, not a place', load: true, make }];
