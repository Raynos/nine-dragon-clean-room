// Every district as each player finds it: before mission 1, after each of the missions 1 to 6, and after 20. A mission may change a district's card, its people and what lies
// about; whatever names somebody or a place that is gone by then is found here, by district and state.
// (22 December 2026: after mission 6 two contracts of Red Door asked for people who are gone once the theatre lies there, and the whole district threw.)
// Since then a contract, camp or rare that fails is left out by itself (`each`, src/zone/grounds.ts), and the district goes on without it: that is wrong here too.
// What lies there to be found is made as the page makes it, chests and bags and all: one bag in a paint it does not come in took every find of the city with it.
// What the looks themselves do with a finished mission is not seen: they fetch pictures.
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import type { Card } from '../../src/zone/city/district';
import type { DenFoe } from '../../src/foes/dens';
import type { Foe } from '../../src/foes/foe';
import type { Finds } from '../../src/zone/finds';
import { each, eliteOf, type Ground, type Job } from '../../src/zone/grounds';
import type { Book } from '../../src/zone/book';
import type { OwnHooks } from '../../src/zone/hooks';
import type { People } from '../../src/zone/people';
import type { Story } from '../../src/zone/stories/story';

vi.mock('../../src/look/pictures', () => ({ compressed: async () => new THREE.Texture(), pictureAt: async () => new THREE.Texture() }));
// (the shapes of the catalogue come off the disk)
beforeAll(() => { const web = globalThis.fetch; vi.stubGlobal('fetch', async (what: string | URL | Request, how?: RequestInit) => (String(what).startsWith('/') ? new Response(readFileSync(`.${String(what).split('?')[0]!}`)) : web(what, how))); });

type Made = Readonly<Record<string, unknown>>;
const zones = import.meta.glob<Made>('../../src/districts/*/zone.ts'), lists = import.meta.glob<{ people: People }>('../../src/districts/*/people.ts'), irons = import.meta.glob<OwnHooks>('../../src/districts/*/hooks.ts'), stories = import.meta.glob<{ story: Story }>('../../src/one/stories/*/*.ts');
/** those whose zone is put together in look.ts, of these files. The New Tower has none: only its foot stands */
const ELSEWHERE: Readonly<Record<string, (card: Card) => Promise<Ground | null>>> = {
  'dragon-gate': async (card) => { const { jobs } = await import('../../src/districts/dragon-gate/work'), { finds } = await import('../../src/districts/dragon-gate/finds'); return { id: card.id, name: card.name, levels: [1, 3], camps: [], jobs, rares: [], spots: card.spots, finds }; },
  'night-market': async (card) => ({ ...(await import('../../src/night/ground')).GROUND, spots: card.spots }),
  'new-tower': async () => null,
  // (the wheels' hall behind the supper hall: what there is to do in the station is in the zone of ../first-station)
  'first-station-wheels': async () => null,
  // (and the ledge at the end of the Hanging Village's second street)
  'steel-door': async () => null,
};
const why = (e: unknown): string => (e instanceof Error ? `${e.message} ${/src\/[^\s)]+/.exec(e.stack?.split('\n').slice(1).join('\n') ?? '')?.[0] ?? ''}` : String(e));
const STATES = [0, 1, 2, 3, 4, 5, 6, 20], called = (n: number): string => (n ? `after mission ${n}` : 'before mission 1');

/** every number that is none, and every place, name or body that is asked for and not there, however deep. `where` it is, by its names */
function holes(x: unknown, where: string, seen = new Set<unknown>()): string[] {
  if (typeof x === 'number') return Number.isNaN(x) ? [`${where} is no number`] : []; if (!x || typeof x !== 'object' || seen.has(x)) return []; seen.add(x);
  if (Array.isArray(x)) return x.flatMap((y: unknown, i) => (y === undefined ? [`${where}[${i}] is missing`] : holes(y, `${where}[${(y as { id?: string } | null)?.id ?? i}]`, seen)));
  if (Object.getPrototypeOf(x) !== Object.prototype) return [];
  return Object.entries(x).flatMap(([k, y]) => (y === undefined && ['at', 'from', 'mark', 'own', 'kind', 'spot'].includes(k) ? [`${where}.${k} is missing`] : holes(y, `${where}.${k}`, seen)));
}
/** a contract to beat somebody has somebody to beat: one of the camps' men or the rares, as his fight would name him */
const beatable = (job: Job, men: readonly { den: string; foe: Omit<DenFoe, 'at'> }[]): boolean => men.some(({ den, foe }) => { try { return job.counts({ ...foe, ...foe.own, den, kind: foe.kind, rank: eliteOf(foe) ? 'elite' : 'plain' } as unknown as Foe); } catch { return true; /* (it asks for more than a name: that is for its own test) */ } });

