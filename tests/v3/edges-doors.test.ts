// Two-sided drop/re-entry at the station and both ends of the New Tower.
// A jump into the lintel can leave him hanging. Drop from it with the pad,
// go back to the launch and try the opening on foot, all in the same world.
import { existsSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { EAST, SHUT } from '../../src/districts/new-tower/foot';
import { film, loadCity } from '../../tools/v3/edges-city';
import { Walk, at, show } from '../../tools/v3/edges-walk';

const doors = [
  ['station', [-64, 7.2, -58.95], 0, 1],
  ['tower west', [SHUT.x, 250, SHUT.z], 1, 0],
  ['tower east', [EAST.x, 250, EAST.z], 1, 0],
] as const;

describe.skipIf(!process.env.CITY && !existsSync(film))('the M12 and M18 doors', () => {
  for (const open of [false, true]) test(open ? 'after opening' : 'before opening', async () => {
    const city = await loadCity(() => open);
    for (const [name, gate, dx, dz] of doors) {
      const s = await city(at(gate));
      try {
        for (const side of [-1, 1]) {
          const [x, y, z] = gate, ux = dx * side, uz = dz * side;
          const origin = { x: x - ux * 3.8, y: y + .08, z: z - uz * 3.8 };
          const w = new Walk(s, origin);
          try {
            w.stand();
            expect(w.h.grounded).toBe(true);
            let high = w.pos.y;
            for (let n = 0; n < 100 && w.safe; n++) {
              if (n === 7 || n === 25) w.pad.press('jump');
              if (n === 15 || n === 32) w.pad.release('jump');
              w.step(ux, uz);
              high = Math.max(high, w.pos.y);
            }
            const hangs = w.h.st === 'hang';
            if (hangs) {
              w.pad.press('dodge');
              w.step();
              w.pad.release('dodge');
              w.stand(40);
            }
            w.stand(25);
            const landed = { ...w.pos }, t = w.elapsed;
            const label = [name, side, show(w.pos)].join(' ');
            expect(w.safe && w.h.grounded, label).toBe(true);
            expect(high - landed.y, label).toBeGreaterThan(1.9);
            if (!open) expect((landed.x - x) * ux + (landed.z - z) * uz, label).toBeLessThan(0);
            expect(w.go([origin.x, y, origin.z], .42, 3), label).toBe(true);
            w.stand(12);
            if (process.env.EDGES_LEDGER) console.log('GATE', name, open, side, show(origin), show(landed), (high - landed.y).toFixed(2), hangs ? 'release' : 'walk', (w.elapsed - t).toFixed(2), show(w.pos), 'no-map');
            expect(w.go([x + ux * 1.8, y, z + uz * 1.8], .36, 2), label).toBe(open);
            expect(w.safe && w.h.grounded, show(w.pos)).toBe(true);
          } finally { w.end(); }
        }
      } finally { s.place.phys.world.free(); }
    }
  }, 120000);
});
