// A game with nothing left on offer: after the end card, or kept in a city that had more of the story than this one has.
import { describe, expect, it } from 'vitest';
import { Hints } from '../../src/game/hints';
import { built, testSave } from '../../src/game/state';
import { LIFT, liftAt } from '../../src/game/lift';
import { groundOf, known, openWay } from '../../src/game/where';
import { MAIN } from '../../src/quests/main';
import { beginSunny } from './sunny';

const LAST = MAIN[MAIN.length - 1].id;
/** every quest of the story done: what is kept after the end card */
const finished = () => { const save = testSave(LAST)!; return { ...save, quests: { ...save.quests, done: MAIN.map((q) => q.id), on: {} } }; };

describe('with nothing left on offer', () => {
  it('every quest of the story has its ground, and a test start at one stands after those before it', async () => {
    await beginSunny(1);
    expect(built().filter((q) => q.main).map((q) => q.id)).toEqual(MAIN.map((q) => q.id));
    MAIN.forEach((q, i) => {
      const save = testSave(q.id)!;
      expect(save.quests.done, q.id).toEqual(MAIN.slice(0, i).map((x) => x.id));
      expect(known(save.spot.on), save.spot.on).toBe(true);
    });
  }, 60_000);
  it('the game says so, shows no mark, and no hint speaks of one', async () => {
    const fresh = await beginSunny(1);
    expect(fresh.game.over).toBe(false);
    const save = finished(), s = await beginSunny(1, { save }), hints = new Hints(s.game), said = new Set<string>();
    save.spot.at = groundOf(save.spot.on, s.game.nav);
    for (let i = 0; i < 60 * 20; i++) { s.game.tick(s.bot.hand, s.bot.look); hints.tick(); if (hints.now) said.add(`${hints.now.touch} ${hints.now.keys}`); }
    expect(s.game.over).toBe(true);
    expect(s.game.target()).toBeNull();
    expect([...said].filter((x) => /mark/i.test(x))).toEqual([]);
  }, 60_000);
  it('no errand begins while the last quest is on, and they are there again after it', async () => {
    await beginSunny(1);
    const s = await beginSunny(1, { save: testSave(LAST)! });
    for (let i = 0; i < 30; i++) s.game.tick(s.bot.hand, s.bot.look);
    expect(s.game.log.live().map((l) => l.quest.id)).toEqual([LAST]);
    const after = await beginSunny(1, { save: finished() });
    expect(after.game.log.live().length).toBeGreaterThan(0);
  }, 60_000);
  it('wherever they come back to, they look along open ground', async () => {
    const s = await beginSunny(1), { phys } = s.game.fight, bad: string[] = [];
    for (const w of s.city.places.flatMap((p) => Object.keys(p.spots))) {
      const p = groundOf(w, s.game.nav), to = openWay(p, phys), l = Math.hypot(to.x - p.x, to.z - p.z), room = phys.cast(p.x, p.y + 1.6, p.z, (to.x - p.x) / l, 0, (to.z - p.z) / l, 60)?.t ?? 60;
      if (room < 10) bad.push(`${w}: ${room.toFixed(1)} m to a wall`);
    }
    expect(bad).toEqual([]);
  }, 60_000);
});

describe('the lift in the Throat', () => {
  it('goes up and down on any day; the last time it drops, tips over and hangs, and never jumps in the picture', () => {
    for (const stuck of [false, true]) {
      let was = liftAt(0, stuck ? 0 : null);
      for (let t = 1 / 60; t < 60; t += 1 / 60) {
        const now = liftAt(t, stuck ? t : null);
        expect(Math.abs(now.up - was.up), `up at ${t.toFixed(2)}`).toBeLessThan(0.2); expect(Math.abs(now.lean - was.lean), `lean at ${t.toFixed(2)}`).toBeLessThan(0.05);
        was = now;
      }
      if (stuck) { expect(was.up).toBeCloseTo(LIFT.hangs, 1); expect(was.lean).toBeGreaterThan(0.2); } else expect(was.lean).toBe(0);
    }
  });
});
