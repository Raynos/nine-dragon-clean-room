// The Conductor: beaten before his train, or he gets on it. No renderer: an open road, and players of several kinds.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import { type Conductor, FARE } from '../../src/foes/rares';
import { M } from '../../src/metrics';
import { yard } from './yard';

async function meets(level: number, seed: number) { const r = await yard({ level, seed }), foe = r.fight.spawn('cleaver_boy', level, { x: 0, y: 50, z: -4 }, { variant: 'conductor', facing: 0 }), mind = foe.mind as unknown as Conductor; foe.wake(); mind.runs = true; return { r, foe, mind }; }
async function fights(skill: Skill, level: number, seed: number) {
  const { r, foe, mind } = await meets(level, seed), t0 = r.fight.time; let idle = 0, still = 0; r.play(skill, seed, { ranged: false, hook: true, heavy: true });
  r.run(90, () => { still = foe.act || foe.st !== 'fight' || Math.hypot(foe.vel.x, foe.vel.z) > 0.5 ? 0 : still + M.tick; idle = Math.max(idle, still); return !foe.alive || r.fighter.down || mind.called; });
  return { how: !foe.alive ? 'won' : r.fighter.down ? 'lost' : 'train', t: r.fight.time - t0, hp: r.fighter.hp / r.fighter.maxHp, holes: mind.holes, idle };
}

describe('the Conductor', () => {
  it('has a train that comes by itself, and sooner for each hole in the ticket', async () => {
    const { r, mind } = await meets(2, 3); r.run(FARE.train + 1, () => { r.fighter.hp = r.fighter.maxHp; return mind.called; }); expect(mind.holes).toBeGreaterThan(2); expect(mind.called).toBe(true); expect(r.fight.time).toBeLessThan(FARE.train - 2 * FARE.hole);
  });
  it('waits for nobody before the fight has begun', async () => { const { r, mind } = await meets(2, 3); mind.runs = false; r.run(3, () => { r.fighter.hp = r.fighter.maxHp; return false; }); expect(mind.train).toBe(FARE.train); });
  it('is beaten in time by most, and never stands about', { timeout: 60_000 }, async () => {
    for (const level of [2, 3, 4]) {
      const all: Awaited<ReturnType<typeof fights>>[] = [], lazy: typeof all = []; for (const seed of [7, 11, 23, 31, 47]) { all.push(await fights(ORDINARY, level, seed)); lazy.push(await fights(CARELESS, level, seed)); }
      const say = (l: typeof all): string => l.map((o) => `${o.how} ${o.t.toFixed(0)}s ${(o.hp * 100).toFixed(0)}% holes ${o.holes} idle ${o.idle.toFixed(1)}`).join(' | '); if (process.env.SAY) process.stdout.write(`FARE level ${level}: ${say(all)} || careless ${say(lazy)}\n`);
      expect(all.filter((o) => o.how === 'won').length).toBeGreaterThanOrEqual(3); for (const o of all) expect(o.idle).toBeLessThan(1.5);
    }
  });
});