function faultsOf(zone: Ground, card: Card, spots: Readonly<Record<string, unknown>>): string[] {
  const wrong = holes({ ...zone, people: undefined }, 'zone'), own = zone.spots ?? {}, has = (n: string): boolean => n in own || n in spots || `${zone.id}/${n}` in spots, twice = (all: readonly { id: string }[], what: string): void => { for (const [i, { id }] of all.entries()) if (all.findIndex((x) => x.id === id) < i) wrong.push(`${what} ${id} is there twice`); };
  const men = [...zone.camps.flatMap((c) => c.bands.flat().map((foe) => ({ den: c.id, foe }))), ...zone.rares.map((r) => ({ den: r.id, foe: r.foe }))]; twice(zone.camps, 'camp'); twice(zone.jobs, 'contract');
  for (const c of zone.camps) { if (!c.bands.length || c.bands.some((b) => !b.length)) wrong.push(`camp ${c.id} has nobody`); }
  for (const j of zone.jobs) if (!j.work && !j.deed && !j.in && !beatable(j, men)) wrong.push(`contract ${j.id}: nobody here counts for it`);
  for (const r of zone.rares) for (const n of r.at) if (!(n in r.spots)) wrong.push(`rare ${r.id} walks to ${n}, which it does not know`);
  for (const [kind, all] of [['view', zone.finds?.views], ['find', zone.finds?.hidden]] as const) for (const f of all ?? []) if (!f.on && !(`${zone.id}/${kind} ${f.id}` in spots) && !(`${kind} ${f.id}` in spots)) wrong.push(`${kind} ${f.id} has no place: ${card.id}/card.ts has no spot '${kind} ${f.id}'`);
  for (const k of zone.keepers ?? []) if (!has(k)) wrong.push(`the counter ${k} has no spot`);
  return wrong;
}
/** a story is made in stages: whatever waits for a mission nobody can play yet may still lack its places */
function faultsOfStory({ story }: { story: Story }, book: Book, playable: (mission: string) => boolean): string[] {
  const wrong = holes(story.places, 'places'), quest = book.get(story.quest); if (!quest) return [`there is no quest ${story.quest}`]; if (!(story.giver in story.roles) && !story.before) wrong.push(`its giver ${story.giver} has no role`);
  // (what a story has left in another district has no step of it there)
  if (!story.traces) for (const { id, goal, waits } of quest.steps) {
    if (waits && 'done' in waits && !playable(waits.done)) break; /* (a story that leads into another district has a file for each part of the way) */ if (story.tells && !story.tells(id)) continue; const at = goal.at === undefined ? null : String(goal.at);
    if (at !== null && !(at in story.places) && !(at in story.roles) && !story.acts?.[id]) wrong.push(`step ${id} is at ${at}, which is none of its places and nobody in it`);
  }
  return [...wrong, ...holes(story.stands ?? {}, 'stands')];
}

/** all that the city says it goes on without, while `warns` hears it */
const without = (warns: { mock: { calls: unknown[][] } }): string[] => warns.mock.calls.map((c) => c.map((x) => (x instanceof Error ? why(x) : String(x))).join(' ')).filter((w) => w.startsWith('the city goes on without'));
afterEach(() => { vi.restoreAllMocks(); });

test('a contract that fails is left out and named, and the others stay', () => {
  const warns = vi.spyOn(console, 'warn').mockImplementation(() => {}), gone = (): never => { throw new Error('nobody is there'); };
  expect(each('red-door', 'contract', { a: (id) => id, b: gone, c: (id) => id })).toEqual(['a', 'c']); expect(without(warns)).toEqual([expect.stringMatching(/^the city goes on without the contract b of red-door: nobody is there/)]);
});

