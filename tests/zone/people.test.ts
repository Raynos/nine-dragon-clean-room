import { expect, test } from 'vitest';
import { Crowd } from '../../src/town/crowd';
import { brings, LampsHeld, lampsOf, planOf, shares, street, type People } from '../../src/zone/people';
import { workDye } from '../../src/crowd/wardrobe';
import { SPOTS } from '../../src/zone/city/district';
import { cityIs } from '../../src/zone/city/now';
import part, { footing } from '../../src/zone/open/people';
import type { Zone } from '../../src/zone/open';
import type { Live } from '../../src/crowd/view';

const at = (x: number, z: number) => ({ x, y: 0, z }), hero = at(0, 0);
const two: People = { stands: [{ id: 'cook', at: at(3, 0), facing: 0, does: 'calls' }, { id: 'eats', at: at(-3, 0), facing: 0, does: 'eat', away: [at(-30, 0)] }], rounds: [{ id: 'porter', along: [at(0, 5), at(0, 15), at(5, 15)], carries: 'pole', stops: [{ at: 0, secs: 1 }, { at: 2, secs: 2, does: 'phone' }] }] };
const world = { hero, vel: hero, rain: 0, danger: [], keep: [], ready: () => true, feel: () => 0 };
const run = (crowd: Crowd, secs: number, w: Parameters<Crowd['tick']>[1] = world): void => { for (let i = 0; i < secs * 30; i++) crowd.tick(1 / 30, w); };

test('who walks there and back stops at both ends, with what each stop asks for', () => {
  const { plan, own } = planOf(two, 'here'), p = plan.residents[2]!; expect(p.walks.map((w) => Math.round(w.length))).toEqual([15, 15]);
  expect(own.get('here/porter')!.at.map((h) => h.pose)).toEqual(['pole', 'phone']); expect(own.get('here/cook')!.at[0]!.pose).toBe('calls');
});
test('they run from a fight and are back at their places when it is over', () => {
  const crowd = new Crowd(); crowd.add(planOf(two, 'here').plan); run(crowd, 2); const eats = [...crowd.awake].find((a) => a.who.id === 'here/eats')!; expect(eats.pos.x).toBeCloseTo(-3, 1);
  run(crowd, 5, { ...world, danger: [{ x: 0, y: 0, z: 0, r: 1 }] }); expect(eats.pos.x).toBeLessThan(-10); run(crowd, 60); expect(eats.pos.x).toBeCloseTo(-3, 1);
});
test('whoever is near him when a place opens stands there before anything ticks, under the cover', async () => {
  const scene = {}, { at } = SPOTS['west-market/bridge']!; let more: () => readonly Live[] = () => []; shares(scene, { joins(m) { more = m; } });
  const o = { place: 'city', ground: { id: 'city' }, game: { scene, marks: SPOTS, hero: { pos: at, vel: { x: 0, y: 0, z: 0 } } }, clock: { between: () => true }, fight: { foes: [], place: { phys: { below: () => null } }, seesAt: () => false }, visit: { city: { campBack: () => 0 } }, mmo: { named: [] } } as unknown as Zone;
  const run = (await part.begin(o))!; for (let i = 0; i < 9; i++) { run.early!(); await new Promise((r) => setTimeout(r, 40)); } expect(more().length).toBeGreaterThan(15); for (const a of more()) expect(Number.isFinite(a.pos.x + a.pos.y + a.pos.z + a.vel.x + a.vel.z + a.facing), a.who.id).toBe(true); run.end!();
});
test('the districts\' people come once, with the city, and not again for the district he is in, whatever its ground is called', async () => {
  const scene = {}, at = SPOTS['west-market/bridge']!.at; let more: () => readonly Live[] = () => []; shares(scene, { joins(m) { more = m; } });
  const zone = (o: object): Zone => ({ place: 'city', ground: { id: 'city' }, game: { scene, marks: SPOTS, hero: { pos: at, vel: { x: 0, y: 0, z: 0 } } }, clock: { between: () => true }, fight: { foes: [], seesAt: () => false, place: { phys: { cast: () => null, below: () => null } } }, ...o }) as unknown as Zone;
  const run = await part.begin(zone({})); await new Promise((r) => setTimeout(r)); for (let i = 0; i < 90; i++) { run!.tick!(1 / 30); if (i < 9) await new Promise((r) => setTimeout(r, 40)); }
  const ids = more().map((a) => a.who.id); expect(ids.length).toBeGreaterThan(15); expect(new Set(ids).size).toBe(ids.length);
  expect(await part.begin(zone({ inside: true, place: 'called-otherwise', ground: { id: 'called-otherwise' } }))).toBeUndefined();
  expect(await part.begin(zone({ inside: true, ground: { id: 'called-otherwise', people: { stands: [], rounds: [] } } })), 'nor when its Ground has a list too').toBeUndefined();
});

