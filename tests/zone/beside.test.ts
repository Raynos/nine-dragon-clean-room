// What a district has to give is offered to whoever stands before it, whichever district's box he is in (src/zone/city/beside.ts, Open.enters): he is put at
// every find, viewpoint, counter and board of every open district, by the rule the city itself goes by, and asked what he can press there.
// (23 December 2026: a chest of Red Door stood 4 m outside its box and offered nothing, and so did what lay in a neighbour's box.)
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { beforeAll, expect, test, vi } from 'vitest';
import type { Vec } from '../../src/core/hook';
import type { Card } from '../../src/zone/city/district';
import type { Ground } from '../../src/zone/grounds';
import type { Base, Part, Zone } from '../../src/zone/open';
import type { Story, Tools } from '../../src/zone/stories/story';

vi.mock('../../src/look/pictures', () => ({ compressed: async () => new THREE.Texture(), pictureAt: async () => new THREE.Texture() }));
/* (who stands behind a counter is not asked for here: only that something is to be had before it) */
vi.mock('../../src/zone/shops/stand', async (real) => ({ ...(await real<object>()), faces() {} }));
beforeAll(() => { const web = globalThis.fetch; vi.stubGlobal('fetch', async (what: string | URL | Request, how?: RequestInit) => (String(what).startsWith('/') ? new Response(readFileSync(`.${String(what).split('?')[0]!}`)) : web(what, how))); });

const zones = import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../src/districts/*/zone.ts');
const stories = import.meta.glob<{ story: Story }>('../../src/one/stories/*/*.ts');
/** says yes to everything and does nothing: a story's stage without bodies, scene and sounds */
const nothing: never = new Proxy(function () {}, { get: (_, k) => (k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : k === Symbol.toPrimitive ? () => 0 : nothing), apply: () => nothing, construct: () => nothing, set: () => true }) as never;
/** where whoever has a story to give stands before it is taken; null: he comes in later, or the story sets him down in another way */
async function giverOf(story: Story): Promise<Vec | null> {
  let at: Vec | null = null; const cast = new Proxy({}, { get: (_, k) => (k === 'put' ? (who: string, p: { x: number; y?: number; z: number }) => { if (who === story.giver) at = { x: p.x, y: p.y ?? 0, z: p.z }; return nothing; } : nothing) });
  const quests = new Proxy({}, { get: (_, k) => (k === 'on' || k === 'done' || k === 'late' ? () => false : k === 'open' || k === 'holds' ? () => true : k === 'step' ? () => null : nothing) }), visit = new Proxy({}, { get: (_, k) => (k === 'quests' ? quests : nothing) });
  const o = new Proxy({}, { get: (_, k) => (k === 'visit' ? visit : nothing) }), t = new Proxy({}, { get: (_, k) => (k === 'cast' ? cast : k === 'o' ? o : nothing) }) as Tools;
  try { await story.begin?.(t); } catch { /* (a stage of its own that needs more: its giver may stand all the same) */ } try { story.sets(t, null); } catch { /* */ } return at;
}
const breath = (): Promise<void> => new Promise((ok) => setTimeout(ok));
const world = async () => {
  const [{ Open }, { Visit, City }, { Haul }, { Mmo }, { ring }] = await Promise.all([import('../../src/zone/open'), import('../../src/zone/visit'), import('../../src/zone/haul'), import('../../src/mmo/state'), import('../combat/ring')]);
  const visit = new Visit(new City(null), null), haul = new Haul(visit, visit.quests.book.get('m1')!), mmo = new Mmo(), r = await ring({ level: 1 }); Object.assign(visit.earner.person, { level: 8, told: 8 });
  Object.defineProperty(r.fight, 'fighting', { value: false, configurable: true });
  const begin = async (marks: object, parts: readonly Part[]) => Open.begin({ place: 'city', game: { hero: r.hero, scene: new THREE.Scene(), light: {}, extras: new Set(), marks, camera: new THREE.PerspectiveCamera(), hand: { isHeld: () => false }, sound() {} }, ground: { id: 'city', name: 'City', levels: [1, 1], camps: [], jobs: [], rares: [] }, visit, fight: r.fight, input: null, clock: visit.city.clock, mmo, haul, soon() {}, menu() {}, window() {}, mission() {}, missions: [], goes() {} } as unknown as Base, parts);
  return { r, mmo, begin };
};

