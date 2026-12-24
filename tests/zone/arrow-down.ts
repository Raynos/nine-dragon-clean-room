// The arrow never points at a floor more than 4 m under him unless a way really leads down there. Asked for the goals of all missions in the city: from the goal before, and from the places round the goal where
// somebody may stand. (24 December 2026: it pointed off the roof homes, off a ledge over the river, and out of a ditch into the opening beneath it; each time a player stood there until he gave up.)
//
// Whoever stands on a roof or a ledge from where nothing leads on can only leap: there it may point down. That is not counted here. A third of them in each of arrow-down-1, -2 and -3.
import { expect, it } from 'vitest';
import { Mmo } from '../../src/mmo/state';
import { Wide, WIDE } from '../../src/ways/wide';
import { CARDS } from '../../src/zone/city/district';
import part from '../../src/zone/open/road';
import { all, gap, nav, spot, ways } from './follows';

type V3 = { x: number; y: number; z: number };
interface Place { name: string; at: V3 }
/** m under him: more than a leap down that hurts nobody */ const DEEP = 4;
/** so many places round each goal, and no nearer to it (m) */ const ROUND = 3, NEAR = 12;
/** s of the game the arrow gets to find its way */ const WAITS = 5;
const PARTS = 3;

export const asks = (third: number): void => { it('never points deep under him where no way leads down', async () => {
  for (const id of ways.ids) all.gates(id, ways.gates(id)); const goals: Place[] = [], home = spot('dragon-gate', 'stop'), hub = all.pieceAt(home, 4)!; expect(hub).toBeTruthy();
  for (const load of Object.values(import.meta.glob<{ story?: { quest: string; places?: Record<string, V3> } }>('../../src/one/stories/city/*.ts'))) { const { story } = await load(); if (story && /^m\d+$/.test(story.quest)) for (const [name, at] of Object.entries(story.places ?? {})) goals.push({ name: `${story.quest} ${name}`, at }); }
  const nth = (g: Place): number => Number(g.name.slice(1).split(' ')[0]); goals.sort((a, b) => nth(a) - nth(b)); expect(goals.length).toBeGreaterThan(50);
  const spots: Place[] = CARDS.filter((c) => c.open).flatMap((c) => Object.entries(c.spots).map(([name, { at }]) => ({ name: `${c.id}/${name}`, at }))), wrong: string[] = []; let asked = 0;
  for (const [i, goal] of goals.entries()) {
    /* (what only a beat ends lies in the air, where he never stands: 'garden-ballroom', 'sung-balcony') */ if (i % PARTS !== third - 1 || !all.pieceAt(goal.at, 4)) continue; const from = [...(i ? [goals[i - 1]!] : []), ...spots.filter((s) => gap(s.at, goal.at) > NEAR).sort((a, b) => gap(a.at, goal.at) - gap(b.at, goal.at)).slice(0, ROUND)];
    for (const { name, at } of from) {
      const on = all.nearest(at, 2), piece = on && all.pieceAt(on, 1); if (!on || !piece || !all.trips.plan(on, piece, home, hub)) continue; asked++;
      const hero = { pos: { ...on }, grounded: true }, round = new Wide(nav, ways, WIDE.reach), mmo = new Mmo(); while (!round.tick(hero.pos)); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal.at }]);
      const run = (await part.begin({ game: { hero }, mmo, fight: { nav: { far: nav, trips: all.trips } }, visit: { quests: { done: () => true } } } as never))!; for (let s = 0; s < WAITS; s += 0.25) { run.tick!(0.25); nav.work(12_000); } const shown = mmo.roads[0]?.at; for (const id of nav.loaded) nav.drop(id);
      if (!shown || shown.y > on.y - DEEP) continue; const there = all.pieceAt(shown, 2); if (there && all.trips.plan(on, piece, shown, there)) continue;
      // (a lift goes down there)
      if (CARDS.some((c) => c.open && c.rides?.some((ends) => ends.some((e) => gap(e, shown) < 3)))) continue; const say = (v: V3): string => `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.z.toFixed(1)}`; wrong.push(`from ${name} ${say(on)} to ${goal.name}: ${say(shown)}`);
    }
  }
  expect(asked).toBeGreaterThan(40); expect(wrong).toEqual([]);
}, 300_000); };
