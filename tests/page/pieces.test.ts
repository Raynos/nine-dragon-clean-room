// The planned city's pieces and its ground, on a valley and a few pieces made up here (B4d): what is drawn is what is solid, he walks
// through what is open, and nothing goes missing without a word. The city's own file is checked by its loader.
import { describe, expect, it } from 'vitest';
import { Physics, type TriCol } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { cellOf } from '../../src/core/space';
import { joinMesh, onBoard } from '../../src/page/cells';
import type { Tri } from '../../src/page/land';
import { cityOf, landOff, refused, solidsOf, type CityFile, type CityPiece, type Homes } from '../../src/page/pieces';
import { withDrawn } from '../../src/page/drawn';
import { RockLand, type Rock, type Room } from '../../src/page/rock';
import { Bot } from '../bot';

const piece = (o: Partial<CityPiece>): CityPiece => ({ id: 'a', kind: 'wall', g: 'house', dist: 1, shape: 'box', c: [0, 60, 0], size: [4, 4, 2], yaw: 0, ...o });
/** a gate one can just walk through: what is left over the opening is low at its sides */
const gate = piece({ id: 'gate', shape: 'arch', c: [3, 61.6, -2], size: [2.4, 3.2, 1.4], yaw: 35, arch: [0.75, 0.9, 1.6] });
const A = (gate.yaw * Math.PI) / 180, IN = [Math.sin(A), Math.cos(A)], SIDE = [Math.cos(A), -Math.sin(A)];

describe('an arch', () => {
  const FLOOR: Solid = { x: 3, y: 59.5, z: -2, hx: 20, hy: 0.5, hz: 20, tone: 'floor' };
  /** he sets off so far to the side of its middle; true: he came out behind it */
  const through = async (solids: Solid[], aside: number): Promise<boolean> => {
    const p = await Physics.create(); p.addCell(cellOf(3, 61, -2), { boxes: [...solids, FLOOR] }); p.refreshQueries();
    const b = new Bot(new Place(p), { x: 3 - IN[0] * 3 + SIDE[0] * aside, y: 60.05, z: -2 - IN[1] * 3 + SIDE[1] * aside });
    b.run(0.2); b.stick(IN[0], IN[1]); b.run(2.5); const on = (b.hero.pos.x - 3) * IN[0] + (b.hero.pos.z + 2) * IN[1]; p.world.free(); return on > 2;
  };
  it('lets him through its opening and past it, and not through its leg', async () => {
    expect(await through(solidsOf(gate, 0), 0)).toBe(true); expect(await through(solidsOf(gate, 0), 1.7)).toBe(true); expect(await through(solidsOf(gate, 0), 0.98)).toBe(false);
  });
  it('is solid where it is drawn. The box round each stone, as it was, is not', async () => {
    const miss = async (solids: Solid[]): Promise<number> => {
      // the drawn triangles as a world of their own, and the same rays through both
      const m = joinMesh(solidsOf(gate, 0), undefined, [0, 0, 0]), drawn = await Physics.create(), solid = await Physics.create(); let bad = 0;
      drawn.addStatic([], { verts: m.pos, idx: m.idx } as TriCol); drawn.refreshQueries(); solid.addStatic(solids); solid.refreshQueries();
      for (let u = -1.17; u < 1.2; u += 0.031) for (let y = 60.02; y < 63.2; y += 0.043) { const at = [3 - IN[0] * 3 + SIDE[0] * u, y, -2 - IN[1] * 3 + SIDE[1] * u, IN[0], 0, IN[1], 6] as const; if (!!drawn.cast(...at) !== !!solid.cast(...at)) bad++; }
      drawn.world.free(); solid.world.free(); return bad;
    };
    const right = solidsOf(gate, 0); expect(await miss(right)).toBeLessThan(6); expect(await miss(right.map(({ hull: _, ...box }) => box))).toBeGreaterThan(60);
  });
});

