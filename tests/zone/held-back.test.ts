// Which districts stay away: behind the walls of a closed hall, and what is too much for a phone (src/zone/city/held-back.ts).
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { empties } from '../../src/draw/uploaded';
import { away, CARDS, FIRST, NEAR, whose } from '../../src/zone/city/district';
import { Dress } from '../../src/zone/city/dress';
import { Needs } from '../../src/zone/city/reach';
import { onShow } from '../../src/zone/neighbourhood/dragon-gate/show';
import { BESIDE, hallAt, Held, MORE, onFoot, PATIENCE, reach, ROOM, SOON, weighs, type Near } from '../../src/zone/city/held-back';

const MB = 1e6, near = (id: string, d: number, more: Partial<Near> = {}): Near => ({ id, d, t: d / 7, own: d === 0, in: false, ...more }), out = (list: Near[], room = 900 * MB): string[] => [...new Held().out(list, 0, room)].sort();

test('a phone holds the one he stands in and two more: those he is in first, and nobody far off', () => {
  expect(MORE).toBe(2); expect(out([near('own', 0), near('a', 5), near('b', 9), near('c', 14), near('d', 45)])).toEqual(['c', 'd']); /* (nor does it help to be right beside him) */ expect(out([near('own', 0), near('a', 5), near('b', 6), near('c', 7)])).toEqual(['c']);
  expect(out([near('own', 0), near('comes', BESIDE - 1)])).toEqual([]); expect(out([near('own', 0), near('next', BESIDE + 1)])).toEqual(['next']); expect(out([near('own', 0), near('behind', 8, { t: 4 }), near('ahead', 16, { t: 2.5 }), near('left', 12)])).toEqual(['behind']);
  expect(out([near('own', 0, { t: 9 }), near('a', 1), near('b', 1), near('c', 1)])).toEqual(['c']);
  /* (what he does not head for need not come, and what is in need not go for that) */ expect(out([near('own', 0), near('aside', 20, { t: SOON + 1 })])).toEqual(['aside']); expect(out([near('own', 0), near('aside', 20, { t: SOON + 1, in: true })])).toEqual([]);
});
test('what is too heavy goes, the last first, and what is right beside him never does', () => {
  expect(out([near('own', 0, { bytes: 250 * MB }), near('beside', 10, { bytes: 90 * MB }), near('next', FIRST + 2, { bytes: 90 * MB })], 300 * MB)).toEqual(['next']); expect(out([near('own', 0, { bytes: 900 * MB }), near('beside', 10, { bytes: 900 * MB })], 300 * MB)).toEqual([]);
});
test('one that is no longer among them stays 3 s, and turning round in that time drops nobody', () => {
  expect(PATIENCE).toBe(3); expect(out(['a', 'b', 'c'].map((id) => near(id, 10, { in: true })).concat(near('own', 0))), 'one that was never among them').toEqual(['c']);
  const g = new Held(), two = (ids: string[], now: number): string[] => [...g.out([near('own', 0, { in: true }), ...['a', 'b', 'c'].map((id) => near(id, 10, { t: ids.includes(id) ? 2 : 6, in: true }))], now)]; two(['a', 'b'], 0); expect(two(['b', 'c'], 1)).toEqual([]); expect(two(['b', 'c'], 2.9)).toEqual([]); expect(two(['a', 'b'], 2.95)).toEqual([]); expect(two(['b', 'c'], 5.9)).toEqual([]); expect(two(['b', 'c'], 6)).toEqual(['a']);
});
test('two that are equally far do not take turns: the one that is in stays', () => {
  const at = (here: string): string[] => out([near('own', 0), near('x', 1), near('a', 20, { in: here === 'a' }), near('b', 18, { in: here === 'b' })]); expect(at('b')).toEqual(['a']); expect(new Held().out([near('own', 0), near('x', 1), near('a', 20, { in: true }), near('b', 18)], 0)).toEqual(new Set(['b']));
});
test('s until he is there: by how fast he heads there, and what is behind him counts double', () => {
  const eye = { x: 0, y: 0, z: 0 }, on = { d: 16, to: { x: 0, y: 0, z: -16 } }, looks = { x: 0, z: -1 }, still = { x: 0, z: 0 };
  expect(reach(on, eye, still, looks)).toBe(4); expect(reach(on, eye, still, { x: 0, z: 1 })).toBe(8); expect(reach(on, eye, { x: 0, z: -6.4 }, { x: 0, z: 1 })).toBeCloseTo(2.5); expect(reach(on, eye, { x: 0, z: 6.4 }, looks)).toBe(32);
  const lane = { d: 5, to: { x: 5, y: 0, z: 0 } }; expect(reach(lane, eye, { x: 0, z: -6.4 }, looks), 'a lane beside him, and he runs past it').toBeGreaterThan(reach({ d: 22, to: { x: 0, y: 0, z: -22 } }, eye, { x: 0, z: -6.4 }, looks)); expect(reach(lane, eye, still, looks)).toBeLessThan(2);
});
test('the first look over Dragon Gate brings the stalls below even if the lens has already risen five metres above their roof', () => {
  const market = CARDS.find(c => c.id === 'night-market')!, moving = { x: 6, z: -3 }, looks = { x: 0, z: -1 };
  for (const [x, y, z] of [[-10.45, 253.74, 123.16], [-8.49, 253.9, 122.55], [-7.6, 254.15, 119.58]] as const) {
    const eye = { x, y, z }, way = onFoot(market, eye);
    expect(reach(way, eye, moving, looks), JSON.stringify(way)).toBeLessThan(SOON);
  }
  const start = { x: -10.3, y: 252.27, z: 123.21 };
  expect(reach(onFoot(market, start), start, moving, looks), 'closed by the deck until takeoff').toBeGreaterThan(SOON);
});
test('the telescope prepares the hall under its flight path while the lanterns rise, only for that trip', () => {
  const scene = new THREE.Scene(), eye = { x: -8.32, y: 251.78, z: 117.55 };
  const d = Object.assign(Object.create(Dress.prototype) as object, {
    cards: CARDS, all: new Map(), needs: new Set(), bytes: new Map(), heads: { x: 0, z: 0 },
    city: { phone: true, camera: new THREE.PerspectiveCamera(), scene },
  }) as unknown as { nearBy(at: typeof eye, out: Set<string>, still: boolean): Near[] };
  const waiting = (still = false) => new Held().out(d.nearBy(eye, new Set(), still), 0).has('night-market');
  expect(waiting()).toBe(true);
  const end = onShow(scene, { lamp: eye, rising: true });
  expect(waiting()).toBe(false);
  expect(waiting(true), 'a covered move to a different place').toBe(true);
  end();
  expect(waiting()).toBe(true);
});
test('what a district weighs is the same after the page has given its corners up', () => {
  const g = new THREE.BoxGeometry(), top = new THREE.Group().add(new THREE.Mesh(g), new THREE.Mesh(g)), was = weighs(top); expect(was).toBeGreaterThan(0); empties(g); expect(weighs(top)).toBe(was);
});
test('a closed hall ends before its doors: within a district that one can walk into from there nothing is held back', () => {
  const halls = CARDS.filter((c) => c.closed); expect(halls.map((c) => c.id)).toContain('night-market');
  for (const c of halls) {
    for (const id of c.closed!.hides) { const o = CARDS.find((x) => x.id === id); expect(o, id).toBeDefined(); /* none of them lies where he stands when it is held back */ for (const b of c.closed!.in) for (const x of [b.min.x, b.max.x]) for (const z of [b.min.z, b.max.z]) expect(away({ x, y: b.min.y + 1, z }, o!.box), `${id} from ${x} ${z}`).toBeGreaterThan(2); }
    for (const j of [...(c.ways ?? []), ...(c.joins ?? [])]) expect(c.closed!.hides, `${j.to} is the way out`).not.toContain(j.to);
  }
});
test('he is in the hall until he is well out of it', () => {
  const c = CARDS.find((x) => x.id === 'night-market')!, { min, max } = c.closed!.in[0]!, mid = { x: (min.x + max.x) / 2, y: min.y + 1.7, z: (min.z + max.z) / 2 }, edge = { ...mid, x: min.x - .5 };
  expect(hallAt(CARDS, mid, null)?.id).toBe('night-market'); expect(hallAt(CARDS, edge, null)).toBeNull(); expect(hallAt(CARDS, edge, 'night-market')?.id).toBe('night-market'); expect(hallAt(CARDS, { ...edge, x: min.x - 3 }, 'night-market')).toBeNull(); expect(NEAR).toBeGreaterThan(FIRST); expect(ROOM).toBeGreaterThan(200 * MB);
});
test('the hall under the square is as far as its stair, and near again beside it', () => {
  const c = CARDS.find((x) => x.id === 'night-market')!, start = { x: -2.5, y: 251.7, z: 88.5 }, ways = [...(c.ways ?? []), ...(c.joins ?? [])], stair = ways.reduce((a, b) => (b.at.y > a.at.y ? b : a)).at;
  expect(away(start, c.box)).toBeLessThan(12); expect(onFoot(c, start).d).toBeGreaterThan(12); expect(ways.map((w) => w.at)).toContain(onFoot(c, start).to); expect(onFoot(c, { x: stair.x, y: stair.y + 1.7, z: stair.z }).d).toBeLessThan(12);
  const { min, max } = c.box; expect(onFoot(c, { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 }).d).toBe(0);
});
test('while a phone puts him elsewhere in the dark nobody comes in where he was, and what stands there goes; without a cover he plays on there', () => {
  let dark = false; const all = new Map<string, unknown>([['night-market', 'comes']]), eye = { x: 6, y: 251.7, z: 128 }, to = { x: 1, y: 250, z: 192 };
  const dress = (at: typeof to | null): Set<string> => { const d = Object.assign(Object.create(Dress.prototype) as object, { cards: CARDS, all, held: new Held(), files: { tick() {} }, heads: { x: 0, z: 0 }, stood: null, needs: new Set(), under: new Needs(), seconds: 5, away: new Set(), hall: null, bytes: new Map(), weighedAt: new Map(), on: null, busy: true, to: at, city: { phone: true, camera: new THREE.PerspectiveCamera(), covered: () => dark, game: () => null } }) as unknown as { heldBack(e: typeof eye): void; away: Set<string> }; d.heldBack(eye); return d.away; };
  const own = whose({ ...to, y: 251.7 }, null)!.id; let out = dress(to); expect(own).toBe('shutter-street'); expect(out.has(own)).toBe(false); expect(out.has('dragon-gate'), 'he still walks there').toBe(false);
  dark = true; out = dress(to); expect(out.has('dragon-gate'), 'where he was').toBe(true); expect(out.has('night-market')).toBe(true); expect(out.has(own)).toBe(false); expect(CARDS.filter((c) => !out.has(c.id) && !all.has(c.id) && !/gates|skyline/.test(c.id)).length).toBeLessThanOrEqual(MORE + 1); expect(dress(null).has('dragon-gate'), 'on foot again').toBe(false);
});
test('on a phone he has arrived where he was put, not somewhere near, or once the cover has gone', () => {
  let dark = true; const to = { x: 1, y: 250, z: 192 }, dress = (phone: boolean) => Object.assign(Object.create(Dress.prototype) as object, { to, till: 60, seconds: 5, dark: false, city: { phone, covered: () => dark } }) as unknown as { to: typeof to | null; seconds: number; arrives(e: typeof to): void };
  const near = { x: 6, y: 251.7, z: 128 }, d = dress(true); d.arrives(near); expect(d.to, 'he still waits 64 m off').toBe(to); d.arrives({ ...to, y: 251.7 }); expect(d.to).toBeNull();
  const shown = dress(true); shown.arrives(near); dark = false; shown.arrives(near); expect(shown.to, 'the cover has gone').toBeNull();
  const open = dress(true); open.arrives(near); expect(open.to, 'no cover yet').toBe(to); open.seconds = 61; open.arrives(near); expect(open.to).toBeNull();
  const desk = dress(false); desk.arrives(near); expect(desk.to, 'a computer as ever').toBeNull();
});
test('while he stands still on a phone nobody comes in who has to go again for having come in', () => {
  /* (Shutter Street, 26 December 2026: the Night Market lies under it, its stair 100 m off on foot. It came and went every 3.5 s for as long as he stood there) */
  const camera = new THREE.PerspectiveCamera(); camera.updateMatrixWorld(); const twice: string[] = []; let halls = 0;
  for (const eye of [{ x: 1, y: 251.7, z: 192 }, ...CARDS.filter((c) => c.open).flatMap((c) => Object.values(c.spots).map(({ at }) => ({ x: at.x, y: at.y + 1.7, z: at.z })))]) {
    const all = new Map<string, unknown>(), came = new Map<string, number>(), city = { phone: true, camera, covered: () => false, game: () => null };
    const d = Object.assign(Object.create(Dress.prototype) as object, { cards: CARDS, all, held: new Held(), files: { tick() {} }, heads: { x: 0, z: 0 }, stood: null, needs: new Set(), under: new Needs(), seconds: 5, away: new Set(), hall: null, bytes: new Map(), weighedAt: new Map(), on: null, busy: true, to: null, city }) as unknown as { seconds: number; heldBack(e: typeof eye): void; next(e: typeof eye): { id: string } | undefined; away: Set<string> };
    for (let i = 0; i < 40; i++, d.seconds += 1) { d.heldBack(eye); for (const id of [...all.keys()]) if (d.away.has(id)) all.delete(id); const n = d.next(eye); if (!n) continue; all.set(n.id, 'comes'); came.set(n.id, (came.get(n.id) ?? 0) + 1); }
    if (CARDS.some((c) => away(eye, c.box) < NEAR && onFoot(c, eye).d > NEAR)) halls++; for (const [id, n] of came) if (n > 1) twice.push(`${id} ${n} times at ${Math.round(eye.x)}, ${Math.round(eye.y)}, ${Math.round(eye.z)}`);
  }
  expect(halls, 'places with such a hall near by').toBeGreaterThan(0); expect(twice).toEqual([]);
}, 60_000);
test('running on a phone he only gets whom he can reach soon, also between two askings', () => {
  const camera = new THREE.PerspectiveCamera(); camera.updateMatrixWorld(); const wrong: string[] = []; let edge = 0;
  for (const [dx, dz] of [[0, -1], [0, 1], [1, 0], [-1, 0]] as const) {
    const eye = { x: 1, y: 251.7, z: 192 }, d = Object.assign(Object.create(Dress.prototype) as object, { cards: CARDS, all: new Map(), held: new Held(), files: { tick() {} }, heads: { x: 0, z: 0 }, stood: null, needs: new Set(), under: new Needs(), seconds: 5, away: new Set(), hall: null, bytes: new Map(), weighedAt: new Map(), on: null, busy: true, to: null, city: { phone: true, camera, covered: () => false, game: () => null } }) as unknown as { seconds: number; heldBack(e: typeof eye): void; next(e: typeof eye): (typeof CARDS)[number] | undefined };
    for (let i = 0; i < 600; i++, eye.x += dx * .1, eye.z += dz * .1, d.seconds += 1 / 60) { if (i % 15 === 0) d.heldBack(eye); else if (CARDS.some((c) => away(eye, c.box) < NEAR && away({ x: eye.x - dx * .1, y: eye.y, z: eye.z - dz * .1 }, c.box) >= NEAR)) edge++; const n = d.next(eye); if (n && n.id !== whose(eye, null)?.id && onFoot(n, eye).d > BESIDE + 2) wrong.push(`${n.id}, ${onFoot(n, eye).d.toFixed(0)} m off`); }
  }
  expect(edge, 'some come within 90 m between two askings').toBeGreaterThan(0); expect([...new Set(wrong)]).toEqual([]);
});
