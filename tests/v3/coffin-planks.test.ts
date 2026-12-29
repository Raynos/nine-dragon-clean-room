import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { city } from '../../pages/city/now.json';
import { on } from '../../src/districts/coffin-row/where';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { film, loadCity } from '../../tools/v3/edges-city';
import { Walk, show } from '../../tools/v3/edges-walk';

// A path between the two ends used to disappear at the diagonal beside the
// noodle stall, although the player's feet could take the whole board.
test('the lower plank walk stays at 150 m in both directions', () => {
  const ways = new Ways(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/ways/${city}.ways`))).buffer);
  const nav = new TileNav();
  for (const id of ways.ids) {
    const tile = ways.tile(id);
    if (tile) nav.put(id, tile);
  }
  const north = on('low', -116, 1.05), south = on('low', -55, 1.05);
  for (const [from, to] of [[north, south], [south, north]]) {
    const path = nav.path(from, to, 4000, true);
    expect(path).not.toBeNull();
    for (const foot of path!) expect(foot.y).toBeCloseTo(150, 1);
    expect(Math.hypot(path!.at(-1)!.z - to.z, path!.at(-1)!.x - to.x)).toBeLessThan(.8);
  }
});

test.runIf(existsSync(film))('walk the bent plank with the actual counter, rail and homes on both sides', async () => {
  const scene = await (await loadCity())(on('low', -90, 1), 45);
  try {
    const road = Array.from({ length: 48 }, (_, i) => on('low', -121 + i * 1.5, 1.05, .05));
    for (const path of [road, [...road].reverse()]) {
      const w = new Walk(scene, path[0]);
      try {
        w.stand();
        for (const { x, y, z } of path.slice(1)) {
          const reached = w.go([x, y, z], .24, 4);
          expect(reached, show(w.pos)).toBe(true);
          expect(w.pos.y).toBeCloseTo(150, 1);
        }
        expect(w.safe && !w.auto).toBe(true);
      } finally { w.end(); }
    }
  } finally { scene.place.phys.world.free(); }
}, 90_000);
