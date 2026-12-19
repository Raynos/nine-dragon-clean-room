// The quests as data: nothing in them may name a place, a person, a den or a line that is not there.
import '../old-plan';
import { MOMENTS } from '../../src/game/moments';
import { describe, expect, it } from 'vitest';
import { PLAN } from '../../src/city/plan';
import { CityNav } from '../../src/foes/city-nav';
import { DENS } from '../../src/game/dens';
import { freshSave, testSave } from '../../src/game/state';
import { groundOf, known, placeOf, pointOf } from '../../src/game/where';
import { BROKEN, Ways } from '../../src/game/way';
import { QUEST_LINES } from '../../src/quests/lines';
import { QuestLog, type Facts } from '../../src/quests/log';
import { MAIN } from '../../src/quests/main';
import { PEOPLE } from '../../src/quests/people';
import { PLACES } from '../../src/quests/places';
import { SIDES } from '../../src/quests/sides';
import type { Beat, Goal, LineRef, Quest } from '../../src/quests/types';
import { words } from '../../src/quests/words';
import { CITY } from '../world/town';

const ALL = [...MAIN, ...SIDES], steps = ALL.flatMap((q) => q.steps.map((s) => ({ q, s })));
const flat = (b: Beat): LineRef[] => (typeof b === 'string' ? [b] : 'if' in b ? [...b.say, ...(b.or ?? [])] : b.choose.flatMap((c) => [c.say, ...(c.then ?? [])]));
const lines = [
  ...steps.flatMap(({ s }) => [...(s.start ?? []), ...(s.end ?? []), ...(s.call ? [s.call.say] : []), ...(s.goal.do === 'talk' ? s.goal.say.flatMap(flat) : s.goal.do === 'scene' ? s.goal.say : s.goal.do === 'fight' && s.goal.taunt ? [s.goal.taunt] : [])]),
  ...PEOPLE.flatMap((p) => p.chat.flatMap((c) => c.say)),
];
const places = (g: Goal): string[] => (g.do === 'go' || g.do === 'use' || g.do === 'look' ? [g.at] : g.do === 'carry' || g.do === 'ride' ? [g.to] : g.do === 'height' ? [g.as] : g.do === 'scene' && g.at ? [g.at] : []);

describe('the places', () => {
  it('are all on the plan, each with ground to stand on', () => {
    const nav = CityNav.all(CITY.kit.columns);
    for (const role of Object.keys(PLACES)) { expect(known(role), role).toBe(true); const p = pointOf(role), g = groundOf(role, nav); expect(Math.hypot(g.x - p.x, g.y - p.y, g.z - p.z), role).toBeLessThan(14); expect(nav.nearest(g, 2), role).toBeTruthy(); }
  });
  it('are named in no other file, so a new layout changes one', () => {
    const files = import.meta.glob<string>('../../src/{game,quests}/*.ts', { query: '?raw', import: 'default', eager: true });
    const ids = PLAN.districts.map((d) => d.id).join('|'), bad = Object.entries(files).filter(([f]) => !/(places|way)\.ts$/.test(f)).flatMap(([f, s]) => s.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l) && new RegExp(`'(${ids}|monorail)/`).test(l)).map((l) => `${f}: ${l.trim()}`));
    expect(Object.keys(files).length).toBeGreaterThan(10);
    expect(bad).toEqual([]);
  });
});

describe('the quests', () => {
  it('name only what is there', () => {
    for (const { q, s } of steps) {
      for (const at of [...places(s.goal), ...Object.values(s.cast ?? {})]) expect(known(at), `${q.id}: ${at}`).toBe(true);
      if (s.goal.do === 'fight') { const g = s.goal; expect(DENS.find((d) => d.id === g.den)?.quest, `${q.id}: ${g.den}`).toBe(true); }
      if (s.goal.do === 'talk') { const g = s.goal; expect(PEOPLE.some((p) => p.id === g.to)).toBe(true); }
    }
    for (const p of PEOPLE) expect(known(p.at), p.id).toBe(true);
    for (const l of lines) expect(words(l).text.length, l).toBeGreaterThan(1);
  });
  it('say every line that was recorded for them', () => {
    const said = new Set<string>([...lines, ...MOMENTS.flatMap((m) => (m.kind === 'duel' ? [m.says, m.dares] : m.kind === 'greet' ? [m.says] : [m.says, m.thanks, ...(m.nudge ? [m.nudge] : []), ...(m.kind === 'roof' ? [m.all.thanks] : [])]))]);
    // (recorded for two moments that were cut: the stove and the lion)
    const cut = /^(porter\.stove|onlooker\.(reach|helped))/;
    expect(Object.keys(QUEST_LINES).filter((l) => !said.has(l) && !cut.test(l))).toEqual([]);
  });
  it('teach a way of moving each, and no two in a row alike', () => {
    const shape = (q: Quest): string => q.steps.map((s) => s.goal.do).join();
    MAIN.forEach((q, i) => { expect(q.teaches, q.id).toBeTruthy(); if (i) { expect(q.teaches).not.toBe(MAIN[i - 1].teaches); expect(shape(q)).not.toBe(shape(MAIN[i - 1])); } });
  });
  it('give and take the same things', () => {
    for (const q of ALL) { const hands = new Set<string>(); for (const s of q.steps) { if (s.takes) expect(hands.delete(s.takes), `${q.id}: ${s.takes}`).toBe(true); if (s.gives) hands.add(s.gives); } expect([...hands], q.id).toEqual([]); }
  });
  it('always have a way for the marker, and round the streets that still break', () => {
    const nav = CityNav.all(CITY.kit.columns), ways = new Ways();
    let was = groundOf('dragon-gate-square:heart', nav);
    for (const { q, s } of steps) for (const at of places(s.goal)) {
      const to = groundOf(at, nav), straight = Math.hypot(to.x - was.x, to.y - was.y, to.z - was.z), r = ways.to(was, to, nav);
      expect(r.left, `${q.id}: ${at}`).toBeGreaterThanOrEqual(straight * 0.9);
      expect(r.left, `${q.id}: ${at}`).toBeLessThan(1500);
      expect(BROKEN.some((b) => placeOf(at).startsWith(b)), `${q.id}: ${at}`).toBe(false);
      was = to;
    }
  });
  it('can be started at any one of them, for a test', () => {
    for (const q of MAIN) {
      const log = new QuestLog(ALL, testSave(q.id)!.quests), out: string[] = [];
      log.on((e) => { if (e.type === 'quest') out.push(e.quest.id); });
      log.tick({ time: 0, hooked: -Infinity, grounded: true, fighting: false, near: () => false, high: () => false, cleared: () => false, atStation: () => false } satisfies Facts);
      expect(out).toContain(q.id);
      expect(pointOf(testSave(q.id)!.spot.on)).toBeTruthy();
    }
    expect(testSave('nothing')).toBe(null);
    expect(freshSave().quests.done).toEqual([]);
  });
});
