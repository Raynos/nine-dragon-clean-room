// What a district hides of the city's painted things has no body either (src/zone/city/undress.ts): or he bumps into what nobody sees, as at the
// boxing hall's stair, where unseen bicycle racks let nobody down. Floors, steps, walls and railings stay, for the district draws its own over them.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { hollows } from '../../src/zone/city/bodies';
import { CARDS, EVERY, type Box, type Card } from '../../src/zone/city/district';
import { bodiless, moved, raise, taken, undress } from '../../src/zone/city/undress';
import { folk } from '../../src/zone/folk/folk';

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

/** the top of a stall and the box under it, as the city paints them; the top is as wide as a narrow floor */
const stall = (x: number, y: number, z: number): [number[], number[]] => [row(x, y + .62, z, 1.7, .55, .72), row(x, y + .92, z, 1.8, .05, .82)];
test('the top of a stall goes with its box, and a floor as thin and as wide stays: one on nothing, one on a box that stays, and one beside a box', () => {
  const card = { ...CARDS[0]!, covers: [{ min: { x: -9, y: -1, z: -9 }, max: { x: 9, y: 9, z: 9 } }] } as Card, [box, top] = stall(0, 0, 0), went = (...rows: number[][]): number[] => [...bodiless({ rows, bars: [] }, [card]).rows].sort();
  expect(went(box, top)).toEqual([0, 1]); expect(went(top, box), 'in either order').toEqual([0, 1]); expect(went(top)).toEqual([]);
  expect(went(row(0, .5, 0, 3.4, 1.2, .72), row(0, 1.125, 0, 3.4, .05, .82)), 'a plank on a wall').toEqual([]); expect(went(box, row(.4, .92, 0, 1.8, .05, .82)), 'beside its middle').toEqual([0]); expect(went(box, row(0, 1.2, 0, 1.8, .05, .82)), 'over it').toEqual([0]);
  const [far, farTop] = stall(40, 0, 0); expect(went(far, farTop), 'nobody hides it').toEqual([]);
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
test('a second district sees the changed house, each cut piece and the shifted slab centre in order', () => {
  const house = { id: 'house', shape: 'homes', c: [300, 5, 0], size: [10, 10, 4], yaw: 0 };
  const slab = row(300, 2, 12, 2, .2, 4); slab[6] = 90;
  const files = { city: { pieces: [house], land: {}, counts: { pieces: 1 } }, drawn: { rows: [slab], bars: [] } } as unknown as Packed;
  const cuts = (x: number, end: number): Box => ({ min: { x, y: 3, z: -2 }, max: { x: end, y: 10, z: 2 } });
  const trim = (x: number, by: number) => ({ in: { min: { x, y: 1, z: 11 }, max: { x, y: 3, z: 13 } }, by });
  undress(files, [
    without({ gone: [], raised: [{ at: { x: 304.5, y: 1, z: 0 }, to: 3 }], carved: [cuts(299, 301)], shortened: [trim(300, 2)] }),
    without({ gone: [], raised: [{ at: { x: 300, y: 1, z: 0 }, to: 5 }], carved: [cuts(302, 303)], shortened: [trim(299, -1)] }),
  ]);
  expect(files.city.pieces.map((p) => [p.id, ...p.size])).toEqual([['house.0', 4, 7, 4], ['house.1.0', 1, 7, 4], ['house.1.1', 2, 7, 4]]);
  expect(files.drawn.rows[0]!.slice(0, 6)).toEqual([299.5, 2, 12, 2, .2, 1]);
  expect(slab[0]).toBe(300);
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
/** (57 of them stood in Sparrow Town, the Drowned Market, the Four Towers and Red Door, .9 m over the street, and people stood in four) */
test.skipIf(!existsSync(FILE))('in no district does the top of a hidden stall keep its body, and he walks through where three of them were', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(FILE)).toString()) as Packed, { rows } = file.drawn, bare = bodiless(file.drawn, EVERY).rows, top = (r: readonly number[], u: readonly number[]): boolean => r[4]! <= .08 && Math.min(r[3]!, r[5]!) >= .8 && Math.hypot(u[0]! - r[0]!, u[2]! - r[2]!) < .03 && Math.abs(r[1]! - r[4]! / 2 - u[1]! - u[4]! / 2) < .03;
  const tops = rows.flatMap((r, i) => (i && top(r, rows[i - 1]!) && bare.has(i - 1) ? [i] : [])); expect(tops.length).toBeGreaterThan(50); expect(tops.filter((i) => !bare.has(i)).map((i) => rows[i]!.slice(0, 3))).toEqual([]);
  const tried = [[189.64, 103.92, 201.62], [129.48, 331, -191.17], [147.7, 64.92, 69.77]].map((p) => rows[tops.find((i) => p.every((v, k) => Math.abs(rows[i]![k]! - v) < .02))!]!.slice()); undress(file, EVERY); const all = hollows(builtCity(file, places as never).geo.solids as Solid[]);
  for (const r of tried) {
    const [x, y, z, l, h, w, yaw] = r as [number, number, number, number, number, number, number], a = yaw * Math.PI / 360, plate: Solid = { x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, tone: 'floor' }, near = all.filter((b) => !b.hollow && Math.hypot(Math.max(0, Math.abs(b.x - x) - Math.hypot(b.hx, b.hz)), Math.max(0, Math.abs(b.y - y) - b.hy), Math.max(0, Math.abs(b.z - z) - Math.hypot(b.hx, b.hz))) < 5);
    // along the stall, from one end to the other: m he gets, of 3.6
    const gets = async (solids: Solid[]): Promise<number> => { const to = [Math.cos(2 * a), -Math.sin(2 * a)] as const, p = new Place(await Physics.create(), { solids, anchors: [], updrafts: [], labels: [], spawn: { x, y, z } }); p.phys.step(); p.phys.refreshQueries(); const him = new Climber(p, { x: x - to[0] * 1.8, y: y - .9, z: z - to[1] * 1.8 }, 0), pad = new CodePad(), look = { yaw: Math.atan2(to[0], to[1]) + Math.PI, pitch: 0 }; for (let s = 0, n = 0; s < 1.6; s += M.tick, n++) { pad.now += M.tick; if (n > 10) pad.world(to[0], to[1], look); him.tick(pad, look); p.phys.step(); } return (him.pos.x - x) * to[0] + (him.pos.z - z) * to[1] + 1.8; };
    const was = await gets([...near, plate]), is = await gets(near); console.log(`${x} ${y} ${z}: ${was.toFixed(2)} m with the plate, ${is.toFixed(2)} m without`); expect(was, `${x} ${z}: the plate held him`).toBeLessThan(1.2); expect(is, `${x} ${z}: free`).toBeGreaterThan(3.4);
  }
}, 120_000);
/** (eleven drums stood right behind the railing of the ring at 120 m: he stepped onto them and over it. 26 December 2026) */
test.skipIf(!existsSync(FILE))('nine drums along the railing of the ring at 120 m stand nearer to the houses, whole, and nothing else has moved but a bicycle', () => {
  const { bars } = (JSON.parse(gunzipSync(readFileSync(FILE)).toString()) as Packed).drawn, was = bars.map((b) => [...b]); moved(bars); const far = bars.flatMap((b, i) => (b.some((v, k) => v !== was[i]![k]) && (i < 90093 || i > 90097) ? [[i, b, was[i]!] as const] : [])); expect(far.map(([i]) => i)).toEqual([89965, 90011, 90130, 90165, 90238, 90297, 90308, 90342, 90522]);
  for (const [i, b, a] of far) { const d = [0, 1, 2, 3, 4, 5].map((k) => b[k]! - a[k]!); expect(Math.hypot(d[0]!, d[2]!), `${i}`).toBeGreaterThan(1.35); expect(Math.hypot(d[0]!, d[2]!), `${i}`).toBeLessThan([90011, 90297, 90308].includes(i) ? 6.3 : 1.65); expect(d[3]).toBeCloseTo(d[0]!, 6); expect(d[5]).toBeCloseTo(d[2]!, 6); expect([d[1], d[4]]).toEqual([0, 0]); expect(b.slice(6)).toEqual(a.slice(6)); expect(Math.hypot(b[0]!, b[2]!), `${i} from the middle`).toBeGreaterThan(Math.hypot(a[0]!, a[2]!) + 1); }
  const again = bars.map((b) => [...b]); moved(bars); expect(bars).toEqual(again);
}, 60_000);
/** (from two more drums, and from a small table at the temple's stair, he got over the railing wherever they stood. 26 December 2026) */
test.skipIf(!existsSync(FILE))('those two drums and that table are gone with every bar of theirs, nothing else is, and whatever stays keeps its number', () => {
  const read = (): Packed => JSON.parse(gunzipSync(readFileSync(FILE)).toString()) as Packed, file = read(), { bars } = read().drawn, rows = file.drawn.rows.length, its = [...taken(bars)]; expect(its).toEqual([34867, 34868, 34869, 34870, 90092, 90523]);
  for (const i of its.slice(0, 4)) expect([bars[i]![1], bars[i]![4], bars[i]![6]], 'the legs of one table').toEqual([160, 160.69, .04]); for (const i of its.slice(4)) expect(bars[i]![6], 'a drum').toBeGreaterThan(.25);
  undress(file, []); expect(file.drawn.bars.length).toBe(bars.length - 6); expect(file.drawn.counts.bars).toBe(file.drawn.bars.length); expect(file.drawn.rows.length).toBe(rows);
  const { no, all } = file.drawn.was!, kept = new Set(no); expect(all).toBe(rows + bars.length); expect(Array.from({ length: all }, (_, i) => i).filter((i) => !kept.has(i))).toEqual(its.map((i) => rows + i));
  const left = file.drawn.bars.length; undress(file, []); expect(file.drawn.bars.length, 'and a second time takes no more').toBe(left);
}, 60_000);
/** (he climbed over its frame and fell 20 m. 26 December 2026) */
test.skipIf(!existsSync(FILE))('no bicycle stands in the opening of the south landing of the ring at 120 m: it leans at a house there, whole, and far from every railing', () => {
  const { bars } = (JSON.parse(gunzipSync(readFileSync(FILE)).toString()) as Packed).drawn, was = bars.map((b) => [...b]); moved(bars); const its = [90093, 90094, 90095, 90096, 90097], five = its.map((i) => bars[i]!);
  // one bicycle: four bars of a frame in one colour and its handlebar, as far from each other as they were, and as high
  expect(five.map((b) => b[6])).toEqual([.04, .04, .04, .04, .03]); expect(new Set(five.slice(0, 4).map((b) => b[7])).size).toBe(1); const ends = (all: readonly (readonly number[])[]): number[][] => its.flatMap((i) => [all[i]!.slice(0, 3), all[i]!.slice(3, 6)]), now = ends(bars), old = ends(was);
  now.forEach((p, i) => { expect(p[1]).toBe(old[i]![1]); now.forEach((q, k) => { expect(Math.hypot(p[0]! - q[0]!, p[2]! - q[2]!)).toBeCloseTo(Math.hypot(old[i]![0]! - old[k]![0]!, old[i]![2]! - old[k]![2]!), 6); }); });
  // where it stood only the railing's own bars are left; along the wall it is nowhere in the house and nowhere farther out than a bicycle is wide
  const here = (b: readonly number[]): boolean => [0, 3].some((k) => b[k]! > 13.15 && b[k]! < 15.36 && b[k + 2]! > 34.2 && b[k + 2]! < 35.8 && b[k + 1]! > 119.9 && b[k + 1]! < 121.5); expect(bars.flatMap((b, i) => (here(b) ? [i] : []))).toEqual([78255, 78256, 78257, 78260]);
  const front = (JSON.parse(gunzipSync(readFileSync(FILE)).toString()) as Packed).drawn.rows[119292]!, a = front[6]! * Math.PI / 180; for (const [x, , z] of now) { const u = x! - front[0]!, w = z! - front[2]!, out = Math.abs(u * Math.sin(a) + w * Math.cos(a)) - front[5]! / 2, side = Math.abs(u * Math.cos(a) - w * Math.sin(a)); expect(out).toBeGreaterThan(.03); expect(out).toBeLessThan(.65); expect(side).toBeLessThan(front[3]! / 2); }
}, 60_000);
/** (tests/zone/folk-clear.test.ts looks only at what is painted. So whoever is near these bars is measured here) */
test.skipIf(!existsSync(FILE))('nobody stands or walks in what was moved on the ring', () => {
  const { bars } = (JSON.parse(gunzipSync(readFileSync(FILE)).toString()) as Packed).drawn, was = bars.map((b) => [...b]); moved(bars); const those = bars.flatMap((b, i) => (b[0] !== was[i]![0] ? [[i, b] as const] : [])); expect(those.length).toBe(14);
  /** m from the middle of a body to a bar: its shoulder and a hand's breadth */ const FREE = .35, gap = (x: number, z: number, b: readonly number[]): number => { const u = b[3]! - b[0]!, w = b[5]! - b[2]!, l = u * u + w * w, t = l ? Math.max(0, Math.min(1, ((x - b[0]!) * u + (z - b[2]!) * w) / l)) : 0; return Math.hypot(x - b[0]! - t * u, z - b[2]! - t * w); };
  const { stands, rounds = [] } = folk(), said = new Map<string, string>(), looks = (id: string, x: number, y: number, z: number): void => { for (const [i, b] of those) if (Math.abs(y - 120) < 1.5 && gap(x, z, b) < FREE && !said.has(id)) said.set(id, `${id} at ${x.toFixed(2)}, ${z.toFixed(2)} is ${gap(x, z, b).toFixed(2)} m from bar ${i}`); };
  for (const s of stands) looks(s.id, s.at.x, s.at.y, s.at.z); for (const r of rounds) r.along.forEach((a, i) => { const b = r.along[i + 1] ?? a, n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .1)); for (let k = 0; k <= n; k++) looks(r.id, a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, a.z + (b.z - a.z) * k / n); });
  expect([...said.values()]).toEqual([]);
}, 60_000);