test('one find, view or iron that fails is left out and named, and the others stay', async () => {
  const warns = vi.spyOn(console, 'warn').mockImplementation(() => {}), { makes } = await import('../../src/zone/open/explore'), { Physics } = await import('../../src/core/physics'), { ownHooks } = await import('../../src/zone/hooks');
  const on = { at: { x: 0, y: 0, z: 0 }, facing: 0 }, holds = { pockets: 1 }, view = { name: 'V', from: 0, to: 1, shows: 9, down: 0 }, bags = [{ id: 'good', look: 'bundle', paint: 'red', on, holds }, { id: 'olive', look: 'bundle', paint: 'olive', on, holds }, { id: 'lost', look: 'bundle', holds }, { id: 'chest', look: 'iron-chest', on, holds }] as const;
  const { all, posts, bags: mesh, laid } = await makes('somewhere', { hidden: bags, views: [{ ...view, id: 'here', on }, { ...view, id: 'nowhere' }] as never }, {}, await Physics.create(), () => false);
  expect(all.map((x) => x.h.id)).toEqual(['good', 'chest']); expect(posts.map((x) => x.v.id)).toEqual(['here']); expect(mesh).toBeTruthy(); expect(laid!.triangles).toBeGreaterThan(0);
  const iron = { id: 'a', at: [0, 1, 0], turn: 0, floor: 1 } as const, own = await ownHooks({ 'x/one/hooks.ts': async () => ({ hooks: [iron, { ...iron, id: 'b', floor: NaN }] }), 'x/two/hooks.ts': async () => { throw new Error('gone'); } });
  expect(own.map(([id, o]) => [id, o.hooks!.map((h) => h.id)])).toEqual([['one', ['a']]]); expect(without(warns)).toHaveLength(5);
});

for (const n of STATES) test(`${called(n)}, every district finds the people and the places it names`, async () => {
  // (all files anew: most read their card once, when they are loaded, and in the game that is after the save is known)
  const warns = vi.spyOn(console, 'warn'); vi.resetModules(); const { CARDS, EVERY, SPOTS, settle } = await import('../../src/zone/city/district'), done = (id: string): boolean => Number(id.slice(1)) <= n; settle(done); settle(done, EVERY.filter((c) => c.waits));
  const { planOf } = await import('../../src/zone/people'), { story } = await import('../../src/zone/book'), { SEEN } = await import('../../pages/one/missions'), { makes } = await import('../../src/zone/open/explore'), { Physics } = await import('../../src/core/physics'), { ownHooks } = await import('../../src/zone/hooks'), empty = await Physics.create(), wrong: string[] = [], camps = new Set<string>(), beaten: [string, string][] = [];
  const say = (id: string, all: readonly string[]): void => { for (const w of all) wrong.push(`${id}, ${called(n)}: ${w}`); };
  for (const card of EVERY) {
    const { id } = card, get = zones[`../../src/districts/${id}/zone.ts`], list = lists[`../../src/districts/${id}/people.ts`], spots = { ...SPOTS, ...Object.fromEntries(Object.entries(card.spots).map(([k, m]) => [`${id}/${k}`, m])) };
    say(id, holes(card.spots, 'spots'));
    try {
      if (!get && !ELSEWHERE[id]) throw new Error('it has no zone.ts. If its zone is put together elsewhere, say so in ELSEWHERE in this test');
      const made = await get?.() as { zone?: Ground; zoneNow?: () => Ground } | undefined, zone = made ? made.zoneNow?.() ?? made.zone : await ELSEWHERE[id]!(card); if (!zone && zone !== null) throw new Error('its zone.ts exports neither zone nor zoneNow');
      if (zone) { say(id, faultsOf(zone, card, spots)); for (const c of zone.camps) camps.add(c.id); if (zone.people) planOf(zone.people, id); if (zone.finds) await makes(id, zone.finds, { ...spots, ...Object.fromEntries(Object.entries(spots).filter(([k]) => k.startsWith(`${zone.id}/`)).map(([k, m]) => [k.slice(zone.id.length + 1), m])) }, empty, () => false); }
    } catch (e) { say(id, [`its zone does not load, and the whole district is gone: ${why(e)}`]); }
    if (list) try { const { people } = await list(); say(id, holes(people, 'people')); planOf(people, id); for (const p of [...people.stands, ...people.rounds]) if (p.beaten) beaten.push([`${id}, ${called(n)}: ${p.id}`, p.beaten[0]]); } catch (e) { say(id, [`its people do not load: ${why(e)}`]); }
  }
  for (const [who, camp] of beaten) if (!camps.has(camp)) wrong.push(`${who} comes when the camp ${camp} is beaten, and there is none`);
  await ownHooks(irons);
  // (whatever was left out was named as it was loaded)
  wrong.push(...without(warns).map((w) => `${called(n)}, ${w}`));
  const book = story(); for (const [path, get] of Object.entries(stories)) { const id = path.split('/').slice(-2).join('/'); try { say(id, faultsOfStory(await get(), book, (m) => SEEN.includes(m))); } catch (e) { say(id, [`the story does not load: ${why(e)}`]); } }
  expect(CARDS.length).toBeGreaterThan(10); expect(wrong).toEqual([]);
}, 150_000);