describe('a flight of stairs', () => {
  // the beam under it starts 0.67 m above the lower street and ends as far below the upper one: more than he steps up
  const beam = piece({ id: 'flight', kind: 'flight', shape: 'bar', c: [7, 63.5, 0], size: [14, 0.9, 2.6], ends: [[0, 60.17, 0], [14, 66.8, 0]], thick: [0.9, 2.6] }), wide = 2.6;
  const even = { n: 40, deep: 0.35, wide, first: [-1.2, 60.2, 0], last: [12.45, 68, 0] } as const, STREETS: Solid[] = [{ x: -10, y: 59.5, z: 0, hx: 14, hy: 0.5, hz: 6, tone: 'floor' }, { x: 18.6, y: 67.7, z: 0, hx: 6, hy: 0.3, hz: 6, tone: 'floor' }];
  const walks = async (p: CityPiece): Promise<number> => { const w = await Physics.create(); w.addCell(cellOf(0, 61, 0), { boxes: [...solidsOf(p, 0), ...STREETS] }); w.refreshQueries(); const b = new Bot(new Place(w), { x: -4, y: 60.05, z: 0 }); b.run(0.2); b.stick(1, 0); b.run(12, () => b.hero.pos.x > 15); const y = b.hero.pos.y; w.world.free(); return y; };
  it('takes him up its drawn steps without a jump. The beam alone, as it was, does not', async () => {
    expect(await walks({ ...beam, steps: even })).toBeCloseTo(68, 1); expect(await walks(beam)).toBeLessThan(61);
    expect(await walks({ ...beam, steps: { wide, uneven: Array.from({ length: 40 }, (_, i) => [-1.2 + 0.35 * i, 60.2 + 0.2 * i + (i % 2) * 0.05, 0] as const) } })).toBeCloseTo(68, 1);
  });
  it('says so when they make no stair, and keeps the beam', () => {
    expect(solidsOf({ ...beam, steps: { ...even, n: 1 } }, 0).length).toBe(1); expect(solidsOf({ ...beam, steps: even }, 0).length).toBe(41);
  });
});

/** a cliff in two steps along a bent line, a river, a gorge with a stair, a shaft and a room */
const line = (n: number, at: (t: number) => [number, number]): [number, number][] => Array.from({ length: n + 1 }, (_, i) => at(i / n));
const foot = line(130, (t) => [-18 + 6 * Math.sin(t * 5), -70 + 140 * t]), far = line(20, (t) => [130, 70 - 140 * t]);
const rock: Rock = {
  floor: 40, lean: 0.09, banks: [{ foot, tops: [52, 70], lips: foot.map((_, i) => [2 + Math.sin(i / 9), 11 + Math.sin(i / 14)]) }, { foot: far, tops: [60], lips: far.map(() => [3]) }],
  river: { line: [[20, -80], [14, 0]], half: 5, bed: 35, north: 1.3 }, gorge: { line: [[14, 0], [14, 80]], half: 6, bed: 25, south: 0.7, stair: { wide: 3, long: 26, from: 2, to: 24 } }, shaft: { x: 10, z: 3, r: 9, bed: 12 },
};
const HALF = 48, room: Room = { c: [-21, 41.9, 20], half: [9, 2.2, 3], yaw: 8 };
const tris = (l: RockLand): Tri[] => { const out: Tri[] = []; l.mesh((t) => out.push(t)); return out; };
const solid = async (list: Tri[]): Promise<Physics> => { const p = await Physics.create(); p.addStatic([], { verts: list.flat(2), idx: list.flatMap((_, i) => [i * 3, i * 3 + 1, i * 3 + 2]) }); p.refreshQueries(); return p; };
/** what they cover seen from above, less what they cover seen from below: a closed ground covers its square once */
const cover = (list: Tri[]): number => list.reduce((s, [a, b, c]) => s + ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / 2, 0);

