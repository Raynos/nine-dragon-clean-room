import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { AT } from '../../src/districts/the-well/where';
import { card } from '../../src/districts/the-well-west/card';
import { load, longLine } from '../../src/districts/the-well-west/look';
import { people } from '../../src/districts/the-well-west/people';
import { BEND, LONG, along, wireAt } from '../../src/districts/the-well-west/where';
import { zone } from '../../src/districts/the-well-west/zone';
import { away } from '../../src/zone/city/district';
import { shuts } from '../../src/zone/city/edge';
import { TileNav } from '../../src/ways/nav';
import { Ways } from '../../src/ways/bundle';

interface Box { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: { y: number; w: number }; edge?: number }
const looks = await load({ phone: false }), solids = looks.ground!.solids as readonly Box[];
/** what a man of .3 m would stand in at that point, city metres */
const blocked = (at: { x: number; y: number; z: number }, r = 0.28): Box | undefined => solids.find((b) => {
  const x = at.x - AT.x - b.x, y = at.y - AT.y + 0.9 - b.y, z = at.z - AT.z - b.z, a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, u = x * Math.cos(a) - z * Math.sin(a), w = x * Math.sin(a) + z * Math.cos(a);
  return Math.hypot(Math.max(0, Math.abs(u) - b.hx), Math.max(0, Math.abs(w) - b.hz)) < r && Math.abs(y) < b.hy + 0.85;
});
const city = (m: number, by: number) => { const [x, , z] = along(m, by); return { x: AT.x + x, y: AT.y + 0.05, z: AT.z + z }; };
describe('The Long Line, the western deck of The Well', () => {
  it('costs what a part may', () => { const n = Object.values(looks.look!.shapes!).reduce((sum, s) => sum + s.triangles, 0) + looks.look!.wet!.triangles; console.log('triangles', n, 'lamps', looks.lamps!.length, 'solids', solids.length); expect(n).toBeLessThan(500_000); });
  it('has its spots, its people and its three thieves inside its box and free of walls', () => {
    for (const [name, m] of Object.entries(card.spots)) expect.soft([name, blocked(m.at), away(m.at, card.box) === 0]).toEqual([name, undefined, true]);
    for (const c of zone.camps) for (const f of c.bands.flat()) expect.soft([c.id, blocked(f.at, 0.4), away(f.at, c.box) === 0]).toEqual([c.id, undefined, true]);
    for (const p of people.stands) if (p.role !== 'sitter' && p.does !== 'rail') expect.soft([p.id, blocked(p.at, 0.15)]).toEqual([p.id, undefined]);
    for (const p of people.rounds) p.along.forEach((q, i) => { const o = p.along[i + 1] ?? q; for (let k = 0; k <= 10; k++) expect.soft([p.id, i, k, blocked({ x: q.x + ((o.x - q.x) * k) / 10, y: q.y, z: q.z + ((o.z - q.z) * k) / 10 }, 0.2)]).toEqual([p.id, i, k, undefined]); });
  });
  it('is open for a player from the yard to its end, two metres to each side of the middle', () => { for (let m = 0.5; m <= LONG - 0.6; m += 0.25) for (const by of [-1.9, 0, 1.9]) expect.soft([m, by, blocked(city(m, by), 0.36)]).toEqual([m, by, undefined]); });
  it('holds him at the railing on both sides, all along, but not before the stair, which the city shuts', () => {
    const { at, wide } = card.ways![1]!; for (let m = 0.5; m <= LONG - 0.6; m += 0.25) for (const way of [-1, 1]) { const p = city(m, way * 3.88); if (Math.hypot(p.x - at.x, p.z - at.z) < wide / 2 + 0.1 || (way > 0 && Math.abs(m - BEND) < 0.9)) continue; /* (inside the bend the two lines cross) */ expect.soft([m, way, !!blocked(p, 0.05)]).toEqual([m, way, true]); }
  });
  it('leaves the enemies their floor, with all that it puts on it: its three gangs stand, and find the way to him', () => {
    // (as the page does it, open.ts: whatever a district adds closes the floor in the upright box round it. One long slanting rail closed it under the water carrier, and he never came)
    const { city: id } = JSON.parse(readFileSync('pages/city/now.json', 'utf8')) as { city: string }, ways = new Ways(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/ways/${id}.ways`))).buffer), nav = new TileNav(); for (const k of ways.ids) { const tile = ways.tile(k); if (tile) nav.put(k, tile); }
    for (const b of solids) if (!b.edge) { const { min, max, on } = shuts({ ...b, x: b.x + AT.x, y: b.y + AT.y, z: b.z + AT.z } as Parameters<typeof shuts>[0]); if (max.y > min.y) nav.close(min, max, 'the deck', on); }
    for (const c of zone.camps) for (const f of c.bands.flat()) expect.soft([c.id, !!nav.nearest(f.at, 0.9)]).toEqual([c.id, true]);
    for (let m = 2; m < LONG - 2; m += 1) expect.soft([m, !!nav.nearest(city(m, 0), 0.9)]).toEqual([m, true]);
    expect(nav.path(city(4, 0), city(LONG - 4, 0), 60_000)).toBeTruthy();
  });
  it('has its paving where one walks, from end to end and from side to side', () => {
    const g = looks.look!.wet!.build(), p = g.getAttribute('position'), at = g.index!, tris = Array.from({ length: at.count / 3 }, (_, i) => [0, 1, 2].map((k) => { const v = at.getX(i * 3 + k); return [p.getX(v), p.getZ(v)] as const; }));
    const over = (x: number, z: number): boolean => tris.some((t) => { const s = t.map(([ax, az], i) => { const [bx, bz] = t[(i + 1) % 3]!; return (bx - ax) * (z - az) - (bz - az) * (x - ax); }); return s.every((v) => v >= -1e-6) || s.every((v) => v <= 1e-6); });
    for (let m = 0.4; m < LONG - 0.3; m += 1.1) for (const by of [-3.7, -2, 0, 2, 3.7]) { const [x, , z] = along(m, by); expect.soft([m, by, over(x, z)]).toEqual([m, by, true]); }
  });
  it('has a floor in the outer corner of the bend, where the city has none', () => {
    const { x, z } = city(BEND, 0), a = 12.35 * (Math.PI / 180), n = { x: -Math.sin(a), z: Math.cos(a) }; for (let d = 0.4; d < 3.9; d += 0.1) { const u = x + n.x * d - AT.x, w = z + n.z * d - AT.z; expect.soft([d, solids.some((b) => { const t = 2 * Math.atan2(b.rot?.y ?? 0, b.rot?.w ?? 1), p = u - b.x, q = w - b.z; return Math.abs(b.y + b.hy) < 0.02 && Math.abs(p * Math.cos(t) - q * Math.sin(t)) < b.hx && Math.abs(p * Math.sin(t) + q * Math.cos(t)) < b.hz; })]).toEqual([d, true]); }
  });
  it('carries its loads on the wire over everybody, all the way round, and never jumps', () => {
    const line = longLine([new THREE.Object3D()]), was = line.group.children.map((c) => c.position.clone()), lowest = Math.min(...Array.from({ length: 200 }, (_, i) => wireAt(1 + (i * (LONG - 2)) / 199))); expect(lowest, 'the longest load hangs 1.2 m down, and he is 1.8 m high').toBeGreaterThan(1.8 + 1.2 + 0.5);
    for (let i = 0; i < 4000; i++) { line.draw(0.1); line.group.children.forEach((c, k) => { const d = c.position.distanceTo(was[k]!); if (d > 1.6) expect.soft([i, k, d]).toBe('a small step'); was[k]!.copy(c.position); }); }
  });
});