for (const n of [7, 20]) test(`after mission ${n}, everything to be had in an open district is offered to whoever stands before it`, async () => {
  vi.resetModules(); vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { CARDS, SPOTS, settle, whose } = await import('../../src/zone/city/district'), { Beside } = await import('../../src/zone/city/beside'); settle((id) => Number(id.slice(1)) <= n);
  const all: { card: Card; zone: Ground }[] = [];
  for (const card of CARDS) {
    const get = zones[`../../src/districts/${card.id}/zone.ts`], made = await get?.(), zone = made ? made.zoneNow?.() ?? made.zone : card.id === 'dragon-gate' ? { id: card.id, name: card.name, levels: [1, 3] as const, camps: [], jobs: [], rares: [], spots: card.spots, finds: (await import('../../src/districts/dragon-gate/finds')).finds } : undefined;
    // (its gangs are not asked for here, and nobody else's test is to fail for them)
    if (zone) all.push({ card, zone: { ...zone, camps: [], rares: [], people: undefined } });
  }
  // (the half mocked counter comes in by itself first: four parts that ask for it at the same moment got it half filled, as soon as every file was ready at once)
  await import('../../src/zone/shops/stand');
  const parts = await Promise.all([import('../../src/zone/open/explore'), import('../../src/zone/open/shops'), import('../../src/zone/open/food'), import('../../src/zone/open/clothes')]).then((x) => x.map((m) => m.default as Part));
  // (The board hangs on the part of the gangs, which runs in its own district only, until two gangs' parts can share a fight: here it is asked for as that part
  //  offers it. So a board in a neighbour's box is found here.
  const board: Part = { id: 'board', begin(o: Zone) { if (o.ground.board) o.offers([{ id: 'work', at: o.ground.board, reach: 2.4, word: 'Look for work', press() {} }]); } };
  const { r, mmo, begin } = await world(), open = await begin(SPOTS, [...parts, board]), near = new Beside(), cards = all.map((x) => x.card);
  const stands = async (p: Vec): Promise<void> => { Object.assign(r.hero.pos, p); open.enters(all.find((x) => x.card === whose(p, null, cards))?.zone ?? null, near.at(p, all)); open.tick(1 / 60); };
  const offered = async (p: Vec): Promise<string | null> => { await stands(p); for (let i = 0; i < 200; i++) { const u = open.playing.use!(); if (u && Math.hypot(u.at.x - p.x, u.at.y - p.y, u.at.z - p.z) < 0.01) return u.word; await breath(); } return open.playing.use!()?.word ?? null; };
  const silent: string[] = []; let asked = 0;
  for (const { card, zone } of all) {
    if (!card.open) continue; const { finds } = zone, at = (kind: string, f: { id: string; on?: { at: Vec } }): Vec => (f.on ?? zone.spots?.[`${kind} ${f.id}`] ?? card.spots[`${kind} ${f.id}`])!.at;
    const things: [string, Vec, string?][] = [...(finds?.hidden ?? []).map((f): [string, Vec, string] => [`find ${f.id}`, at('find', f), 'Open']), ...(finds?.views ?? []).map((v): [string, Vec, string] => [`view ${v.id}`, at('view', v), 'Look out']), ...(zone.board ? [['board', zone.board, 'Look for work'] as [string, Vec, string]] : [])];
    // (its counters are where its own parts put a pin, asked while he is in it)
    open.enters(zone); open.tick(1 / 60); for (let i = 0; i < 20; i++) await breath(); open.tick(1 / 60); for (const m of mmo.marks) if ((m.kind === 'shop' || m.kind === 'food') && !m.id.includes('/')) things.push([m.id, { ...m.at }]);
    for (const [name, p, word] of things) { asked++; const is = await offered(p); if (is === null || (word && is !== word)) silent.push(`${card.id}: ${name} says ${is ?? 'nothing'} at ${p.x}, ${p.y}, ${p.z}, in ${whose(p, null, cards)?.id ?? 'no box'}`); }
  }
  // (a story runs in its own district and in the other parts of that one, as long as something of it is near: whoever has it to give stands there, or nobody could speak to him)
  const whole = (id?: string): string | undefined => CARDS.find((c) => c.id === id)?.partOf ?? id;
  let givers = 0; for (const [path, get] of Object.entries(stories)) { const id = path.split('/').at(-2)!, c = CARDS.find((x) => x.id === id), { story } = await get(); if (!c?.open || !story || story.untried || /* (a street of its own, and none is left) */ story.inside === false) continue; const p = await giverOf(story); if (!p) continue; givers++; const is = whose(p, null, cards)?.id; if (is !== id && !(whole(is) === whole(id) && new Beside().at(p, all).some((g) => g.id === id))) silent.push(`${id}: whoever gives ${story.quest} stands at ${p.x}, ${p.y}, ${p.z}, in ${is ?? 'no box'}`); }
  open.end(); console.info(`after mission ${n}: ${asked} places asked, ${givers} givers`); expect(silent).toEqual([]); expect(asked).toBeGreaterThan(60); expect(givers).toBeGreaterThan(4);
}, 120_000);

