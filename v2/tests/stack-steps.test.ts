import { describe, expect, it } from 'vitest';
import { StackCity } from '../src/ground/stack';
import { PAPER_BENCH, PERCHES, perchHold } from '../src/places/stack/steps';
import { TROLLEY, trolleyPose } from '../src/places/stack/trolley';
import { Bot, rig } from './bot';

async function street() {
  const s = new StackCity().builds.get('eighteen-steps')!;
  return rig(s.parts.filter(p => !p.soft), { anchors: s.anchors });
}

describe('Eighteen Steps', () => {
  it('can stand on both the landing board and the floor beside Yee', async () => {
    const {x,y,z,h} = PAPER_BENCH, place = await street();
    const bot = new Bot(place, {x, y: y + 250 + h + .41, z});
    bot.run(1.25);
    expect(bot.hero.grounded).toBe(true);
    expect(Math.abs(bot.hero.pos.y - (y + 250 + h))).toBeLessThan(.05);
    bot.stick(0,-1);
    bot.run(1, () => bot.hero.pos.z < 93.36);
    bot.stick(0,0);
    bot.run(.84);
    expect(bot.hero.grounded).toBe(true);
    expect(bot.hero.pos.z).toBeLessThan(93.37);
    expect(Math.abs(bot.hero.pos.y - (y + 250))).toBeLessThan(.05);
  });
  it('takes the marked stair into the workshop and crosses to the back exit', async () => {
    const place = await street();
    const bot = new Bot(place, { x: -10.9, y: 240.06, z: 82 });
    for (const [x, z] of [[-10.9, 93], [3, 93], [-2, 95], [3, 89], [6.4, 90]]) {
      const h = bot.hero;
      const ok = bot.run(6, () => {
        const dx = x - h.pos.x, dz = z - h.pos.z, d = Math.hypot(dx, dz);
        bot.stick(dx / Math.max(d, 1), dz / Math.max(d, 1));
        return d < .25;
      });
      expect(ok, JSON.stringify(h.pos)).toBe(true);
      expect(h.grounded).toBe(true);
      expect(Math.abs(h.pos.y - 240)).toBeLessThan(.41);
    }
  });
  for (const [i, ledge] of PERCHES.entries()) {
    it('grapples from the freight deck onto landing ' + (i + 1), async () => {
      const place = await street(), at = trolleyPose(ledge[0], 'low');
      const [x, y, z] = perchHold(ledge);
      const deck = place.phys.platform([{ x: 0, y: TROLLEY.deck - 0.08, z: 0, hx: 0.87, hy: 0.08, hz: 0.58 }]);
      place.phys.movePlatform(deck, at.x, at.y, at.z);
      place.phys.step();
      const bot = new Bot(place, { x: at.x, y: at.y + TROLLEY.deck + 0.06, z: at.z });
      const eye = bot.hero.eye;
      bot.look.yaw = Math.atan2(eye.x - x, eye.z - z);
      bot.look.pitch = Math.atan2(y - eye.y, Math.hypot(eye.x - x, eye.z - z));
      bot.run(0.24);
      expect(bot.hero.hook?.id).toBe('trolley-landing-' + i);
      bot.pad.tap('grapple'); bot.run(2);
      expect(bot.hero.pos.y, JSON.stringify(bot.hero.pos)).toBeCloseTo(250 + ledge[4], 1);
      expect(bot.hero.grounded).toBe(true);
    });
  }
});