describe('the ground from its formula', () => {
  it('has both sides of the cliff, the river, the gorge, its stair and the shaft', () => {
    const land = new RockLand(rock, [], HALF), at = (x: number, z: number): number => land.height(x, z);
    expect([at(-46, 0), at(40, 0), at(18, -30), at(14, 40), at(10, 3)]).toEqual([70, 40, 35, 25, 12]); expect(Math.min(at(21.5, 14), at(6.5, 14))).toBeGreaterThan(25); expect(Math.min(at(21.5, 14), at(6.5, 14))).toBeLessThan(40);
  });
  it('is made as high as the formula says, a hand from every lip, foot and quay', async () => {
    const land = new RockLand(rock, [], HALF), p = await solid(tris(land)); let bad = 0, all = 0;
    for (let x = -46.3; x < 46; x += 0.71) for (let z = -46.1; z < 46; z += 0.77) {
      const y = land.height(x, z), near = [[0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]].map(([a, b]) => land.height(x + a, z + b)); if (Math.max(...near) - Math.min(...near) > 0.3) continue; // (a cliff's face: there a hand is 2 m)
      all++; const hit = p.cast(x, 100, z, 0, -1, 0, 100); if (!hit || Math.abs(100 - hit.t - y) > 0.12) bad++;
    }
    p.world.free(); expect(all).toBeGreaterThan(9000); expect(bad).toBe(0);
  });
  it('is closed, with and without a room', () => {
    const all = 4 * HALF * HALF; expect(cover(tris(new RockLand(rock, [], HALF)))).toBeCloseTo(all, 1); expect(Math.abs(cover(tris(new RockLand(rock, [room], HALF))) - all)).toBeLessThan(0.15);
    // (and it would notice: a room cut out and left without its walls)
    const open = new RockLand(rock, [room], HALF); (open as unknown as { roomFaces(): void }).roomFaces = () => {}; expect(Math.abs(cover(tris(open)) - all)).toBeGreaterThan(5);
  });
  it('lets him into a room in the cliff, and no further than its back wall', async () => {
    const a = (room.yaw * Math.PI) / 180, go = async (rooms: Room[]): Promise<number> => {
      const p = await solid(tris(new RockLand(rock, rooms, HALF))), b = new Bot(new Place(p), { x: -21 + 13 * Math.cos(a), y: 40.1, z: 20 - 13 * Math.sin(a) });
      b.run(0.3); b.stick(-Math.cos(a), Math.sin(a)); b.run(6); const on = (b.hero.pos.x + 21) * Math.cos(a) - (b.hero.pos.z - 20) * Math.sin(a); p.world.free(); return on;
    };
    expect(await go([room])).toBeCloseTo(-8.7, 0); expect(await go([])).toBeGreaterThan(0);
    // (the same room made of two that only touch: no skin of rock is left between them, and the back wall stands where it stood)
    const half = (by: number): Room => ({ ...room, c: [-21 + by * Math.cos(a), 41.9, 20 - by * Math.sin(a)], half: [4.5, 2.2, 3] }); expect(await go([half(4.5), half(-4.5)])).toBeCloseTo(-8.7, 0); expect(await go([half(4.5)])).toBeCloseTo(0.3, 0);
  });
});

