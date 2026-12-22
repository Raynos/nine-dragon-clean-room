// The valley's houses and the town on its slopes: what the page loads is what the kit builds now, nothing of it in the train's way, and no more of it than a laptop draws.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { powered } from '../../src/rides/line';
import { across } from '../../src/rides/scenery';
import { bake } from '../../src/rides/valley-bake';
import list from '../../src/rides/valley/towers.json';

it('the valley: baked, clear of the line, sound, and not too much (if not: node tools/look/bake-valley.mjs)', () => {
  const now = bake(), c = powered(3); expect(now.list).toEqual(list);
  expect(Buffer.compare(Buffer.from(now.bytes), gunzipSync(readFileSync(new URL('../../src/rides/valley/towers.bin', import.meta.url))))).toBe(0);
  expect(across(c, { x: 0, y: 214, z: 4, hx: 2, hy: 6, hz: 2 })).not.toBeNull(); expect(now.blocks.filter((b) => across(c, b as never) !== null)).toEqual([]);
  expect(now.blocks.every((b) => [b.x, b.y, b.z].every(Number.isFinite) && Math.min(b.hx, b.hy, b.hz) > 0)).toBe(true); expect(now.blocks.length).toBeLessThan(60000);
}, 60000);
