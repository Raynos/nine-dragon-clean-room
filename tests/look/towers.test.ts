// The gorge's towers, with what people have built on to them: nothing of it in the car's way, all of it sound, and no more of it than a laptop draws.
import { describe, expect, it } from 'vitest';
import { loose, type Piece } from '../../src/look/towers/clothe';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { lineAt, REAL } from '../../src/rides/cable-gorge';
import { bake } from '../../src/rides/gorge-bake';
import list from '../../src/rides/gorge/towers.json';

/** how near a box comes to a car whose cabin floor is at `p` (m), as in tests/rides/gorge.test.ts */
function near(b: Piece, p: { x: number; y: number; z: number }): number {
  const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), v = Math.max(0, b.y - b.hy - (p.y + 6.6), p.y - 0.7 - (b.y + b.hy)); let least = Infinity; if (v > 4) return v;
  for (const x of [-2.6, 0, 2.6]) for (const z of [-8.7, -4.4, 0, 4.4, 8.7]) { const dx = p.x + x - b.x, dz = p.z + z - b.z; least = Math.min(least, Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - b.hx), Math.max(0, Math.abs(dz * c - dx * s) - b.hz), v)); }
  return least;
}
const said = (b: Piece): string => [b.x, b.y, b.z, b.hx, b.hy, b.hz].map((n) => n.toFixed(1)).join(' ');

describe('the towers', () => {
  const baked = bake(), { real, round } = baked.blocks;
  it('is what the page loads (if not: node tools/look/bake-towers.mjs)', () => { expect(baked.list).toEqual(list); expect(Buffer.compare(Buffer.from(baked.bytes), gunzipSync(readFileSync(new URL('../../src/rides/gorge/towers.bin', import.meta.url))))).toBe(0); });
  it('leaves the car its way', () => {
    const path = Array.from({ length: Math.floor(REAL / 4) + 1 }, (_, i) => { const { x, y, z } = lineAt(i * 4); return { x, y, z }; });
    expect(real.filter((b) => path.some((p) => near(b, p) < 4)).map(said)).toEqual([]); expect(round.filter((b) => [0, 17.2].some((x) => near(b, { x, y: 0, z: b.z }) < 4)).map(said)).toEqual([]);
  });
  it('hangs nothing in the air', () => {
    expect(loose(real).map(said)).toEqual([]); expect(loose(round).map(said)).toEqual([]);
  });
  it('makes sound boxes, and not too many', () => {
    for (const [list, most] of [[real, 44000], [round, 55000]] as const) { expect(list.filter((b) => ![b.x, b.y, b.z, b.hx, b.hy, b.hz].every(Number.isFinite) || Math.min(b.hx, b.hy, b.hz) <= 0).map(said).slice(0, 3)).toEqual([]); expect(list.length).toBeLessThan(most); }
  });
});
