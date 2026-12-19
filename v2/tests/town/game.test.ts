// What the street is told by the game, and the quests' people as it draws them.
import { describe, expect, it } from 'vitest';
import type { FacePose } from '../../src/hero/anim/face';
import { PEOPLE } from '../../src/quests/people';
import { cast, street, type Story } from '../../src/town/game';

const still = { x: 0, y: 0, z: 0 };
const story = (over: Partial<Story> = {}): Story => ({
  fight: { foes: [{ alive: true, awake: true, pos: { x: 5, y: 0, z: 0 } }, { alive: true, awake: false, pos: still }, { alive: false, awake: true, pos: still }] },
  folk: { bodies: PEOPLE.map((person, i) => ({ person, pos: { x: i === 2 ? 3 : 200 + i, y: 0, z: 0 }, facing: 0, walking: i === 3 })) },
  log: { isDone: (q) => q === 'done', tracked: () => ({ step: { goal: { do: 'go' } } }) },
  target: () => ({ at: { x: 0, y: 0, z: 9 } }), ...over,
});
const hero = { pos: still, vel: still, grounded: true };
const teller = { now: null, mouth: (_: FacePose) => 0 };

describe('the street in the game', () => {
  it('is told of the foes that are awake, of who and what must stay free, and when to be quiet', () => {
    const t = street(story(), hero);
    expect(t.danger).toEqual([{ x: 5, y: 0, z: 0, r: 1 }]);
    expect(t.keep!.map((b) => b.x + b.z)).toEqual([3, 9]);
    expect([t.hush, t.done!('done'), t.done!('other')]).toEqual([false, true, false]);
    expect(street(story({ speaking: true }), hero).hush).toBe(true);
  });
  it('empties the stage while a step points at a scene', () => {
    const t = street(story({ log: { isDone: () => false, tracked: () => ({ step: { goal: { do: 'scene' } } }) } }), hero);
    expect(t.keep!.at(-1)).toMatchObject({ z: 9, r: 8 });
  });
  it('draws everybody but the two the scenes draw, each as who they are', () => {
    const all = cast(story({ fight: { foes: [] } }), hero, teller);
    expect(all.map((f) => f.key)).toEqual(PEOPLE.map((p) => p.id).filter((id) => id !== 'yeung' && id !== 'ling'));
    for (const f of all) expect(f.age, f.key).toBeGreaterThan(5);
    expect(all.filter((f) => f.look).map((f) => f.key)).toEqual([PEOPLE[2].id]);
  });
  it('whoever of them is beside a fight gets down, and stays down until it is well away', () => {
    const at = (x: number, awake = true): string[] => cast(story({ fight: { foes: [{ alive: true, awake, pos: { x, y: 0, z: 0 } }] } }), hero, teller).filter((f) => f.job === 'duck').map((f) => f.key), seven = 'seven';
    expect(at(40)).not.toContain(seven); expect(at(8)).toContain(seven); expect(at(14)).toContain(seven); expect(at(40)).not.toContain(seven);
    expect(at(5)).toContain(seven); expect(at(5, false)).not.toContain(seven);
  });
  it('who speaks moves their mouth and hands, four ways in a talk', () => {
    const seen = new Set<string>();
    for (const t of [0.1, 2, 4, 6]) {
      const f = cast(story(), hero, { now: { id: 'seven.weather', key: 'seven.weather.1', t, length: 7, at: null, n: 1 }, mouth: (p) => { p.jaw = 0.5; return 0; } }).filter((x) => x.face);
      expect(f.map((x) => x.key)).toEqual(['seven']);
      expect(f[0].face).toEqual({ jaw: 0.5 });
      seen.add(f[0].action!.name);
    }
    expect(seen.size).toBe(4);
  });
  it('in a talk on the screen whoever has the line speaks, and whoever the hero talks with listens while it is not theirs', () => {
    const her = PEOPLE[2].id, box = (who: string) => ({ who: her, now: { who } }), of = (o: Partial<Story>) => cast(story(o), hero, teller), one = (o: Partial<Story>) => of(o).find((f) => f.key === her)!;
    expect([one({ box: box('courier') }).listen, one({ box: box('courier') }).speak]).toEqual([1, undefined]);
    expect(of({ box: box('courier') }).filter((f) => f.listen || f.speak).map((f) => f.key)).toEqual([her]);
    // (her own line, and no voice for it here: no face to move, and she speaks with her hands all the same)
    expect([one({ box: box(her) }).listen, one({ box: box(her) }).speak, one({ box: box(her) }).face]).toEqual([undefined, 1, undefined]);
    expect(of({}).some((f) => f.listen || f.speak)).toBe(false);
    expect(of({ box: { who: her, now: null } }).some((f) => f.listen || f.speak)).toBe(false);
  });
  it('something overhead that has stopped everybody: whoever stands still within sight turns to it and stares, and who walks walks on', () => {
    const sight = { x: 200, y: 40, z: 30 }, all = cast(story(), hero, teller, 0, sight), not = all.filter((f) => !f.stare).map((f) => f.key);
    // (one is 197 m off, one walks)
    expect(not).toEqual([PEOPLE[2].id, PEOPLE[3].id]);
    const one = all.find((f) => f.key === PEOPLE[4].id)!;
    expect(one.look).toEqual(sight);
    expect(one.facing).toBeCloseTo(Math.atan2(-4, 30), 5);
    expect(cast(story(), hero, teller).some((f) => f.stare)).toBe(false);
  });
});
