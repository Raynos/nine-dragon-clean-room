// The city behind the second and third missions: what the page loads is what the kit builds now, nothing of it stands in
// the train's way, and it's no more than a laptop draws.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import type { Piece } from '../../src/look/towers/clothe';
import { bake as fromTheWall } from '../../src/one/m2/valley-bake';
import wallList from '../../src/one/m2/valley/towers.json';
import { bake as overTheStair } from '../../src/look/terrace/valley-bake';
import stairList from '../../src/look/terrace/valley/towers.json';
import { powered } from '../../src/rides/line';
import { across } from '../../src/rides/scenery';
import { bake } from '../../src/rides/valley-bake';
import list from '../../src/rides/valley/towers.json';

/** is it what the page loads (if not: node tools/look/bake-valley.mjs), and is every box one that can be drawn? */
function sound(now: { bytes: Uint8Array; list: unknown; blocks: readonly Piece[] }, said: unknown, file: string, most: number): void {
  expect(now.list).toEqual(said); expect(Buffer.compare(Buffer.from(now.bytes), gunzipSync(readFileSync(new URL(file, import.meta.url))))).toBe(0);
  expect(now.blocks.every((b) => [b.x, b.y, b.z].every(Number.isFinite) && Math.min(b.hx, b.hy, b.hz) > 0)).toBe(true); expect(now.blocks.length).toBeLessThan(most);
}
it('the valley under the railway', () => {
  const now = bake(), c = powered(3); sound(now, list, '../../src/rides/valley/towers.bin', 66000);
  expect(across(c, { x: 0, y: 214, z: 4, hx: 2, hy: 6, hz: 2 })).not.toBeNull(); expect(now.blocks.filter((b) => across(c, b as never) !== null)).toEqual([]);
}, 110000);
it('what one sees from the top of the wall', () => { sound(fromTheWall(), wallList, '../../src/one/m2/valley/towers.bin', 12000); });
it('the city over the stair street, and nothing of it in the street', () => {
  const now = overTheStair(); sound(now, stairList, '../../src/look/terrace/valley/towers.bin', 12000);
  expect(now.blocks.filter((b) => Math.abs(b.x) < 4.4 && b.z > -10 && b.z < 47)).toEqual([]);
});
