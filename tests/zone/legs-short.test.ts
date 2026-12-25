// No leg of the main story takes him over twice its shortest way: from place to place of each mission, and from the travel stop next to its first one, after nothing but the arrow. He starts a step beside
// it as well, and the floors answer as late as in the page. (On the way home in mission 2 the rough answer said "round by the square" and the late one "down the stair", and he ran to and fro between them, 25 December 2026)
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { CARDS } from '../../src/zone/city/district';
import { Mmo } from '../../src/mmo/state';
import { Wide } from '../../src/ways/wide';
import part from '../../src/zone/open/road';
import type { Story } from '../../src/zone/stories/story';
import { all, follows, gap, nav, ways } from './follows';

const STORIES = import.meta.glob<{ story?: Story }>('../../src/one/stories/city/*.ts'), /** m: a shorter leg says nothing, a longer one is walked in road-all.test.ts */ NEAR = 12, FAR = 160, /** m that a start beside the way and a look round may cost */ SPARE = 12, /** floors in a quarter of a second */ LATE = 4500;
const stops = CARDS.filter((c) => c.open && !c.story).flatMap((c) => Object.keys(c.stops ?? {}).flatMap((n) => c.spots[n]?.at ?? [])), long = (way: readonly Vec[]): number => way.reduce((l, p, i) => l + (i ? gap(way[i - 1]!, p) : 0), 0);
/** (those of 25 December 2026) */ const KNOWN: [string, Vec, Vec][] = [['the tower\'s door to Mrs Fong', { x: 70.6, y: 250, z: 130.3 }, { x: 4.3, y: 226, z: 94.6 }], ['down the Tower Stair', { x: 66, y: 250, z: 134 }, { x: 64, y: 226, z: 78.6 }], ['up to the footbridge', { x: 188.3, y: 279.12, z: 15.6 }, { x: 187, y: 285, z: 5.2 }]];
const legs = async (file: string): Promise<[string, Vec, Vec][]> => {
  const places = Object.values((await STORIES[file]!().catch(() => null))?.story?.places ?? {}).flatMap((p) => all.nearest(p, 2.5) ?? []); if (!places.length) return []; const [first] = places, near = [...stops].sort((a, b) => gap(a, first!) - gap(b, first!))[0]!;
  return [near, ...places].flatMap((b, i, list) => (i ? [[`${i ? `place ${i - 1}` : 'stop'} to ${i}`, list[i - 1]!, b] as [string, Vec, Vec]] : []));
};
const holds = async (list: readonly [string, Vec, Vec][]): Promise<{ walked: number; over: string[] }> => {
  const over: string[] = []; let walked = 0;
  for (const [name, a, b] of list) {
    const from = all.nearest(a, 2.5), to = all.nearest(b, 2.5), way = from && to && gap(from, to) < FAR ? all.path(from, to, 400_000, true) : null; if (!from || !to || !way?.length) continue; const least = long([from, ...way]); if (least < NEAR || least > 2 * FAR) continue;
    for (const [x, z] of [[0, 0], [1, .5], [-1, -.5]] as const) {
      const start = all.nearest({ x: from.x + x, y: from.y, z: from.z + z }, .8); if (!start || Math.abs(start.y - from.y) > .4 || !all.lineClear(from, start)) continue; let went = 0, last: Vec = start; const r = await follows(start, to, to, () => true, (p) => { went += gap(last, p); last = { ...p }; }, LATE); walked++;
      if (r.left > 3.1 || went > 2 * least + SPARE) over.push(`${name}, from ${start.x} ${start.y.toFixed(1)} ${start.z}: ${went.toFixed(0)} m, the shortest is ${least.toFixed(0)}${r.left > 3.1 ? `, and he is left ${r.left.toFixed(0)} m off` : ''}`);
    }
  }
  return { walked, over };
};
it('the legs it went wrong on', async () => { const { walked, over } = await holds(KNOWN); expect(over).toEqual([]); expect(walked).toBeGreaterThan(5); }, 120_000);
it.each(Object.keys(STORIES))('%s', async (file) => { const { over } = await holds(await legs(file)); expect(over).toEqual([]); }, 120_000);
// (whoever is pushed off his line, or cuts a corner, had the arrow straight through a railing or over an edge: off Dragon Gate Square's he fell 6 m, on the way home in mission 2 and on the way out in mission 3)
it('never points over an edge, however he is pushed about', async () => {
  for (const id of ways.ids) nav.gates(id, ways.gates(id)); const seat = { x: 4.3, y: 226, z: 94.6 }, over: string[] = []; let steps = 0;
  const under = (x: number, y: number, z: number): Vec | null => all.nearest({ x, y, z }, .6), phys = { cast: (x: number, y: number, z: number, _x: number, down: number, _z: number, max: number) => { if (down !== -1) return null; const on = under(x, y - .9, z); return on && y - on.y <= max ? { t: y - on.y } : null; } };
  for (const push of [.5, 1, 1.5]) for (const every of [3, 5, 8]) {
    const hero = { pos: { x: 76, y: 250, z: 140 } as Vec, grounded: true }, mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: seat }]); const round = new Wide(nav, ways); while (!round.tick(hero.pos)); const run = await part.begin({ game: { hero }, mmo, fight: { nav, phys }, visit: { quests: { done: () => true } } } as never);
    for (let k = 0; k < 90 && hero.pos.x > 25; k++) {
      while (!round.tick(hero.pos)); run!.tick!(.25); nav.work(LATE); const at = mmo.roads[0]?.at ?? hero.pos, d = Math.hypot(at.x - hero.pos.x, at.z - hero.pos.z); if (d < .3) continue; const x = (at.x - hero.pos.x) / d, z = (at.z - hero.pos.z) / d; steps++;
      for (let s = .5, { y } = hero.pos; s <= Math.min(d, 6); s += .5) { const on = under(hero.pos.x + x * s, y, hero.pos.z + z * s); if (!on) { over.push(`pushed ${push} every ${every}: at ${hero.pos.x.toFixed(1)} ${hero.pos.z.toFixed(1)} the arrow lies at ${at.x.toFixed(1)} ${at.z.toFixed(1)}, and the ground ends ${s} m on`); break; } y = on.y; }
      const go = Math.min(d, 1.5), side = k % every === 0 ? push * (k % 2 ? 1 : -1) : 0, on = under(hero.pos.x + x * go - z * side, hero.pos.y, hero.pos.z + z * go + x * side) ?? under(hero.pos.x + x * go, hero.pos.y, hero.pos.z + z * go); if (on) hero.pos = { ...on };
    }
    run!.end?.(); for (const id of nav.loaded) nav.drop(id);
  }
  expect(steps).toBeGreaterThan(100); expect(over).toEqual([]);
}, 60_000);