test('a district\'s people come only once all of its look stands there', async () => {
  const scene = {}, at = SPOTS['west-market/bridge']!.at; let more: () => readonly Live[] = () => [], there = false; shares(scene, { joins(m) { more = m; } });
  const o = { place: 'city', ground: { id: 'city' }, game: { scene, marks: SPOTS, hero: { pos: at, vel: { x: 0, y: 0, z: 0 } } }, clock: { between: () => true }, fight: { foes: [], seesAt: () => true, place: { phys: { cast: () => null, below: () => null } } } } as unknown as Zone;
  cityIs({} as never, { where: () => null, round: async () => {}, stands: (id) => there && id === 'west-market', phone: false, indoors() {}, power: () => false, weather: { now: 0, dry: () => false, begins() {} } });
  try {
    const run = await part.begin(o), ticks = async (): Promise<void> => { for (let i = 0; i < 90; i++) { run!.tick!(1 / 30); if (i < 9) await new Promise((r) => setTimeout(r, 40)); } };
    await ticks(); expect(more()).toEqual([]); there = true; await ticks(); const ids = more().map((a) => a.who.id); expect(ids.length).toBeGreaterThan(5); expect(ids.every((id) => id.startsWith('west-market/'))).toBe(true);
  } finally { cityIs(null); }
});

test('a district brings people of its own: once its look stands, while he is near them, and until they are sent away', async () => {
  const scene = {}, pos = { x: 500, y: 0, z: 500 }; let more: () => readonly Live[] = () => [], there = false, asked = 0; shares(scene, { joins(m) { more = m; } });
  const o = { place: 'city', ground: { id: 'city' }, game: { scene, marks: SPOTS, hero: { pos, vel: { x: 0, y: 0, z: 0 } } }, clock: { between: () => true }, fight: { foes: [], seesAt: () => true, place: { phys: { cast: () => null, below: () => null } } } } as unknown as Zone, pair = [{ who: { id: 'hall/he' } }, { who: { id: 'hall/she' } }] as unknown as Live[];
  const go = brings(scene, { on: 'hall', box: { min: { x: 495, y: 0, z: 495 }, max: { x: 505, y: 5, z: 505 } }, now: () => { asked++; return pair; } }); cityIs({} as never, { where: () => null, round: async () => {}, stands: (id) => there && id === 'hall', phone: false, indoors() {}, power: () => false, weather: { now: 0, dry: () => false, begins() {} } });
  try {
    const run = await part.begin(o), tick = (): readonly string[] => { run!.tick!(1 / 30); return more().map((a) => a.who.id); };
    expect(tick(), 'its look is not in').toEqual([]); there = true; expect(tick()).toEqual(['hall/he', 'hall/she']); expect(tick(), 'not twice').toHaveLength(2);
    pos.y = 30; const before = asked; expect(tick(), 'a street far below').toEqual([]); expect(asked, 'they sleep').toBe(before); pos.y = 0; expect(tick()).toHaveLength(2); go(); expect(tick()).toEqual([]);
  } finally { cityIs(null); }
});

