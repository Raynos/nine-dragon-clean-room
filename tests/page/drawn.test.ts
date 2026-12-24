// What is painted on the city's pieces stops him and is seen near by (B4d). Made up here: a deck with a rail round it, a roof plate
// and an arch. The broken example is the city as it was, without its painted parts: he walked through roofs and off closed edges.
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { cellOf } from '../../src/core/space';
import { drawnOf, withDrawn, type DrawnFile } from '../../src/page/drawn';
import { showsFar } from '../../src/far/far';
import type { CityBuilt, CityFile } from '../../src/page/pieces';
import { Bot } from '../bot';

const DECK: Solid = { x: 0, y: 59.8, z: 0, hx: 6, hy: 0.2, hz: 6, tone: 'floor' }, FLOOR: Solid = { x: 0, y: 49.5, z: 0, hx: 20, hy: 0.5, hz: 20, tone: 'floor' };
const file = (rows: number[][], bars: number[][] = []): DrawnFile => ({ city: 'a', counts: { rows: rows.length, bars: bars.length }, rows, bars });
/** he walks this way from the deck's middle for 4 s; where he is then */
const walk = async (solids: Solid[], x: number, z: number): Promise<{ x: number; y: number; z: number }> => {
  const p = await Physics.create(); p.addCell(cellOf(0, 60, 0), { boxes: [DECK, FLOOR, ...solids] }); p.refreshQueries();
  const b = new Bot(new Place(p), { x: 0, y: 60.05, z: 0 }); b.run(0.2); b.stick(x, z); b.run(4); const at = { ...b.hero.pos }; p.world.free(); return at;
};

it('a rail keeps him on the deck, upright or round. Without the painted parts he walks off it', async () => {
  expect((await walk([], 1, 0)).y).toBeLessThan(55);
  const rail = drawnOf(file([[5.9, 60.55, 0, 12, 1.1, 0.1, 90, 0, 0, 1]])).solids, round = drawnOf(file([], [[5.9, 60.9, -6, 5.9, 60.9, 6, 0.08, 0, 0]]));
  for (const s of [rail, round.solids]) { const at = await walk(s, 1, 0); expect(at.y).toBeCloseTo(60, 1); expect(at.x).toBeGreaterThan(5); }
  expect(drawnOf(file([], [[5.9, 60.9, -6, 5.9, 60.9, 6, 0.08, 0, 0]]), false).solids).toEqual([]);
});

it('a roof plate too low for him stops him, one he fits under does not, and an arch is open where it is drawn open', async () => {
  const plate = (y: number): number[] => [0, y, -3, 12, 0.4, 2, 0, 2, 0, 1], arch = [0, 61.5, -3, 3, 3, 0.6, 0, 1, 0, 2, 0.9, 1.6, 0.9];
  expect((await walk(drawnOf(file([plate(61.4)])).solids, 0, -1)).z).toBeGreaterThan(-2.1); expect((await walk(drawnOf(file([plate(62.4)])).solids, 0, -1)).z).toBeLessThan(-5);
  expect((await walk(drawnOf(file([arch])).solids, 0, -1)).z).toBeLessThan(-5); expect((await walk(drawnOf(file([[...arch.slice(0, 9), 1]])).solids, 0, -1)).z).toBeGreaterThan(-3);
});

it('leaves out the arms that have no bodies, and gives a table of four bare legs its top, on which he stands and goes on', async () => {
  const leg = (x: number, z: number): number[] => [x, 60, z, x, 60.69, z, .04, 1, 3], arm = [0, 61.4, -2, .3, 61, -2.3, .09, 63, 0], { solids } = drawnOf(file([], [leg(-.24, -1.3), leg(.24, -1.3), leg(-.24, -.7), leg(.24, -.7), arm]));
  expect(solids.length).toBe(5); const [top] = solids; expect([top!.x, top!.z].map((n) => +n.toFixed(2))).toEqual([0, -1]); expect(top!.hx).toBeCloseTo(.29); expect(top!.hz).toBeCloseTo(.35);
  const p = await Physics.create(); p.addCell(cellOf(0, 60, 0), { boxes: [DECK, FLOOR, ...solids] }); p.refreshQueries(); const b = new Bot(new Place(p), { x: .05, y: 61.4, z: -1.05 }); b.run(.6); expect(b.hero.pos.y).toBeGreaterThan(60.65); b.stick(1, 0); b.run(2); expect(b.hero.pos.x).toBeGreaterThan(2); p.world.free();
});

it('is only near by, belongs to no building, and leaves out what is only seen', () => {
  const { solids, bad } = drawnOf(file([[0, 60, 0, 1, 1, 1, 0, 0, 0, 1], [0, 60, 0, 1, 1, 1, 0, 0, 0, 0], [0, 60, 0, 3, 3, 1, 0, 0, 0, 2, 0.9, 1, 0.9]]));
  expect(bad).toBe(0); expect(solids.length).toBeGreaterThan(5); expect(solids.every((s) => s.near === true && s.of === undefined && s.piece === undefined)).toBe(true);
  expect(showsFar({ x: 0, y: 60, z: 0, hx: 5, hy: 0.2, hz: 5 })).toBe(true); expect(solids.some(showsFar)).toBe(false);
});

it('refuses the parts of another city and a file cut short, and says how many rows it could not read', () => {
  const start = { id: 's', name: 's', at: { x: 0, y: 60, z: 9 }, facing: 0 }, built = { geo: { solids: [DECK] }, stations: [start], dropped: [] } as unknown as CityBuilt, city = { city: 'a', spots: [start] } as unknown as CityFile, rows = [[0, 60, 0, 1, 1, 1, 0, 0, 0, 1], [0, 60, 0, 1, 0, 1, 0, 0, 0, 1], [900, 60, 0, 1, 1, 1, 0, 0, 0, 1], [0, NaN, 0, 1, 1, 1, 0, 0, 0, 1], [0, 60, 0, 3, 3, 1, 0, 0, 0, 2]];
  expect(() => withDrawn(built, city, { ...file(rows), city: 'b' })).toThrow('of city b'); expect(() => withDrawn(built, city, { ...file(rows), counts: { rows: 9, bars: 0 } })).toThrow('says 9 and 0, and holds 5 and 0');
  const all = withDrawn(built, city, file(rows)); expect(all.geo.solids.length).toBe(2); expect(all.dropped[0].id).toBe('4 painted parts');
});
