// The last boss, on the gas main: a narrow place, a fast foe, a tall picture. Whoever plays sees whom they play all
// through it, and whom they fight whenever he is about to strike.
import { expect, it } from 'vitest';
import { testSave } from '../../src/game/state';
import { groundOf } from '../../src/game/where';
import { M } from '../../src/metrics';
import { heroIn, inSolid, seen } from '../combat/seen';
import { beginSunny } from './sunny';

const QUEST = 'rats-go-up', STEP = 'Stop the Neon Hawk';

it.each([['402x874', 402 / 874], ['874x402', 874 / 402], ['1440x900', 1440 / 900]] as const)('at %s', async (name, aspect) => {
  const sum = { frames: 0, hero: 0, solid: 0, blows: 0, shown: 0, hawk: 0, longest: 0, fights: 0, secs: 0 }, out: string[] = [];
  for (const seed of ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']) {
    await beginSunny(1);
    const save = testSave(QUEST)!, p = await beginSunny(seed, { save, aspect }), { game: g, hero: h, cam } = p;
    // (up the pipe to him, as anybody comes: he is not there for who stands there already)
    const steps = g.log.get(QUEST).steps, step = (): string | undefined => (QUEST in g.log.save.on ? steps[g.log.save.on[QUEST]].text : undefined), from = groundOf('dragon-vein:pipe-foot', g.nav);
    g.log.save.on[QUEST] = steps.findIndex((x) => x.text === STEP) - 1;
    h.teleport({ x: from.x, y: from.y + 0.05, z: from.z });
    let run = 0;
    for (let i = 0; i < 120 / M.tick && step(); i++) {
      if (!p.tick() || !g.fight.fighting) continue;
      sum.frames++; sum.secs += 2 * M.tick;
      if (inSolid(cam, g.fight.phys)) sum.solid++;
      const ok = heroIn(cam, g.fight.phys, aspect, h.pos) > 0;
      if (ok) { sum.hero++; if (run > 0.25) out.push(`${seed} ${g.time.toFixed(1)} s: ${run.toFixed(2)} s at ${h.pos.x.toFixed(1)}, ${h.pos.y.toFixed(1)}, ${h.pos.z.toFixed(1)} ${h.st} yaw ${cam.yaw.toFixed(2)} pitch ${cam.look.pitch.toFixed(2)} arm ${cam.arm.toFixed(1)} rise ${cam.shot.rise.toFixed(1)} shown ${cam.heroShown}`); run = 0; } else { run += 2 * M.tick; sum.longest = Math.max(sum.longest, run); }
      const hawk = g.fight.foes.find((f) => f.alive && f.kind.id === 'neon_hawk');
      if (hawk && seen(cam, g.fight.phys, aspect, h.pos, hawk) > 0) sum.hawk++;
      const t = g.fight.director.tells.find((x) => !x.done && x.foe.alive);
      if (t) { sum.blows++; if (seen(cam, g.fight.phys, aspect, h.pos, t.foe) > 0) sum.shown++; }
    }
    sum.fights++;
  }
  const pc = (a: number, b: number): string => `${((100 * a) / b).toFixed(1)}%`;
  console.info(`${name}: ${sum.fights} fights of ${(sum.secs / sum.fights).toFixed(0)} s; hero in it ${pc(sum.hero, sum.frames)}, longest without ${sum.longest.toFixed(2)} s; Hawk in it ${pc(sum.hawk, sum.frames)}, when he strikes ${pc(sum.shown, sum.blows)}; in a wall ${sum.solid}`, out.slice(0, 25));
  expect(sum.solid).toBe(0);
  expect(sum.hero / sum.frames).toBeGreaterThanOrEqual(0.97);
  expect(sum.longest).toBeLessThanOrEqual(0.5);
}, 240000);
