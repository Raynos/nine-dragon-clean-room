// A game with nothing left on offer: after the end card, or kept in a city that had more of the story than this one has.
import { describe, expect, it } from 'vitest';
import { Hints } from '../../src/game/hints';
import { built, freshSave, testSave } from '../../src/game/state';
import { groundOf, known, openWay } from '../../src/game/where';
import { MAIN } from '../../src/quests/main';
import { beginSunny } from './sunny';

const next = async () => { const s = await beginSunny(1), main = built().filter((q) => q.main); return { s, main, first: MAIN[main.length] }; };

describe('with nothing left on offer', () => {
  it('a test start at a quest that is not built stands after the last that is', async () => {
    const { main, first } = await next();
    for (const q of MAIN.slice(MAIN.indexOf(first))) {
      const save = testSave(q.id)!;
      expect(save.quests.done, q.id).toEqual(main.map((x) => x.id));
      expect(known(save.spot.on), save.spot.on).toBe(true);
    }
    expect(testSave(main[1].id)!.quests.done).toEqual([main[0].id]);
  }, 60_000);
  it('the game says so, shows no mark, and no hint speaks of one', async () => {
    const { main, first } = await next(), fresh = await beginSunny(1);
    expect(fresh.game.over).toBe(false);
    for (const quests of [testSave(first.id)!.quests, { ...freshSave().quests, done: MAIN.slice(0, -1).map((q) => q.id), on: { [MAIN[MAIN.length - 1].id]: 1 } }]) {
      const save = { ...testSave(first.id)!, quests }, s = await beginSunny(1, { save }), hints = new Hints(s.game), said = new Set<string>();
      save.spot.at = groundOf(save.spot.on, s.game.nav);
      for (let i = 0; i < 60 * 20; i++) { s.game.tick(s.bot.hand, s.bot.look); hints.tick(); if (hints.now) said.add(`${hints.now.touch} ${hints.now.keys}`); }
      expect(s.game.over).toBe(true);
      expect(s.game.target()).toBeNull();
      expect([...said].filter((x) => /mark/i.test(x))).toEqual([]);
      expect(main.length).toBeGreaterThan(0);
    }
  }, 60_000);
  it('wherever they come back to, they look along open ground', async () => {
    const { s } = await next(), { phys } = s.game.fight, bad: string[] = [];
    for (const w of s.city.places.flatMap((p) => Object.keys(p.spots))) {
      const p = groundOf(w, s.game.nav), to = openWay(p, phys), l = Math.hypot(to.x - p.x, to.z - p.z), room = phys.cast(p.x, p.y + 1.6, p.z, (to.x - p.x) / l, 0, (to.z - p.z) / l, 60)?.t ?? 60;
      if (room < 10) bad.push(`${w}: ${room.toFixed(1)} m to a wall`);
    }
    expect(bad).toEqual([]);
  }, 60_000);
});
