// Yeung's gallery in the garden tower: the block round it is as solid as before, one can fight in it, and those with trays have their way across.
import { describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { DOOR, DOORS, GONE, HOUSE, ROOM, TABLE, YEUNG, gallery, solidsOfGallery } from '../../src/districts/four-towers/gallery';
import { B } from '../../src/districts/four-towers/plan';
import { GridNav } from '../../src/foes/nav';
import { YEUNG as RULES } from '../../src/foes/bosses/yeung';
import { Shape } from '../../src/look/parts/shape';
import { Place } from '../../src/core/place';
import { Bot } from '../bot';

const { x0, x1, z0, z1, y, top } = ROOM, mid = (x0 + x1) / 2;
async function stands() { const p = await Physics.create(); p.addStatic(solidsOfGallery()); p.refreshQueries(); return p; }
describe("Yeung's gallery", () => {
  it('leaves the tower as solid as it was from outside, and the city its other pieces', async () => {
    const p = await stands(), [bx, deep, wide, b0, b1] = B.bodies[0], cast = (x: number, h: number, z: number, dx: number, dy: number, dz: number): number | undefined => p.cast(x, h, z, dx, dy, dz, 60)?.t;
    for (const h of [b0 + 0.2, y + 1, y + 4, top + 1, b1 - 1]) { expect(cast(bx - deep - 2, h, B.z, 1, 0, 0), `west ${h}`).toBeCloseTo(2, 1); expect(cast(bx + deep + 2, h, B.z, -1, 0, 0), `east ${h}`).toBeCloseTo(2, 1); expect(cast(mid, h, B.z - wide - 2, 0, 0, 1), `north ${h}`).toBeCloseTo(2, 1); expect(cast(mid, h, B.z + wide + 2, 0, 0, -1), `south ${h}`).toBeCloseTo(2, 1); }
    expect(cast(bx, b1 + 3, B.z, 0, -1, 0)).toBeCloseTo(3, 1); expect(GONE.max.x - GONE.min.x).toBeCloseTo(deep * 2 + 0.4, 5); p.world.free();
  });
  it('is a room to fight in: a way from the entrance to his mark and to the table, and no way out through a door', async () => {
    const p = await stands(), nav = new GridNav(p, { min: { x: x0 - 1, y: y - 1, z: z0 - 1 }, max: { x: x1 + 2, y: y + 2.4, z: z1 + 1 } }), a = nav.nearest(YEUNG.in.at, 0.8), b = nav.nearest(YEUNG.mark.at, 0.8), t = nav.nearest({ x: x1 - TABLE.deep - 0.6, y, z: TABLE.z }, 0.8); expect(a && b && nav.path(a, b)).toBeTruthy(); expect(a && t && nav.path(a, t)).toBeTruthy();
    expect(Math.hypot(t!.x - HOUSE.table.x, t!.z - HOUSE.table.z)).toBeLessThan(RULES.table); for (const z of DOORS) { const b = new Bot(new Place(p), { x: mid, y: y + 0.05, z }); b.run(0.2); b.stick(1, 0); for (let i = 0; i < 4; i++) { b.pad.tap('jump'); b.run(0.5); } expect(b.hero.pos.x, `door ${z}`).toBeGreaterThan(x1 - 1); expect(b.hero.pos.x, `door ${z}`).toBeLessThan(x1 + 0.2); } p.world.free();
  });
  it('has the table out of the way of the trays, and no door behind it', () => { for (const { from, to } of HOUSE.ways) { expect(Math.abs(from.z - TABLE.z)).toBeGreaterThan(TABLE.half + DOOR.half + 0.4); expect(from.x - to.x).toBeGreaterThan(6); } });
  it('is drawn in few enough triangles, every one with a number in it', () => { const s = new Shape(); gallery(s); if (process.env.SAY) console.log('GALLERY', s.triangles, s.lamps.length); expect(s.triangles).toBeGreaterThan(3000); expect(s.triangles).toBeLessThan(40_000); s.each((a, b, c) => { for (const q of [a, b, c]) if (!q.every(Number.isFinite)) throw new Error('a corner that is nowhere'); }); });
});