test('who carries something together never has a line of the street; other guests have, and both are still people of the street', async () => {
  const scene = {}, pos = { x: 500, y: 0, z: 500 }; shares(scene, { joins() {} }); const box = { min: { x: 495, y: 0, z: 495 }, max: { x: 505, y: 5, z: 505 } }, who = (id: string): Live => ({ who: { id }, pos: { ...pos } }) as unknown as Live;
  const o = { place: 'city', ground: { id: 'city' }, game: { scene, marks: SPOTS, hero: { pos, vel: { x: 0, y: 0, z: 0 } } }, clock: { between: () => true }, fight: { foes: [], seesAt: () => true, place: { phys: { cast: () => null, below: () => null } } } } as unknown as Zone, bearers = [who('hall/bears')], others = [who('hall/looks-on')];
  const goes = [brings(scene, { on: 'hall', box, mute: true, now: () => bearers }), brings(scene, { on: 'hall', box, now: () => others })]; cityIs({} as never, { where: () => null, round: async () => {}, stands: (id) => id === 'hall', phone: false, indoors() {}, power: () => false, weather: { now: 0, dry: () => false, begins() {} } });
  try { const run = await part.begin(o); run!.tick!(1 / 30); expect(street.mouths!().map((a) => a.who.id)).toEqual(['hall/looks-on']); expect(street.folk!().map((f) => f.id)).toEqual(['hall/bears', 'hall/looks-on']); run!.end?.(); } finally { for (const go of goes) go(); cityIs(null); }
});

test('work clothes are dark, and one coat in about ten is warm', () => {
  const light = (c: readonly number[]): number => Math.max(...c), coats = Array.from({ length: 400 }, (_, i) => workDye(i * 17 + 1).coat), warm = coats.filter((c) => c[0]! > 0.1).length;
  expect(Math.max(...coats.map(light))).toBeLessThan(0.25); expect(warm).toBeGreaterThan(20); expect(warm).toBeLessThan(65);
});

test('nobody steps up on a table that he could look over, but anybody climbs a stair', () => {
  // the paving at 0, a stair of 0.18 from x = 5 on, a table 0.82 high from x = 1 to 2
  const phys = { cast: () => null, below: (x: number, y: number) => ({ t: y - (x >= 5 ? 0.18 : x > 1 && x < 2 ? 0.82 : 0) }) } as unknown as Parameters<typeof footing>[0];
  expect(footing(phys, at(0.9, 0), 1.2, 0)).toBeNull(); expect(footing(phys, at(0.5, 0), 0.8, 0)).toBeCloseTo(0); expect(footing(phys, at(4.9, 0), 5.1, 0)).toBeCloseTo(0.18);
  expect(footing(phys, { x: 5.1, y: 0.18, z: 0 }, 4.9, 0)).toBeCloseTo(0);
});

test('with a wide load on his back they give him more room', () => {
  const gap = (berth?: number): number => { const c = new Crowd(); c.add(planOf({ stands: [{ id: 'cook', at: at(0, 0), facing: 0, does: 'calls' }], rounds: [] }, 'x', { rain: false }).plan); let to = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < 240; i++) c.tick(1 / 30, { hero: at(0.5, 0), vel: at(0, 0), rain: 0, danger: [], keep: [], ready: () => true, feel: () => 0, ...(berth && { berth }) }); for (const a of c.awake) to = a.pos; return Math.hypot(to.x - 0.5, to.z); };
  const usual = gap(); expect(usual).toBeGreaterThan(1.1); expect(gap(1.7)).toBeGreaterThan(usual + 0.3);
});
test('who carries a lamp has it in the left hand, no umbrella up, and it is told where it hangs until they are gone', () => {
  const lit: People = { stands: [{ id: 'waits', at: at(0, 4), facing: 0, lamp: true }, { id: 'cooks', at: at(9, 4), facing: 0, does: 'pot', lamp: true }, { id: 'none', at: at(5, 4), facing: 0 }], rounds: [] }, { own } = planOf(lit, 'here', { rain: true });
  expect(own.get('here/waits')!.at[0]).toEqual({ pose: 'bag', holds: [] }); expect(own.get('here/cooks')!.at[0]!.pose).toBe('pot'); expect([...own.values()].map((h) => !!h.lamp)).toEqual([true, true, false]);
  const scene = {}, held = new LampsHeld(scene), there = lampsOf(scene); held.holds('here/waits', at(0, 4), 0); held.told(); const p = there.get('here/waits')!; expect(p.x).toBeGreaterThan(0.2); expect(p.z).toBeCloseTo(4);
  held.holds('here/waits', at(0, 4), Math.PI / 2); held.told(); expect(there.get('here/waits'), 'the same point').toBe(p); expect(p.z).toBeLessThan(3.8); held.told(); expect(there.size).toBe(0); held.holds('here/waits', at(1, 4), 0); held.told(); expect(there.size).toBe(1);
});

