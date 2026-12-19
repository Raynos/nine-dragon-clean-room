// Quests 1 and 2 on the hand-built ground, from a fresh start to the last quest there is, by somebody who knows only
// what the screen shows (game/stranger.ts). The first ten minutes' gate on this ground; docs/v2/FIRST-TEN.md has the beats.
import { describe, expect, it } from 'vitest';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { pathLength } from '../../src/foes/nav';
import { dontGo } from '../../src/game/scenes';
import { Ways } from '../../src/game/way';
import { floorUnder } from '../../src/scene/player';
import { Score } from '../../src/scene/score';
import { beginSunny } from './sunny';

describe('the first two quests on hand-built ground', () => {
  it.each(['one', 'two', 'three', 'four', 'five', 'six'])('are played through (%s)', async (seed) => {
    const s = await beginSunny(seed), g = s.game, log: string[] = [], beats: string[] = [], jumps: string[] = [];
    const beat = (b: string): void => { beats.push(b); log.push(`${g.time.toFixed(0)} s ${b}, ${g.progress.save.coins} coins, health ${g.fight.fighter.hp}`); };
    g.on((e) => {
      if (e.type === 'step') log.push(`${g.time.toFixed(0)} s ${e.step.text}`);
      if (e.type === 'step_done' && e.step.goal.do === 'fight') beat('fight won');
      if (e.type === 'level') beat(`level ${e.grown.level}`);
      if (e.type === 'bought') beat('bought');
      if (e.type === 'quest_done') beat(`done ${e.quest.id}`);
      if (e.type === 'down') beat('down');
    });
    let most = 0, step = '', least = Infinity, high = 0;
    while (g.time < 330 && !g.log.isDone('doors-that-stick')) {
      s.tick();
      most = Math.max(most, g.fight.director.attackers);
      const t = g.target(), now = g.log.tracked()?.step.text ?? '';
      if (!t) continue;
      if (now !== step || g.fight.fighting) { step = now; least = t.left; }
      // the marker never asks for a way that is longer than the one it showed
      if (t.left > least + 4) { jumps.push(`${now}: ${least.toFixed(0)} to ${t.left.toFixed(0)} m at ${s.hero.pos.x.toFixed(0)}, ${s.hero.pos.z.toFixed(0)}`); least = t.left; }
      least = Math.min(least, t.left);
      if (now === 'Follow the road to the big gate') high = Math.max(high, Math.abs(t.up));
    }
    const all = log.join('\n');
    console.info(all);
    expect(g.log.save.done, all).toEqual(['covered-road', 'doors-that-stick']);
    expect(s.bot.lost, all).toEqual([]);
    expect(jumps, all).toEqual([]);
    expect(high, 'a road that slopes has no height on it').toBe(0);
    expect(most, 'attackers at once').toBe(1);
    expect(beats, all).not.toContain('down');
    const at = (b: string): number => beats.indexOf(b);
    expect([at('level 2') >= 0, at('level 2') < at('bought'), at('bought') < at('done covered-road')], all).toEqual([true, true, true]);
  }, 180_000);

  it('have a first scene whose people walk on the floor, and through nothing', async () => {
    const s = await beginSunny(1), { phys } = s.game.fight, data = dontGo(), score = new Score(data, { take: () => 1, length: lengthOf, words: wordsOf }), bad: string[] = [];
    const live = { aspect: 402 / 874, base: data.origin as { x: number; y: number; z: number; yaw: number }, hero: { pos: s.hero.pos, facing: 0, vel: s.hero.vel }, floor: (p: { x: number; y: number; z: number }) => floorUnder(phys, p, data.climbs) };
    for (const who of Object.keys(data.cast)) {
      let was: { x: number; y: number; z: number } | null = null;
      for (let t = 0; t < score.length; t += 0.05) {
        const p = score.actor(who, t, live).pos, say = (what: string): void => { bad.push(`${who} at ${t.toFixed(2)} s, ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}: ${what}`); };
        if (was && Math.abs(p.y - was.y) > 0.4) say(`${(p.y - was.y).toFixed(1)} m up in a step`);
        if (was) { const dx = p.x - was.x, dz = p.z - was.z, l = Math.hypot(dx, dz); if (l > 1e-3 && phys.cast(was.x, was.y + 0.9, was.z, dx / l, 0, dz / l, l + 0.15)) say('into a wall'); }
        was = { ...p };
      }
    }
    expect(bad).toEqual([]);
  }, 180_000);

  it('have a marker that shows the near way down from the roofs the hook leads to', async () => {
    const s = await beginSunny(1), { phys } = s.game.fight, { nav } = s.game, goal = s.game.folk.of('seven').pos, bad: string[] = [];
    let asked = 0;
    for (let x = 61; x <= 81; x += 2) for (let z = -52; z <= -45; z += 1) {
      const y = 290 - (phys.cast(x, 290, z, 0, -1, 0, 40)?.t ?? 40);
      if (y < 265.5 || y > 271 || !nav.nearest({ x, y, z }, 1.5)) continue;
      asked++;
      const p = { x, y, z }, to = new Ways().to(p, goal, nav), way = nav.path(p, goal)!, off = Math.hypot(to.at.x - x, to.at.z - z);
      if (to.left > pathLength(p, way) + 4 || to.at.y > y + 1 || off > 25 || (y > 269 && !to.stairs)) bad.push(`${x} ${y.toFixed(1)} ${z}: ${to.left.toFixed(0)} m by ${to.at.x.toFixed(0)} ${to.at.y.toFixed(0)} ${to.at.z.toFixed(0)}, the way is ${pathLength(p, way).toFixed(0)} m`);
    }
    expect(asked).toBeGreaterThan(30);
    expect(bad).toEqual([]);
  }, 180_000);

  it('have a marker that leads along the floor, and comes nearer with every step towards it', async () => {
    const s = await beginSunny(1), { nav } = s.game, ways = new Ways(), wrong: string[] = [];
    let n = 0;
    for (const role of ['tea-stall', 'clock-yard', 'first-scene', 'heart']) {
      const goal = nav.nearest(s.city.spot(`dragon-gate-square:${role}`), 2)!;
      for (let x = 8; x < 104; x += 8) for (let z = -48; z < 50; z += 8) {
        const h = nav.nearest({ x, y: 262, z }, 0.6);
        if (!h || !nav.path(h, goal)) continue;
        let at = h, left = ways.to(h, goal, nav).left;
        const first = left;
        for (let k = 0; k < 60 && left > 3; k++) { const t = ways.to(at, goal, nav), d = Math.hypot(t.at.x - at.x, t.at.z - at.z) || 1, q = nav.nearest({ x: at.x + ((t.at.x - at.x) * Math.min(3, d)) / d, y: at.y, z: at.z + ((t.at.z - at.z) * Math.min(3, d)) / d }, 1.5); if (!q) break; at = q; left = ways.to(at, goal, nav).left; }
        n++;
        if (left > 3) wrong.push(`${role} from ${x}, ${z}: ${first.toFixed(0)} m, still ${left.toFixed(0)}`);
      }
    }
    expect(n).toBeGreaterThan(300);
    expect(wrong).toEqual([]);
  }, 180_000);
});
