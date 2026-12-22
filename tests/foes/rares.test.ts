// The rare ones who have a mind of their own (src/foes/rares.ts). No renderer: an open road, and players of several kinds.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import type { NextWeek } from '../../src/foes/rares';
import { M } from '../../src/metrics';
import { yard } from './yard';

async function week(level: number, seed: number) { const r = await yard({ level, seed }), foe = r.fight.spawn('cleaver_boy', level, { x: 0, y: 50, z: -6 }, { variant: 'next_week', facing: 0 }); foe.wake(); return { r, foe, mind: foe.mind as unknown as NextWeek }; }
async function fights(skill: Skill, level: number, seed: number) {
  const { r, foe, mind } = await week(level, seed), t0 = r.fight.time; let panted = 0, bags = 0, was = 0, idle = 0, still = 0; r.fight.on((e) => { if (e.type === 'strike' && e.tell.attack.id === 'bag') bags++; });
  r.play(skill, seed, { ranged: false, hook: false, heavy: true });
  r.run(120, () => { if (mind.pants > 0 && was <= 0) panted++; was = mind.pants; still = foe.act || foe.st !== 'fight' || mind.pants > 0 || Math.hypot(foe.vel.x, foe.vel.z) > 1 ? 0 : still + M.tick; idle = Math.max(idle, still); return !foe.alive || r.fighter.down; });
  return { won: !foe.alive, t: r.fight.time - t0, hp: r.fighter.hp / r.fighter.maxHp, bags, panted, idle };
}

describe('Next Week', () => {
  it('runs from whoever stands before him, throws three bags, and stands and pants', async () => {
    const { r, foe, mind } = await week(2, 3); let far = 0, bags = 0, at = -1; r.fight.on((e) => { if (e.type === 'strike' && e.tell.attack.id === 'bag') bags++; });
    r.run(20, () => { r.fighter.hp = r.fighter.maxHp; far = Math.max(far, r.at(foe)); if (mind.pants > 0 && at < 0) at = bags; return at > 0; });
    expect(far).toBeGreaterThan(7); expect(at).toBe(3); const p = { ...foe.pos }; r.run(1.5, () => false); expect(Math.hypot(foe.pos.x - p.x, foe.pos.z - p.z)).toBeLessThan(0.6);
  });
  it('is caught by most, and never stands about', async () => {
    for (const level of [2, 3]) {
      const all = []; for (const seed of [7, 11, 23, 31, 47]) all.push(await fights(ORDINARY, level, seed)); const lazy = await fights(CARELESS, level, 7);
      if (process.env.SAY) console.log(`WEEK level ${level}: ${all.map((o) => `${o.won ? 'won' : 'lost'} ${o.t.toFixed(0)}s ${(o.hp * 100).toFixed(0)}% bags ${o.bags} pants ${o.panted} idle ${o.idle.toFixed(1)}`).join(' | ')} || careless ${lazy.won ? 'won' : 'lost'} ${lazy.t.toFixed(0)}s`);
      expect(all.filter((o) => o.won).length).toBeGreaterThanOrEqual(3); for (const o of all) expect(o.idle).toBeLessThan(1.5);
    }
  });
});
