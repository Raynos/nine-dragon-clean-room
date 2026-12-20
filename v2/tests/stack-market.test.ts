import { describe, expect, it } from 'vitest';
import { StackCity } from '../src/ground/stack';
import { TANKS } from '../src/places/stack/market';
import { Bot, rig } from './bot';

async function market(x: number, y: number, z: number) {
  const b = new StackCity().builds.get('west-market')!;
  const place = await rig(b.parts.filter(p => !p.soft), { anchors: b.anchors });
  const bot = new Bot(place, { x, y: y + 250.08, z });
  // Steer on the world pad and brake before each turn. No warps between
  // the fork, the two puzzle panels and Ling's spot on Food Deck.
  function walk(x: number, y: number, z: number) {
    const ok = bot.run(14, () => {
      const dx = x - bot.hero.pos.x, dz = z - bot.hero.pos.z, d = Math.hypot(dx, dz);
      bot.stick(dx / Math.max(1, d), dz / Math.max(1, d));
      return d < 0.23;
    });
    bot.stick(0, 0); bot.run(0.378);
    const p = bot.hero.pos, msg = JSON.stringify({ target: [x, y, z], at: p });
    expect(ok, msg).toBe(true);
    expect(Math.hypot(p.x - x, p.z - z), msg).toBeLessThan(0.51);
    expect(Math.abs(p.y - y - 250), msg).toBeLessThan(0.282);
    expect(bot.hero.grounded, msg).toBe(true);
  }
  return { bot, walk };
}

describe('West Market streets', () => {
  it('descends past the cloth, takes the fishmongers’ stair and reaches both spray controls before Ling', async () => {
    const { walk } = await market(-86, 5, 15);
    walk(-88, 2, 52.5);
    walk(-68, 6, 52.5);
    walk(-68, 6, 54);
    walk(...TANKS[0].at);
    walk(...TANKS[1].at);
    walk(-15, -2, 56);
    walk(-14.8, -2, 51);
  });
  it('passes the fruit barrows, the ambush and Food Deck by the open ramp', async () => {
    const { walk } = await market(-86, 5, 15);
    walk(-58, 5, 13);
    walk(-39, 1.5, 13);
    walk(-15, -2, 13);
    walk(-15, -2, 32);
    walk(-14.8, -2, 51);
  });
  it('climbs around both ends of the gallery and returns to the arena', async () => {
    const { walk } = await market(-43, -12, 38);
    walk(-43, -12, 31);
    walk(-59.04, -7.5, 31);
    walk(-60, -7.5, 9.91);
    walk(-35.52, -7.5, 9.91);
    walk(-35.52, -7.5, 12.01);
    walk(-48, -12, 12.01);
    walk(-48, -12, 21);
  });
});
