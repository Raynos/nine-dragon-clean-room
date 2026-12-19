import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DENS } from '../../src/game/dens';
import { START } from '../../src/game/state';
import { Ways } from '../../src/game/way';
import { standOn } from '../../src/game/where';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav } from '../../src/ground/flat-nav';
import { SUNNY } from '../../src/ground/sunny';
import { MAIN } from '../../src/quests/main';
import { PEOPLE } from '../../src/quests/people';
import type { Goal } from '../../src/quests/types';

let city: HandCity, nav: FlatNav;
beforeAll(async () => { city = new HandCity(SUNNY); nav = new FlatNav(await bakeGround(city)); standOn(city); }, 120_000);
afterAll(() => standOn(null));

// the story as far as it can be played: up to the first quest whose District is not built
const stop = MAIN.findIndex((q) => !SUNNY.some((p) => p.id === q.district)), built = MAIN.slice(0, stop < 0 ? MAIN.length : stop);
/** where somebody has been put by the story so far */
const cast = new Map<string, string>();
const at = (g: Goal): string | null => (g.do === 'go' || g.do === 'use' || g.do === 'look' ? g.at : g.do === 'scene' ? g.at ?? null : g.do === 'carry' ? g.to : g.do === 'height' ? g.as : g.do === 'fight' ? DENS.find((d) => d.id === g.den)?.at ?? g.den
  : g.do === 'talk' || g.do === 'shop' ? cast.get(g.to) ?? PEOPLE.find((p) => p.id === g.to)!.at : null);
/** one list for each stretch on foot: a ride ends one and begins the next where it stops */
const walks = (): string[][] => { const all = [[START]]; cast.clear(); for (const q of built) for (const { goal, cast: put } of q.steps) { for (const [who, where] of Object.entries(put ?? {})) cast.set(who, where); const to = goal.do === 'ride' ? goal.to : at(goal); if (goal.do === 'ride') all.push([]); if (to) all[all.length - 1].push(to); } return all; };
const trail = (): string[] => walks().flat();

describe('the Sunny City as it is built', () => {
  it('has every place the quests of its Districts ask for', () => { for (const w of trail()) expect(city.pointOf(w), w).not.toBeNull(); });
  it('has floor under each of them', () => { for (const w of trail()) { const p = city.pointOf(w)!, f = nav.nearest(p, 1.5); expect(f && Math.abs(f.y - p.y) < 0.6, w).toBe(true); } });
  it('can be walked from each to the next, and the marker leads there', () => {
    for (const list of walks()) for (let i = 0; i + 1 < list.length; i++) {
      const a = nav.nearest(city.pointOf(list[i])!, 2)!, b = nav.nearest(city.pointOf(list[i + 1])!, 2)!, name = `${list[i]} to ${list[i + 1]}`, ways = new Ways();
      expect(nav.path(a, b), name).not.toBeNull();
      let at = a;
      for (let n = 0; n < 80 && Math.hypot(at.x - b.x, at.y - b.y, at.z - b.z) > 3; n++) at = nav.nearest(ways.to(at, b, nav).at, 2)!;
      expect(Math.hypot(at.x - b.x, at.y - b.y, at.z - b.z), name).toBeLessThan(3.1);
    }
  });
  it('has a roof to hook up to within reach of the girl who asks for it, and a way back down from it', () => {
    const h = city.pointOf('dragon-gate-square:ling')!;
    const over = city.geo.anchors.filter((a) => a.y > h.y + 3 && Math.hypot(a.x - h.x, a.y - h.y - 6, a.z - h.z) < 20);
    expect(over.length).toBeGreaterThan(0);
    for (const a of over) { const top = a.land && nav.nearest(a.land, 1.5); expect(top && nav.path(top, nav.nearest(city.pointOf('dragon-gate-square:tea-stall')!, 2)!), a.id).toBeTruthy(); }
  });
  it('has a stage for each cutscene on the way', () => { for (const q of built) for (const s of q.steps) if (s.goal.do === 'scene' && s.goal.at) expect(city.stage(s.goal.id), s.goal.id).not.toBeNull(); });
  it('draws no front of homes that is not there: what a District puts up toward a neighbour goes when the neighbour is built', () => {
    for (const [id, b] of city.builds) { const has = new Set(b.parts.map((p) => p.home)); b.walls.forEach((w, n) => expect(has.has(n), `${id}: homes along ${w.face.along} at ${w.face.at}`).toBe(true)); }
  });
});
