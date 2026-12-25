// What a district hides of the city's painted things has no body either (src/zone/city/undress.ts): or he bumps into what nobody sees, as at the
// boxing hall's stair, where unseen bicycle racks let nobody down. Floors, steps, walls and railings stay, for the district draws its own over them.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import type { Packed } from '../../src/page/city-file';
import { CARDS, EVERY, type Box, type Card } from '../../src/zone/city/district';
import { bodiless, raise, undress } from '../../src/zone/city/undress';

const row = (x: number, y: number, z: number, l: number, h: number, w: number) => [x, y, z, l, h, w, 0, 0, 0, 1], size = ({ min, max }: Box): number => (max.x - min.x) * (max.z - min.z);
/** round a place: what goes, and what stays */
const things = (x: number, y: number, z: number) => ({
  goes: { bench: row(x, y, z, 1.6, .08, .4), box: row(x, y, z, .9, .6, .5), sign: row(x, y, z, .5, 1.2, .05), wire: row(x, y, z, 3.4, .03, .02) },
  stays: { floor: row(x, y, z, 2, .12, 2), wall: row(x, y, z, 2, 1.2, .12), post: row(x, y, z, .2, 1.6, .2), rail: row(x, y, z, 1.6, .08, .1), step: row(x, y, z, .3, .16, 1.4), 'the next step': row(x + .3, y + .16, z, .3, .16, 1.4) },
  bars: { rack: [x - .3, y, z, x + .3, y, z, .04, 0, 3], handrail: [x - .8, y, z, x + .8, y, z, .05, 0, 3] },
});
test('no card hides a thing that he still bumps into, and none loses a floor, a stair, a wall or a railing', () => {
  const cards = CARDS.filter((c) => c.covers?.some((b) => b.max.x - b.min.x > 4 && b.max.z - b.min.z > 4 && b.max.y - b.min.y > .5)); expect(cards.length).toBeGreaterThan(4);
  for (const c of cards) {
    const b = c.covers!.filter((q) => q.max.x - q.min.x > 4 && q.max.z - q.min.z > 4 && q.max.y - q.min.y > .5).sort((p, q) => size(q) - size(p))[0]!, t = things((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2);
    // (only what this box hides whole: some are lower than a man)
    const fits = (r: readonly number[]): boolean => r[4]! < b.max.y - b.min.y, went = (r: readonly number[]): boolean => bodiless({ rows: r === t.stays.step ? [r, t.stays['the next step']] : [r], bars: [] }, [c]).rows.has(0);
    for (const [name, r] of Object.entries(t.goes)) if (fits(r)) expect(went(r), `${c.id}: a ${name} goes`).toBe(true);
    for (const [name, r] of Object.entries(t.stays)) if (name !== 'the next step') expect(went(r), `${c.id}: a ${name} stays`).toBe(false);
    expect([...bodiless({ rows: [], bars: Object.values(t.bars) }, [c]).bars], `${c.id}: the rack goes, the handrail stays`).toEqual([0]);
    // (a step whose neighbour lies outside is still a step)
    const last = row(b.max.x - .2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2, .3, .16, 1.4); expect(bodiless({ rows: [last, [b.max.x + .1, ...last.slice(1)]], bars: [] }, [c]).rows.size, `${c.id}: the last step stays`).toBe(0);
    const far = things(b.max.x + 400, b.max.y, b.max.z); expect(bodiless({ rows: Object.values(far.goes), bars: [far.bars.rack] }, [c]).rows.size, `${c.id}: elsewhere nothing goes`).toBe(0);
  }
});

const BOX: Box = { min: { x: -21, y: -1, z: -4 }, max: { x: 21, y: 7, z: 4 } }, without = (card: Partial<Card>): Card => ({ ...CARDS[0]!, covers: [], unpainted: [], rooms: [], gone: [BOX], ...card });
const left = (pieces: readonly object[], cards: readonly Card[]): string[] => { const file = { city: { pieces, land: {}, counts: { pieces: pieces.length } }, drawn: { rows: [], bars: [], counts: { rows: 0, bars: 0 } } } as unknown as Packed; undress(file, cards); expect(file.city.counts.pieces).toBe(file.city.pieces.length); return file.city.pieces.map((q) => (q as unknown as { id: string }).id); };
test('a long piece goes when it lies in the box as it is turned, and stays when an end sticks out', () => {
  const beam = (id: string, long: number, yaw: number): object => ({ id, c: [0, 3, 0], size: [long, 6, 1], yaw });
  expect(left([beam('straight', 40, 0), beam('turned a little', 40, 7.5), beam('too long', 43, 7.5), beam('across', 40, 90), beam('turned too far', 40, 15)], [without({})])).toEqual(['too long', 'across', 'turned too far']);
});
test("the bare water in the court under Red Door is gone, and the river's stays", () => {
  const land = { water: [{ c: [120, 68, -27.1] }, { c: [-46, 62.4, -191] }] }; undress({ city: { pieces: [], land, counts: { pieces: 0 } }, drawn: { rows: [], bars: [], counts: { rows: 0, bars: 0 } } } as never, []);
  expect(land.water.map(({ c }) => c[0])).toEqual([-46]);
});
test('a house that a district opens below keeps its roof and its walls above that height, and no other one is touched', () => {
  const house = { id: 'house', shape: 'box', c: [10, 6, 0], size: [8, 12, 4], yaw: 90 } as unknown as Parameters<typeof raise>[0];
  expect(raise(house, { x: 10, y: 1, z: 3 }, 3)).toMatchObject({ c: [10, 7.5, 0], size: [8, 9, 4] }); expect(raise(house, { x: 13, y: 1, z: 0 }, 3), 'as it is turned, that lies beside it').toBe(house); expect(raise(house, { x: 10, y: 14, z: 0 }, 3), 'over it').toBe(house); expect(raise(house, { x: 10, y: 1, z: 0 }, 11.8), 'nothing would be left').toBe(house);
});
const RAISED = `.vite/films/${now.file.split('/').pop()!}`;
test.skipIf(!existsSync(RAISED))('each point where a card opens a house lies in a block of the city, which then begins at that height', () => {
  const { city } = JSON.parse(gunzipSync(readFileSync(RAISED)).toString()) as Packed; let n = 0; for (const c of EVERY) for (const b of c.raised ?? []) { n++; const got = city.pieces.map((p) => [p, raise(p, b.at, b.to)] as const).filter(([p, q]) => p !== q); expect(got.length, `${c.id} at ${b.at.x} ${b.at.y} ${b.at.z}`).toBeGreaterThan(0); for (const [, q] of got) expect(q.c[1] - q.size[1] / 2).toBeCloseTo(b.to, 2); }
  expect(n).toBeGreaterThan(5);
});
const FILE = `.vite/films/${now.file.split('/').pop()!}`;
test.skipIf(!existsSync(FILE))('in the real city nothing stays that lies in such a box with all its corners, and nothing else goes', () => {
  const { pieces } = (JSON.parse(gunzipSync(readFileSync(FILE)).toString()) as Packed).city, stays = new Set(left(pieces, EVERY.map((c) => ({ ...c, rooms: [], /* (a carved block goes on purpose: its walls take its place) */ carved: [] })))), boxes = EVERY.flatMap((c) => c.gone ?? []); let gone = 0;
  for (const q of pieces as unknown as { id: string; c: [number, number, number]; size: [number, number, number]; yaw: number }[]) {
    const a = q.yaw * Math.PI / 180, corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, k]) => { const u = i! * q.size[0] / 2, w = k! * q.size[2] / 2; return [q.c[0] + u * Math.cos(a) + w * Math.sin(a), q.c[2] - u * Math.sin(a) + w * Math.cos(a)] as const; });
    const most = Math.max(...boxes.map(({ min, max }) => (q.c[1] - q.size[1] / 2 < min.y || q.c[1] + q.size[1] / 2 > max.y ? -9 : Math.min(...corners.map(([x, z]) => Math.min(x - min.x, max.x - x, z - min.z, max.z - z)))))); if (Math.abs(most) < 1e-6) continue;
    if (most > 0) gone++; if (stays.has(q.id) === most > 0) expect.fail(`piece ${q.id} at ${q.c}: ${most > 0 ? 'stays, and should go' : 'goes, and should stay'}`);
  }
  expect(gone).toBeGreaterThan(20);
}, 60_000);
/** (at the Foundry the roofs of ten passages reached over the flight beside them, 1.7 m above its third step: he stood under them for good. 25 December 2026) */
test.skipIf(!existsSync(FILE))('a roof that is shortened ends sooner on that one side, and is as it was everywhere else', () => {
  const plain = JSON.parse(gunzipSync(readFileSync(FILE)).toString()) as Packed, cut = JSON.parse(gunzipSync(readFileSync(FILE)).toString()) as Packed, cards = EVERY.filter((c) => c.shortened).map((c) => ({ id: c.id, box: c.box, spots: {}, shortened: c.shortened }) as unknown as typeof c); undress(plain, []); undress(cut, cards);
  const ends = (r: readonly number[]): [number, number][] => [1, -1].map((s) => [r[0]! + s * Math.sin(r[6]! * Math.PI / 180) * r[5]! / 2, r[2]! + s * Math.cos(r[6]! * Math.PI / 180) * r[5]! / 2]); let n = 0;
  cut.drawn.rows.forEach((r, i) => { const was = plain.drawn.rows[i]!; if (r[5] === was[5]) { expect(r).toEqual(was); return; } n++; const [a, b] = ends(was), [c, d] = ends(r); expect([r[1], r[3], r[4], r[6]]).toEqual([was[1], was[3], was[4], was[6]]); expect(Math.hypot(b![0] - d![0], b![1] - d![1]), 'the other end').toBeLessThan(.001); expect(Math.hypot(a![0] - c![0], a![1] - c![1])).toBeCloseTo(.42, 3); expect(c![0], 'clear of the flight, whose edge lies at -215.87').toBeGreaterThan(-215.9); });
  expect(n).toBe(10);
}, 60_000);
