// Ten minutes of the arena, den to den, played by a bot with an ordinary player's eyes and thumbs.
import { describe, expect, it } from 'vitest';
import { ORDINARY } from '../../src/combat/bot';
import { FOES } from '../../src/foes/data';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';
import { arenaRing } from './ring';
import { Drawn, inside, told, Watch } from './watch';

describe('the soak', () => {
  it('ten minutes round the arena: foes stay on the floor, nobody sticks, every hit was told', async () => {
    const w: Watch[] = [], totals = { hurts: 0, kills: 0, downs: 0, leaps: 0, least: Infinity, rescued: 0, hops: 0, lost: 0, yanks: 0, drops: 0 };
    const hops = new Map<Foe, number>(), out: Drawn['out'] = [];
    for (const [seed, level] of [[1, 2], [2, 4], [3, 6], [4, 5]] as const) {
      const r = await arenaRing(level, { seed }), b = r.play(ORDINARY, seed), watch = new Watch(r), drawn = new Drawn(r), rooms = r.arena.dens;
      w.push(watch);
      let den = 0, t = 0;
      for (let i = 0; i < 150 / M.tick; i++) {
        r.tick(); watch.tick(); drawn.tick(); t += M.tick;
        if (!b.goal || t > 22 || (!r.fight.fighting && Math.hypot(b.goal.x - r.hero.pos.x, b.goal.z - r.hero.pos.z) < 1.5)) {
          const d = rooms[den++ % rooms.length].box;
          b.goal = r.fight.nav.nearest({ x: r.fight.rng.range(d.min.x + 2, d.max.x - 2), y: r.hero.pos.y, z: r.fight.rng.range(d.min.z + 2, d.max.z - 2) }, 8);
          t = 0;
        }
        for (const f of r.fight.foes) { totals.rescued = Math.max(totals.rescued, f.rescued); hops.set(f, f.hops); }
        if (r.fighter.down) { totals.downs++; r.fight.revive(r.arena.geo.spawn); }
      }
      out.push(...drawn.out);
      const k = told(r);
      totals.hurts += k.hurts; totals.least = Math.min(totals.least, k.least);
      totals.kills += r.of('kill').length; totals.lost += r.of('kill').filter((e) => e.cause === 'lost').length; totals.yanks += r.of('yank').length; totals.drops += r.of('drop_strike').length;
      totals.leaps += r.of('strike').filter((s) => s.tell.attack.strike === 'leap').length;
    }
    totals.hops = [...hops.values()].reduce((a, b) => a + b, 0);
    inside(out);
    console.info('soak', JSON.stringify(totals));
    expect(w.flatMap((x) => x.off)).toEqual([]);
    expect(w.flatMap((x) => x.stuck)).toEqual([]);
    expect(Math.max(...w.map((x) => x.most))).toBeLessThanOrEqual(FOES.slots);
    expect(totals.kills).toBeGreaterThan(40);
    expect(totals.hurts).toBeGreaterThan(20);
    expect(totals.leaps).toBeGreaterThan(0);
    expect(totals.rescued).toBe(0); // put back by teleport
    expect(totals.lost).toBe(0); // taken away for want of any floor
    expect(totals.hops).toBeLessThanOrEqual(2); // thrown onto a spot no way leads to, and hopped back
  }, 120_000);
});
