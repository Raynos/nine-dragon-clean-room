// The new page's grounds, walked by the real controller, and the page itself: none of the old city in it (B6).
import { describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { cellOf } from '../../src/core/space';
import { M } from '../../src/metrics';
import { Cells, joinMesh, landByCell } from '../../src/page/cells';
import type { Built } from '../../src/page/ground';
import { buildCase } from '../../src/page/grounds/five';
import { grounds as levels } from '../../src/page/grounds/levels';
import { buildSlopes, Y } from '../../src/page/grounds/slopes';
import { GRID } from '../../src/page/land';
import { five } from '../../src/plan/five';
import { Bot, box } from '../bot';
import { oldOnes, pulledIn } from './own';

async function stand(b: Built): Promise<Place> {
  const place = new Place(await Physics.create()), cells = new Cells(b);
  for (const id of cells.ids) place.addCell(id, cells.solid(id));
  place.phys.refreshQueries();
  return place;
}

describe('the page', () => {
  it('has none of the old city or story in it', () => { expect(oldOnes('pages/walk/page.ts')).toEqual([]); });
  it('and the check follows every import; the old folders are gone, and stay so', () => {
    expect(pulledIn('pages/walk/page.ts').size).toBeGreaterThan(40);
    expect(Object.keys(import.meta.glob('../../src/{city,world,cityscape,places,chapter}/**/*.ts'))).toEqual([]);
  });
});

describe('the slopes', () => {
  it('every lane is walked up and down again, held against its wall', async () => {
    const b = buildSlopes(), place = await stand(b);
    for (const [n, l] of b.geo.labels.filter((x) => x.text.startsWith('climbs')).entries()) {
      const bot = new Bot(place, { x: l.x + 3.9, y: Y + 0.05, z: 4 }), climb = n < 4 ? 0.1 : 0.3;
      bot.stick(0.5, -0.85); expect(bot.run(9, () => bot.hero.pos.z < -23), `${l.text}, up`).toBe(true);
      expect(bot.hero.pos.y).toBeGreaterThan(Y + climb * 22 - 1.5);
      bot.stick(0.5, 0.85); expect(bot.run(9, () => bot.hero.pos.z > 2), `${l.text}, down`).toBe(true);
      bot.remove();
    }
  });
});

describe('the five test shapes', () => {
  for (const id of Object.keys(five) as (keyof typeof five)[]) it(`${id}: he stands at every start and walks away from it`, async () => {
    const b = buildCase(id), place = await stand(b);
    for (const s of b.stations) {
      const bot = new Bot(place, s.at, s.facing); bot.run(0.5);
      expect(bot.hero.grounded, s.name).toBe(true); expect(Math.abs(bot.hero.pos.y - s.at.y), s.name).toBeLessThan(0.3);
      // straight on, or to one side when a wall is there
      let far = 0; for (const turn of [0, 0.8, -0.8, 1.6, -1.6]) { bot.hero.teleport(s.at, s.facing); bot.stick(Math.sin(s.facing + turn), Math.cos(s.facing + turn)); bot.run(2); far = Math.max(far, Math.hypot(bot.hero.pos.x - s.at.x, bot.hero.pos.z - s.at.z)); }
      expect(far, s.name).toBeGreaterThan(8);
      bot.remove();
    }
  });
});

describe('cells', () => {
  it('a joined mesh has every box in it, facing out', () => {
    const m = joinMesh([box(3, 4, 5, 1, 2, 3), { ...box(-3, 0, 0, 1, 1, 1), rot: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } }], undefined, [0, 0, 0]);
    expect(m.idx).toHaveLength(72);
    // six times the volume inside the triangles, and so the right way round
    let v = 0; const p = (i: number) => [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]];
    for (let i = 0; i < m.idx.length; i += 3) { const [a, b, c] = [p(m.idx[i]), p(m.idx[i + 1]), p(m.idx[i + 2])]; v += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
    expect(v / 6).toBeCloseTo(48 + 8, 4);
  });
  it('a cliff is cut where one cell ends and the next begins, and nothing of it is lost', () => {
    const land = { height: (x: number) => (x < 0 ? 40 : 240), x0: -20, z0: -20, x1: 20, z1: 20 }, cells = landByCell(land);
    let flat = 0;
    for (const [id, c] of cells) { const j = Number(id.split(',')[1]); for (let i = 0; i < c.verts.length; i += 3) { expect(c.verts[i + 1]).toBeGreaterThanOrEqual(j * M.cellSize - 1e-6); expect(c.verts[i + 1]).toBeLessThanOrEqual((j + 1) * M.cellSize + 1e-6); }
      for (let i = 0; i < c.idx.length; i += 3) { const [a, b, d] = [0, 1, 2].map((n) => c.idx[i + n] * 3); flat += ((c.verts[b + 2] - c.verts[a + 2]) * (c.verts[d] - c.verts[a]) - (c.verts[b] - c.verts[a]) * (c.verts[d + 2] - c.verts[a + 2])) / 2; } }
    expect(flat).toBeCloseTo(1600, 3); expect(cells.size).toBeGreaterThan(8); expect(M.cellSize % GRID).toBe(0);
  });
  it('the same cell comes out the same twice', async () => { const c = new Cells(await levels[0].make()), id = cellOf(1, 65, 1); expect(c.make(id).mesh.pos).toEqual(c.make(id).mesh.pos); });
});
