// P6: a bot with a pad climbs the 100 m tower, and nothing on the way is luck.
import { beforeAll, describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { ClimbBot } from '../../src/move/climb-bot';
import { Climber, type MoveEvent } from '../../src/move/climber';
import { buildClimbYard, type Yard } from '../../src/move/yard';

let place: Place;
let yard: Yard;
beforeAll(async () => { yard = buildClimbYard(); place = new Place(await Physics.create(), yard.geo); });

describe('the 100 m tower', () => {
  it('a bot goes up it with every move in turn', () => {
    const hero = new Climber(place, yard.geo.spawn, Math.PI, yard.catches), bot = new ClimbBot(hero), look = { yaw: 0, pitch: 0 };
    hero.umbrella = false;
    const seen: MoveEvent[] = [], log: string[] = [];
    hero.onMove = (e) => { seen.push(e); };
    let leg = 0, t = 0;
    for (; t < 240 && !bot.done && !hero.dead; t += M.tick) {
      bot.think(look);
      hero.tick(bot.pad, look);
      place.phys.step();
      if (bot.leg !== leg) { leg = bot.leg; log.push(`${t.toFixed(1)} s: leg ${leg}, ${hero.pos.y.toFixed(1)} m, misses ${bot.misses}`); }
    }
    log.push(`end ${t.toFixed(1)} s, leg ${bot.leg}, ${hero.st} at ${hero.pos.x.toFixed(2)} ${hero.pos.y.toFixed(2)} ${hero.pos.z.toFixed(2)}, misses ${bot.misses}`);
    if (process.env.SAY) console.log(log.join('\n'));
    expect(hero.dead).toBe(false);
    expect(bot.done, log.join('\n')).toBe(true);
    expect(hero.pos.y).toBeGreaterThan(99.9);
    expect(bot.misses).toBe(0);
    for (const type of ['catch', 'over', 'wallrun', 'leap', 'grab'] as const) expect(seen.some((e) => e.type === type), type).toBe(true);
  });
});
