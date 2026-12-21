// The arena's list of waves, as the page runs it: it starts, ends, starts over, and forgives.
import { describe, expect, it } from 'vitest';
import { ORDINARY } from '../../src/combat/bot';
import { BREATH, LIE, WAVE_SETS, Waves } from '../../src/combat/waves';
import { angDiff } from '../../src/core/rng';
import { arenaRing } from './ring';

const start = async (level: number, set?: string, seed = 1) => {
  const r = await arenaRing(level, { seed, dens: [] }), w = new Waves(r.fight, r.arena.geo.spawn, set), tick = r.tick.bind(r);
  r.tick = () => { tick(); w.tick((r.bot?.look ?? r.look).yaw); };
  return { r, w };
};

describe('the arena\'s waves', () => {
  it('level 1 is played to the end by an ordinary player, health back before each wave', async () => {
    for (const seed of [1, 2, 3]) {
      const { r, w } = await start(1, undefined, seed);
      r.play(ORDINARY, seed);
      const at = new Set<number>();
      let hurtAtStart = 0, was = w.state;
      expect(r.run(150, () => { at.add(w.at); if (w.state === 'fight' && was !== 'fight' && r.fighter.hp < r.fighter.maxHp) hurtAtStart++; was = w.state; return w.state === 'done'; })).toBe(true);
      expect([...at]).toEqual([0, 1, 2]);
      expect(hurtAtStart).toBe(0);
    }
  }, 180_000);
  it('every wave of every set stands in front of the hero, awake, with a way to walk', async () => {
    for (const set of WAVE_SETS) for (const yaw of [0, 2.4]) {
      const { r, w } = await start(4, set.id);
      r.look.yaw = yaw;
      for (w.at = 0; w.at < set.waves.length; w.at++) {
        w.state = 'breath'; w.t = BREATH; w.tick(yaw);
        expect(r.fight.foes.map((f) => f.kind.id)).toEqual(set.waves[w.at]);
        const h = r.hero.pos;
        for (const f of r.fight.foes) {
          expect(f.awake).toBe(true);
          expect(Math.hypot(f.pos.x - h.x, f.pos.z - h.z)).toBeGreaterThan(4);
          expect(r.fight.nav.path(f.pos, h)).not.toBeNull();
          if (yaw === 0) expect(Math.abs(angDiff(yaw, Math.atan2(h.x - f.pos.x, h.z - f.pos.z)))).toBeLessThan(0.9);
        }
        for (const f of [...r.fight.foes]) r.fight.remove(f);
      }
    }
  }, 120_000);
  it('a fall brings the same wave back, and Restart the first one, in the middle of a fight too', async () => {
    const { r, w } = await start(1);
    w.at = 1;
    r.run(BREATH + 0.2);
    expect(w.state).toBe('fight');
    expect(r.run(120, () => w.state === 'down')).toBe(true); // nobody plays
    r.run(LIE + 0.1);
    expect([w.state, w.at, r.fight.foes.length, r.fighter.hp]).toEqual(['breath', 1, 0, r.fighter.maxHp]);
    r.run(BREATH + 1);
    w.restart('pole');
    expect([w.set.id, w.at, w.state, r.fight.foes.length]).toEqual(['pole', 0, 'breath', 0]);
    r.run(BREATH + 0.1);
    expect(r.fight.foes.map((f) => f.kind.id)).toEqual(['red_pole']);
  }, 30_000);
});
