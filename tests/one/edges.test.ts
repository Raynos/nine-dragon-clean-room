// Can he fall out of a place? In every place of missions 2 to 6 he runs and jumps off from each of its marks in eight directions. Wherever he goes down
// he must be on his feet again a few seconds later, whether something catches him there or the way back does, and not at the bottom of a pit. TELL=1 prints every fall.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Mission, Playing } from '../../pages/one/types';
import { Desk, pageFor } from './desk';

vi.mock('../../src/crowd/view', () => ({ CrowdView: class { group = new THREE.Group(); async make(): Promise<void> {} drew: unknown[] = []; draw(): void {} } }));
vi.mock('../../src/one/m2/crowd', () => ({ platformCrowd: async () => ({ stop() {} }) }));
vi.mock('../../src/one/m2/prints', () => ({ signs: async () => [] }));
vi.mock('../../src/one/m2/heads', () => ({ head: async () => {} }));
vi.mock('../../src/faces/worn', () => ({ Worn: { on: async () => null } }));

const ALL: Record<string, () => Promise<{ mission: Mission }>> = { m2: () => import('../../src/one/m2-play'), m3: () => import('../../src/one/m3'), m4: () => import('../../src/one/m4'), m5: () => import('../../src/one/m5-play'), m6: () => import('../../src/one/m6') };
/** marks inside a shop's body, where somebody else stands behind the counter and he never can */
const OTHERS = new Set(['cook']);
const FREE = { hands: 'all', tick: () => 'on', stop() {} } as unknown as Playing, HELD = ['hang', 'climb', 'mantle', 'swim'], SECS = 7, TICK = 1 / 60;
for (const id of Object.keys(ALL)) it(`${id}: nobody falls out of it`, { timeout: 300_000 }, async () => {
  pageFor(id);
  const { mission } = await ALL[id](), out: string[] = [];
  // (the train is a game of its own, and the market is mission 1's)
  for (const [place, is] of Object.entries(mission.places)) if ('build' in is && place !== 'market') {
    const d = new Desk(mission), g = await d.opens(place), marks = Object.entries(g.marks), seen = new Set<string>(), lowest = Math.min(...marks.map(([, m]) => m.at.y)), fell: string[] = [];
    for (const [name, m] of marks) {
      if (OTHERS.has(name)) continue;
      const cell = `${Math.round(m.at.x / 3)},${Math.round(m.at.y / 3)},${Math.round(m.at.z / 3)}`; if (seen.has(cell)) continue; seen.add(cell);
      for (let k = 0; k < 8; k++) {
        g.clean(); g.put(name); const yaw = (k * Math.PI) / 4; let low = g.hero.pos.y, air = 0;
        for (let i = 0; i < SECS / TICK; i++) { d.t += TICK; d.hand.now = d.t; g.cam.yaw = yaw; g.cam.pitch = -0.1; d.hand.move.x = 0; d.hand.move.y = i < (SECS - 3) / TICK ? 1 : 0; if (i % 45 === 30 && i < (SECS - 3) / TICK) d.hand.tap('jump'); g.tick(FREE, false); low = Math.min(low, g.hero.pos.y); air = g.hero.grounded || g.hero.dead || HELD.includes(g.hero.st) ? 0 : air + TICK; }
        const p = g.hero.pos; if (air > 2.5 || (g.hero.grounded && p.y < lowest - 3)) fell.push(`${name} ${k * 45}: ${[p.x, p.y, p.z].map((v) => v.toFixed(0))}`); else if (process.env.TELL && low < m.at.y - 3) console.log(`${id} ${place} from ${name} ${k * 45}: down ${(m.at.y - low).toFixed(0)} m, now at ${[p.x, p.y, p.z].map((v) => v.toFixed(0))}`);
      }
    }
    if (fell.length) out.push(`${place}: ${fell.join('; ')}`); g.stop();
  }
  expect(out).toEqual([]);
});
