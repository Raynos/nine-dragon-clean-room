// Eleven kinds at once for minutes: the rule R1 broke, two attackers at most, of every kind together.
import { describe, expect, it } from 'vitest';
import { ORDINARY } from '../../src/combat/bot';
import { FOES, type KindId } from '../../src/foes/data';
import { M } from '../../src/metrics';
import { ring } from './ring';
import { Drawn, inside, told, Watch } from './watch';

describe('a crowd', () => {
  it('ten foes of every kind at once: never more than two attack, melee, shots, smoke, marks, calls and elites together', async () => {
    const kinds: KindId[] = ['cleaver_boy', 'toll_shooter', 'runner', 'red_pole', 'painted_knife', 'rope_dart', 'lantern_smoker', 'visor_gunner', 'lookout', 'neon_hawk', 'hopper'];
    const total = { ticks: 0, busy: 0, hurts: 0, kinds: new Set<string>() }, out: Drawn['out'] = [];
    for (const seed of [1, 2, 3]) {
      const r = await ring({ level: 6, seed });
      r.face(kinds, 9);
      r.play(ORDINARY, seed);
      const w = new Watch(r), drawn = new Drawn(r);
      // the hero cannot die here: the sample has to be long
      for (let i = 0; i < 100 / M.tick; i++) {
        r.tick(); w.tick(); drawn.tick();
        r.fighter.hp = Math.max(r.fighter.hp, r.fighter.maxHp * 0.6);
        if (i % 300 === 0) for (const k of kinds) if (!r.fight.foes.some((f) => f.kind.id === k)) { const p = r.fight.nav.nearest({ x: r.fight.rng.range(-20, 20), y: 50, z: r.fight.rng.range(-20, 20) }, 4)!; r.fight.spawn(k, 6, p).wake(); }
      }
      out.push(...drawn.out);
      expect(w.most).toBe(FOES.slots);
      expect(w.off).toEqual([]);
      expect(w.stuck).toEqual([]);
      total.ticks += w.ticks; total.busy += w.busy; total.hurts += told(r).hurts;
      for (const t of r.of('tell')) total.kinds.add(t.tell.attack.strike);
      // two blows never fall together: the mercy after one covers the other
      const hs = r.of('hurt');
      for (let i = 1; i < hs.length; i++) expect(hs[i].t - hs[i - 1].t).toBeGreaterThan(0.4);
    }
    inside(out);
    expect(total.hurts).toBeGreaterThan(40);
    expect(total.busy / total.ticks).toBeGreaterThan(0.5); // and it is a fight, not a queue
    expect([...total.kinds].sort()).toEqual(['arc', 'call', 'dash', 'leap', 'mark', 'pull', 'ring', 'shot', 'smoke'].filter((k) => k !== 'leap' || total.kinds.has('leap')));
  }, 180_000);
});
