// The heads of the districts: on the maps from his first step into one on, a last contract at its board, and a mark that leads round and never over a railing.
import { describe, expect, it } from 'vitest';
import people from '../../story/people.json';
import type { Note } from '../../src/mmo/state';
import { Mmo } from '../../src/mmo/state';
import { CARDS, whose } from '../../src/zone/city/district';
import { Grounds, type Ground } from '../../src/zone/grounds';
import { Haul } from '../../src/zone/haul';
import { pinOf, told } from '../../src/zone/open/wardens';
import jobsPart from '../../src/zone/parts/jobs';
import wardensPart from '../../src/zone/parts/wardens';
import { errand } from '../../src/zone/pay';
import { City, Visit } from '../../src/zone/visit';
import { WARDENS, deedOf, levelOf, standsAt, towards } from '../../src/zone/wardens';
import { ring } from '../combat/ring';

const far = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
describe('each of them', () => {
  for (const w of WARDENS) it(`${w.name} stands where the way ends, under his own name, and no step of it is a long one`, () => {
    const card = CARDS.find((c) => c.id === w.district)!; expect(card.open).toBeTruthy(); expect((people as Record<string, { name: string }>)[w.id]!.name).toBe(w.name);
    for (const way of w.ways) { expect(far(way.at(-1)!, card.spots[w.id]!.at)).toBeLessThan(0.6); for (let i = 1; i < way.length; i++) expect(far(way[i - 1]!, way[i]!), `leg ${i}`).toBeLessThan(28); }
    // (whoever goes to where the mark is, and then to where it is next, comes to him: from any corner of any way)
    for (const way of w.ways) for (const from of way) { let p = { ...from }, legs = 0; while (far(p, standsAt(w)) > 1.6 && legs++ < 40) p = { ...towards(w, p) }; expect(far(p, standsAt(w))).toBeLessThan(1.7); }
  });
});
it('keeps him in the head\'s own district all the way there, or the contract and its mark go out under his feet', () => {
  const left: string[] = []; for (const w of WARDENS) for (const [n, way] of w.ways.entries()) { let was: string | null = w.district; for (let i = 1; i < way.length; i++) { const a = way[i - 1]!, b = way[i]!, steps = Math.max(1, Math.ceil(far(a, b) * 2)); for (let k = 0; k <= steps; k++) { const f = k / steps, p = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f }; was = whose(p, was)?.id ?? null; if (was !== w.district) { left.push(`${w.name}, way ${n}, leg ${i}: ${was} at ${Object.values(p).map((v) => v.toFixed(1)).join(', ')}`); break; } } } }
  expect(left).toEqual([]);
});
/** a street of nobody with the name of a district that has a head, and a board or none */
async function open(level: number, { board = true, paid = [] as string[], beaten = false } = {}) {
  const w = WARDENS.find((x) => x.levels[0] === 5)!, visit = new Visit(new City(null), null), r = await ring({ level }), mmo = new Mmo(), notes: Note[] = []; mmo.on((n) => notes.push(n)); Object.assign(visit.earner.person, { level, told: level });
  const haul = new Haul(visit, visit.quests.book.get('m1')!), p = { ...r.hero.pos }, save = visit.file.hero.get(jobsPart); if (beaten) visit.won.heads.push(w.id); for (const id of paid) save.paid[`${w.district}.${id}`] = 0; save.done = Math.max(1, paid.length);
  const job = (id: string) => ({ id: `${w.district}.${id}`, name: id, text: id, of: 1, counts: () => false, at: p }), ground: Ground = { id: w.district, name: 'Street', levels: [4, 6], camps: [], rares: [], jobs: ['a', 'b', 'c', 'd'].map(job), ...(board ? { board: p } : {}) };
  const g = new Grounds(board ? ground : { ...ground, camps: [{ id: 'x', name: 'Camp', level: 4, respawn: 20, mark: { ...p, z: p.z - 40 }, box: { min: { x: p.x - 3, y: p.y - 1, z: p.z - 43 }, max: { x: p.x + 3, y: p.y + 2, z: p.z - 37 } }, bands: [[]] }] }, r.fight, visit, haul, mmo); haul.joins(r.fight);
  return { w, g, visit, haul, mmo, notes, r, names: () => g.choices().map((c) => c.job.name) };
}
describe('the last contract at the board', () => {
  it('hangs there for whoever has done two others or is strong enough, last of three', async () => {
    expect((await open(2)).names()).toEqual(['b', 'c', 'd']); const strong = await open(4); expect(strong.names()).toHaveLength(3); expect(strong.names()[2]).toBe(`The warden: ${strong.w.name}, level 5`);
    const two = await open(2, { paid: ['a', 'b'] }); expect(two.names().at(-1)).toBe(`The warden: ${two.w.name}, level 5`); expect((await open(4, { beaten: true })).names()).not.toContain(strong.names()[2]);
  });
  it('leads him from corner to corner, counts when the head is beaten, pays as much as three, and never hangs there again', async () => {
    const { w, g, visit, haul, mmo, notes, r, names } = await open(6); g.take(`${w.district}.warden`); g.tick(1); const [task] = mmo.tasks; expect(task).toMatchObject({ kind: 'contract', lines: [{ text: `Beat ${w.name}` }] }); expect(task!.at).toEqual(towards(w, r.hero.pos));
    const had = visit.earner.total; visit.beatHead(w.id); haul.gives({ xp: 0, coins: 0 }, w.name, deedOf(w.id)); expect(visit.earner.total - had).toBe(errand('contract', 6).xp * 3); expect(notes.some((n) => n.type === 'task' && n.what === 'done')).toBe(true); expect(names()).not.toContain(`The warden: ${w.name}, level 6`);
  });
  it('without a board still needs two jobs and enough strength, then explicit acceptance', async () => {
    const { w } = await open(5), last = `${w.district}.warden`;
    for (const [level, paid, ready] of [[5, ['a', 'b'], true], [5, ['a'], false], [2, ['a', 'b'], false]] as const) {
      const { g } = await open(level, { board: false, paid: [...paid] });
      g.tick(1); expect(g.job).toBeNull();
      expect(g.choices().some(c => c.job.id === last)).toBe(ready);
      expect(g.take(last)).toBe(ready);
      expect(g.job?.id ?? null).toBe(ready ? last : null);
    }
  });
});
it('cries out no other contract within 30 m of one who stands there, and does once he has left', async () => {
  const { w, g, notes, r } = await open(6), cried = () => notes.filter((n) => n.type === 'task' && n.what === 'new').length, at = standsAt(w); Object.assign(r.hero.pos, { x: at.x + 6, y: at.y, z: at.z });
  expect(g.take(g.choices().find(c => !c.job.warden)!.job.id)).toBe(true);
  g.tick(1); expect(cried()).toBe(0); Object.assign(r.hero.pos, { x: at.x + 40 }); g.tick(1); expect(cried()).toBe(1);
});
it('stands on the maps pale while he is too strong, with a tick once he is beaten, at the level he would have today', () => {
  const w = WARDENS.find((x) => x.levels[0] === 5)!, [low, high] = w.levels; expect(pinOf(w, 1, false)).toMatchObject({ kind: 'boss', name: w.name, level: low, pale: true, district: w.district }); expect(pinOf(w, low - 2, false).pale).toBeUndefined(); expect(pinOf(w, 1, true)).toMatchObject({ done: true });
  expect(levelOf(w, 20)).toBe(high); expect(wardensPart.read({ seen: ['a', 'a', 3] })).toEqual({ seen: ['a'] }); expect(wardensPart.read(null)).toEqual({ seen: [] });
});

it('tells a beaten head once, when all is calm, and none of those he had beaten before he came in', () => {
  const [a, b] = WARDENS as readonly [(typeof WARDENS)[number], (typeof WARDENS)[number]], heads = [a.id, 'somebody of a mission'], had = new Set(heads);
  expect(told(had, heads, true)).toEqual([]); heads.push(b.id); expect(told(had, heads, false)).toEqual([]); expect(told(had, heads, true)).toEqual([b]); expect(told(had, heads, true)).toEqual([]);
});
