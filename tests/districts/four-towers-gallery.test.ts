// Yeung's gallery in the garden tower: the block round it is as solid as before, one can fight in it, and those with trays have their way across.
import { describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { CARVED, DOOR, DOORS, HOUSE, ROOM, TABLE, YEUNG, gallery, solidsInGallery, solidsOfGallery } from '../../src/districts/four-towers/gallery';
import { card } from '../../src/districts/four-towers/card';
import { B } from '../../src/districts/four-towers/plan';
import { GridNav } from '../../src/foes/nav';
import { YEUNG as RULES } from '../../src/foes/bosses/yeung';
import { Shape } from '../../src/look/parts/shape';
import { Place, type Solid } from '../../src/core/place';
import { roomOf } from '../../src/zone/open/yeung';
import { carve } from '../../src/zone/city/undress';
import { Bot } from '../bot';

const { x0, x1, z0, z1, y, top } = ROOM, mid = (x0 + x1) / 2;
async function stands() { const p = await Physics.create(); p.addStatic(solidsOfGallery()); p.refreshQueries(); return p; }
describe("Yeung's gallery", () => {
  it('leaves the tower as solid as it was from outside, and the city its other pieces', async () => {
    const p = await stands(), [bx, deep, wide, b0, b1] = B.bodies[0], cast = (x: number, h: number, z: number, dx: number, dy: number, dz: number): number | undefined => p.cast(x, h, z, dx, dy, dz, 60)?.t;
    for (const h of [b0 + 0.2, y + 1, y + 4, top + 1, b1 - 1]) { expect(cast(bx - deep - 2, h, B.z, 1, 0, 0), `west ${h}`).toBeCloseTo(2, 1); expect(cast(bx + deep + 2, h, B.z, -1, 0, 0), `east ${h}`).toBeCloseTo(2, 1); expect(cast(mid, h, B.z - wide - 2, 0, 0, 1), `north ${h}`).toBeCloseTo(2, 1); expect(cast(mid, h, B.z + wide + 2, 0, 0, -1), `south ${h}`).toBeCloseTo(2, 1); }
    expect(cast(bx, b1 + 3, B.z, 0, -1, 0)).toBeCloseTo(3, 1); p.world.free();
  });
  it('is cut out of the city by its card: what is left of the block and what stands in the room are as solid as the whole', async () => {
    const [bx, deep, wide, b0, b1] = B.bodies[0], block = { id: '1', kind: 'shell', g: '1', dist: 0, shape: 'homes', c: [bx, (b0 + b1) / 2, B.z], size: [wide * 2, b1 - b0, deep * 2], yaw: 90 } as const, left = carve(block, CARVED)!; expect(card.carved).toEqual([CARVED]); expect(left.length).toBe(5);
    const all: Solid[] = [...left.map((q): Solid => ({ tone: 'wall', x: q.c[0], y: q.c[1], z: q.c[2], hx: q.size[2] / 2, hy: q.size[1] / 2, hz: q.size[0] / 2 })), ...solidsInGallery()], sum = (l: readonly Solid[]): number => l.filter((s) => !s.edge).reduce((n, s) => n + s.hx * s.hy * s.hz, 0); expect(sum(all)).toBeCloseTo(sum(solidsOfGallery()), 1);
    expect(carve({ ...block, c: [bx, 500, B.z] }, CARVED)).toBeNull(); expect(carve({ ...block, yaw: 40 }, CARVED)).toBeNull();
  });
  it('is a room to fight in: a way from the entrance to his mark and to the table, and no way out through a door', async () => {
    const p = await stands(), nav = new GridNav(p, { min: { x: x0 - 1, y: y - 1, z: z0 - 1 }, max: { x: x1 + 2, y: y + 2.4, z: z1 + 1 } }), a = nav.nearest(YEUNG.in.at, 0.8), b = nav.nearest(YEUNG.mark.at, 0.8), t = nav.nearest({ x: x1 - TABLE.deep - 0.6, y, z: TABLE.z }, 0.8); expect(a && b && nav.path(a, b)).toBeTruthy(); expect(a && t && nav.path(a, t)).toBeTruthy();
    expect(Math.hypot(t!.x - HOUSE.table.x, t!.z - HOUSE.table.z)).toBeLessThan(RULES.table); for (const z of DOORS) { const b = new Bot(new Place(p), { x: mid, y: y + 0.05, z }); b.run(0.2); b.stick(1, 0); for (let i = 0; i < 4; i++) { b.pad.tap('jump'); b.run(0.5); } expect(b.hero.pos.x, `door ${z}`).toBeGreaterThan(x1 - 1); expect(b.hero.pos.x, `door ${z}`).toBeLessThan(x1 + 0.2); } p.world.free();
  });
  it("has table and doors where his part of the zone looks for them from his mark", () => {
    const { table, ways } = roomOf(YEUNG.mark), off = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); expect(off(table, HOUSE.table)).toBeLessThan(0.05); expect(ways.length).toBe(HOUSE.ways.length); ways.forEach((w, i) => { expect(off(w.from, HOUSE.ways[i]!.from)).toBeLessThan(0.05); expect(off(w.to, HOUSE.ways[i]!.to)).toBeLessThan(0.05); });
  });
  it('has the table out of the way of the trays, and no door behind it', () => { for (const { from, to } of HOUSE.ways) { expect(Math.abs(from.z - TABLE.z)).toBeGreaterThan(TABLE.half + DOOR.half + 0.4); expect(from.x - to.x).toBeGreaterThan(6); } });
  it('is drawn in few enough triangles, every one with a number in it', () => { const s = new Shape(); gallery(s); if (process.env.SAY) console.log('GALLERY', s.triangles, s.lamps.length); expect(s.triangles).toBeGreaterThan(3000); expect(s.triangles).toBeLessThan(40_000); s.each((a, b, c) => { for (const q of [a, b, c]) if (!q.every(Number.isFinite)) throw new Error('a corner that is nowhere'); }); });
});