describe('the file of the city', () => {
  const file = (pieces: CityPiece[]): CityFile => {
    const n = 251, land = new RockLand(rock), heights = Array.from({ length: n }, (_, k) => Array.from({ length: n }, (__, i) => land.height(-250 + i * 2, -250 + k * 2)));
    return { city: 'made up', counts: { pieces: pieces.length }, pieces, land: { step: 2, n, heights, rock } };
  };
  it('says by name what it cannot build, and builds the rest', () => {
    const bad = [piece({ id: 'flat', size: [4, 0, 2] }), piece({ id: 'lost', c: [900, 60, 0] }), piece({ id: 'odd', shape: 'vault' as never }), piece({ id: 'half', c: [0, NaN, 0] }), piece({ id: 'stick', shape: 'bar' }), piece({ id: 'hole', shape: 'arch' })], good = piece({ id: 'floor', kind: 'slab', size: [9, 1, 9] });
    const built = cityOf(file([good, ...bad, { ...good }, gate])); expect(built.dropped.map((d) => d.id)).toEqual(['flat', 'lost', 'odd', 'half', 'stick', 'hole', 'floor']);
    expect(new Set(built.geo.solids.map((s) => s.piece))).toEqual(new Set([0, 8])); expect(refused(gate)).toBeNull(); expect(built.stations.length).toBe(1);
  });
  it('raises a top that lies in the plane of the ground by a centimetre, and says which', () => {
    const at = (id: string, top: number): CityPiece => piece({ id, kind: 'slab', c: [40, top - 0.5, 0], size: [3, 1, 3] }), f = file([at('in it', 40), at('over it', 40.1), at('under it', 39.9)]), built = cityOf(f);
    expect(built.raised).toEqual(['in it']); expect(built.geo.solids.map((s) => +(s.y + s.hy).toFixed(3))).toEqual([40.01, 40.1, 39.9]);
    // (with the list made beforehand it is the same city, and the rock is not asked)
    const again = cityOf(f, [], built.raised); expect(again.geo.solids).toEqual(built.geo.solids); expect(again.raised).toEqual(['in it']); expect(cityOf(f, [], ['over it']).raised).toEqual(['over it']);
  });
  it('gives a block of homes to one maker of rooms, and to one only', () => {
    const h = piece({ id: 'flats', g: 'tower', shape: 'homes', c: [40, 60, 0] }), box = { x: 40, y: 60, z: 0, hx: 2, hy: 2, hz: 1 }, min = { x: 38, y: 58, z: -1 }, max = { x: 42, y: 62, z: 1 };
    const maker = (name: string): Homes => ({ name, takes: (p) => p.id === 'flats', make: () => ({ solids: [{ ...box, tone: 'wall', room: 'flats/0' }], rooms: [{ id: 'flats/0', of: '', boxes: [box], min, max }] }) }), f = file([piece({ id: 'floor', kind: 'slab' }), h]);
    const built = cityOf(f, [maker('one')]); expect(built.rooms).toMatchObject([{ id: 'flats/0', of: 'tower' }]); expect(built.geo.solids[1]).toMatchObject({ room: 'flats/0', of: 'tower', piece: 1 }); expect(cityOf(f).rooms).toEqual([]);
    expect(() => cityOf(f, [maker('one'), maker('two')])).toThrow(/flats is taken by one and by two/);
  });
  it('starts him where he fits: beside what stands in the middle of a floor, and never on a full one. The middle itself, as it was, is inside it', async () => {
    // (turned, all of it: a long thin wall across the middle is only missed if its turn is read the right way round)
    const deck = piece({ id: 'deck', kind: 'slab', c: [-46, 90, 0], size: [16, 1, 12], yaw: 30 }), wall = piece({ id: 'across', c: [-46, 92, 0], size: [15.8, 3, 0.6], yaw: 30 }), post = piece({ id: 'post', c: [-46, 92, 0], size: [3, 3, 3], yaw: 75 });
    const full = [piece({ id: 'full', kind: 'slab', c: [40, 90, 0], size: [6, 1, 6] }), piece({ id: 'block', c: [40, 92, 0], size: [6, 3, 6] })], f = file([deck, wall, post, ...full]), built = cityOf(f);
    expect(built.stations.length).toBe(1); const p = await Physics.create(); p.addStatic(built.geo.solids); p.refreshQueries();
    // a ball in his place, a little thinner than he is: it can go nowhere from inside a wall
    const room = (q: { x: number; y: number; z: number }): boolean => [0.45, 1, 1.5].every((up) => p.sweepBall(0.28, q.x, q.y + up, q.z, 0, 1, 0, 0.1) > 0.09); const { at } = built.stations[0];
    expect(room(at)).toBe(true); expect(room({ x: -46, y: 90.55, z: 0 })).toBe(false); expect(Math.hypot(at.x + 46, at.z)).toBeLessThan(4);
    // something painted stands where he would have started
    const more = withDrawn(built, f, { city: f.city, counts: { rows: 1, bars: 0 }, rows: [[at.x, 91.5, at.z, 1, 2, 1, 0, 0, 0, 1]], bars: [] }); expect(Math.hypot(more.stations[0].at.x - at.x, more.stations[0].at.z - at.z)).toBeGreaterThan(0.8);
  });
  it('stops at a file that was cut short', () => { const f = file([piece({ id: 'floor', kind: 'slab' })]); f.counts.pieces = 2; expect(() => cityOf(f)).toThrow(/2 pieces and holds 1/); });
  it('notices when its heights and its formula no longer agree', () => { const f = file([]), land = new RockLand(rock); expect(landOff(f, land)).toEqual([]); f.land.heights[120][160] += 3; expect(landOff(f, land)).toHaveLength(1); });
});

it('the words on a board read from left to right for whoever stands before it, on all four sides', () => {
  // (its left and right end as he sees them who looks against the side's normal, up being up)
  for (const [n, left, right] of [[[0, 0, 1], [-1, 1, 1], [1, 1, 1]], [[0, 0, -1], [1, 1, -1], [-1, 1, -1]], [[1, 0, 0], [1, 1, 1], [1, 1, -1]], [[-1, 0, 0], [-1, 1, -1], [-1, 1, 1]]] as const) {
    const [hx, hz] = n[0] ? [.06, 1.2] : [1.2, .06], a = onBoard(n, left, hx, .3, hz, 9), b = onBoard(n, right, hx, .3, hz, 9);
    expect([a[0] % 4, b[0] % 4, a[1] % 4]).toEqual([1, 3, 3]); expect(a[0] >> 2).toBe(9); expect(a[1] >> 2, 'four times as long as high').toBe(24);
  }
  expect(onBoard([0, 0, 1], [1, -1, 1], .3, 1.2, .06, 9)[1], 'upright, its lower edge').toBe((24 + 32) * 4 + 1); expect(onBoard([1, 0, 0], [1, 1, 1], 1.2, .3, .06, 9)[1] >> 2, 'nothing on its thin side').toBe(0);
});
