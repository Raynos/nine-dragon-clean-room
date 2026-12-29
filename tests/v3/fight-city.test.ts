// The actual two flights under Red Door, with the baked ways and the room
// geometry loaded. Tao stands his ground without a refill or a reset.
import { expect, it } from 'vitest';
import { Fight } from '../../src/combat/fight';
import { send } from '../../src/foes/kinds';
import { Climber } from '../../src/move/climber';
import { Ring } from '../combat/ring';
import { cityBody, here } from '../zone/city-body';
import { all } from '../zone/follows';

it.skipIf(!here)('the last docker on the Red Door stair walks down and lands a blow', async () => {
  const { place } = await cityBody();
  try {
    const edge = { x: 138.79, y: 188.3, z: 21.86 };
    const foot = { x: 142.2, y: 183.6, z: 19.6 };
    const hero = new Climber(place, foot, 0);
    const fight = new Fight({ place, hero, level: 8, seed: 'reach', nav: all });
    const r = new Ring(fight);
    r.look.yaw = Math.atan2(foot.x - edge.x, foot.z - edge.z);
    const man = send(fight, 'docker', 8, edge, { committed: true });
    man.wake();
    let last = { ...man.pos }, widest = 0, seen = 0, moved = 0;
    const hit = r.run(18, () => {
      const p = man.pos, d = Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z);
      widest = Math.max(widest, d);
      if (fight.seesAt(p)) seen += d;
      moved += d;
      last = { ...p };
      return r.of('hurt').length > 0;
    });
    if (process.env.TRACE) console.info('RED DOOR', { hit, at: fight.time, widest, seen, moved, hp: fight.fighter.hp });
    expect(widest).toBeLessThan(.4);
    expect(man.rescued).toBe(0);
    expect(seen).toBeGreaterThan(1);
    expect(r.of('kill')).toEqual([]);
    expect(hit).toBe(true);
    expect(fight.fighter.hp).toBeLessThan(fight.fighter.maxHp);
  } finally { place.phys.world.free(); }
}, 180_000);