test('who has a name looks the same at each of their places, and is never at two of them at once', async () => {
  const one = { at: { x: 0, y: 0, z: 0 }, facing: 0, voice: 'granny', name: 'Soup seller' } as const, { residents } = planOf({ stands: [{ ...one, id: 'a', hours: [6, 12] }, { id: 'b', at: one.at, facing: 0, voice: 'granny' }, { ...one, id: 'c', hours: [12, 6] }], rounds: [] }, 'x').plan;
  expect(residents[2]!.seed).toBe(residents[0]!.seed); expect(residents[1]!.seed).not.toBe(residents[0]!.seed);
  const at = (h: readonly [number, number] | undefined, t: number): boolean => !h || (h[0] <= h[1] ? t >= h[0] && t < h[1] : t >= h[0] || t < h[1]);
  for (const [path, get] of Object.entries(import.meta.glob<People>('../../src/districts/*/people.ts', { import: 'people' }))) {
    const p = await get(), all = [...(p?.stands ?? []), ...(p?.rounds ?? [])].filter((x) => x.name);
    for (const name of new Set(all.map((x) => x.name))) { const his = all.filter((x) => x.name === name); expect(new Set(his.map((x) => x.voice)).size, `${path}: ${name} has one voice`).toBe(1); for (let t = 0; t < 24; t += 0.25) expect(his.filter((x) => at(x.hours, t)).length, `${path}: ${name} at ${t}`).toBeLessThanOrEqual(1); }
  }
});
test('while a big event goes on, and shortly before, fewer of the gathering are about: they go and come back unseen, and whoever has a place stays', async () => {
  const scene = {}, all: People = { stands: [{ id: 'cook', at: at(3, 0), facing: 0, does: 'calls' }], rounds: [], crowd: { most: 6, during: { fair: [3, 1] }, places: [{ does: 'stands', along: [at(-14, 8), at(14, 8)], many: 6 }] } }; let more: () => readonly Live[] = () => [], sees = true; shares(scene, { joins(m) { more = m; } });
  const zone = { place: 'x', ground: { id: 'x', people: all }, game: { scene, marks: {}, hero: { pos: hero, vel: hero } }, mmo: {}, clock: { between: () => true }, fight: { foes: [], seesAt: () => sees, place: { phys: { cast: () => null, below: () => null } } } } as unknown as Zone, run = (await part.begin(zone))!, are = (): number => { for (let i = 0; i < 40; i++) run.tick!(1 / 30); return more().length; };
  const full = are(); expect(full).toBe(7); street.soon = 'fair'; expect(are(), 'before his eyes').toBe(full); sees = false; expect(are()).toBe(4); street.soon = null; street.event = 'fair'; expect(are()).toBe(4); expect(more().some((a) => a.who.id === 'x/cook')).toBe(true);
  street.event = 'thief'; expect(are(), 'nothing to do with it').toBe(full); street.event = null; run.end!(); expect([...planOf(all, 'x', { phone: true }).own.values()].filter((o) => o.off).length, 'on a phone').toBe(planOf(all, 'x', { phone: true }).own.size - 2);
});