test('a neighbour counts from 12 m on and until 16 m, and never while it is shut', async () => {
  const { Beside } = await import('../../src/zone/city/beside'), at = (x: number): Vec => ({ x, y: 0, z: 0 }), box = { min: at(0), max: at(1) }, card = { id: 'a', number: 1, name: 'A', box, spots: {}, open: true } as Card, zone = { id: 'a', name: 'A', levels: [1, 1], camps: [], jobs: [], rares: [], spots: { chest: { at: at(0), facing: 0 } } } as Ground;
  const b = new Beside(), is = (x: number, c = card): number => b.at(at(x), [{ card: c, zone }]).length; expect([13, 11, 15, 17, 15].map((x) => is(x))).toEqual([0, 1, 1, 0, 0]); expect(is(1, { ...card, open: undefined })).toBe(0);
});

test('whoever walks to and fro over that line keeps the neighbour, and it goes 20 s after he has left it, or at once when he is far away', async () => {
  const { Beside, BESIDE } = await import('../../src/zone/city/beside'), at = (x: number): Vec => ({ x, y: 0, z: 0 }), card = { id: 'a', number: 1, name: 'A', box: { min: at(0), max: at(1) }, spots: { door: { at: at(0), facing: 0 } }, open: true } as unknown as Card, zone = { id: 'a', name: 'A', levels: [1, 1], camps: [], jobs: [], rares: [] } as Ground;
  const b = new Beside(), is = (x: number, t: number): number => b.at(at(x), [{ card, zone }], undefined, t).length; for (let t = 0; t < 120; t += 2) expect(is(t % 8 < 4 ? 10 : 24, t)).toBe(1);
  expect(is(10, 120)).toBe(1); expect(is(24, 120 + BESIDE.stays)).toBe(1); expect(is(24, 121 + BESIDE.stays)).toBe(0); expect(is(14, 142)).toBe(0); expect(is(10, 143)).toBe(1); expect(is(BESIDE.gone + 1, 144)).toBe(0);
});

test('a part that may runs for the neighbour too, keeps running over the border, and the others wait for their own', async () => {
  const log: string[] = [], part = (id: string, beside?: true): Part => ({ id, ...(beside && { beside }), begin(o) { if (!o.inside) return; log.push(`+${id} ${o.place}`); o.marks([{ id: 'cook', kind: 'food', at: { x: 0, y: 0, z: 0 }, name: 'C' }]); return { tick() { if (id === 'finds') says.set(o.place, !!o.beside); }, end() { log.push(`-${id} ${o.place}`); } }; } }), says = new Map<string, boolean>();
  const { mmo, begin } = await world(), open = await begin({}, [part('finds', true), part('gangs')]), ground = (id: string): Ground => ({ id, name: id, levels: [1, 1], camps: [], jobs: [], rares: [] }), [a, b] = [ground('a'), ground('b')], goes = async (g: Ground | null, near: readonly Ground[]): Promise<void> => { log.length = 0; for (let i = 0; i < 5; i++) { open.enters(g, near); open.tick(1 / 60); await breath(); } };
  await goes(a, [a]); expect(log).toEqual(['+finds a', '+gangs a']);
  await goes(a, [a, b]); expect(log).toEqual(['+finds b']); expect([...says]).toEqual([['a', false], ['b', true]]); expect(mmo.marks.map((m) => m.id)).toEqual(['cook', 'cook', 'b/cook']);
  await goes(b, [a, b]); expect(log).toEqual(['-gangs a', '+gangs b']); expect([...says]).toEqual([['a', true], ['b', false]]);
  await goes(null, [b]); expect(log).toEqual(['-finds a', '-gangs b']); await goes(null, []); expect(log).toEqual(['-finds b']); open.end();
});

test('a part that asks for the whole goes on in another part of the same district, and nowhere else', async () => {
  const log: string[] = [], tales: Part = { id: 'tales', beside: 'whole', begin(o) { if (!o.inside) return; log.push(`+${o.place}`); return { end() { log.push(`-${o.place}`); } }; } };
  const { begin } = await world(), open = await begin({}, [tales]), ground = (id: string): Ground => ({ id, name: id, levels: [1, 1], camps: [], jobs: [], rares: [] }), [door, stair, road] = [ground('red-door'), ground('stair-below-red-door'), ground('station-road')];
  const goes = async (g: Ground, near: readonly Ground[]): Promise<void> => { log.length = 0; for (let i = 0; i < 5; i++) { open.enters(g, near); open.tick(1 / 60); await breath(); } };
  await goes(door, [door, stair, road]); expect(log).toEqual(['+red-door', '+stair-below-red-door']); await goes(stair, [door, stair, road]); expect(log).toEqual([]);
  await goes(road, [door, stair, road]); expect(log.sort()).toEqual(['+station-road', '-red-door', '-stair-below-red-door']); open.end();
});
