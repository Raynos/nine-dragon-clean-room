// Exercise the actual district collisions, including t16's intersection
// with the salvage roof. The same apertures are in the navigation build.
import { describe, expect, it } from 'vitest';
import { StackCity } from '../src/ground/stack';
import { Bot, rig } from './bot';

async function yard() {
  const b = new StackCity().builds.get('through-tower-station')!;
  return rig(b.parts.filter((p) => !p.soft), { anchors: b.anchors });
}

describe('Tower Yard', () => {
  it('links both stairs to a single usable fighting roof', async () => {
    const place = await yard();
    const bot = new Bot(place, { x: 63.31, y: 255.08, z: 28 });
    const h = bot.hero;
    bot.stick(1, 0);
    expect(bot.run(6, () => h.pos.x >= 85.74), JSON.stringify(h.pos)).toBe(true);
    expect(h.pos.y).toBeCloseTo(260, 1);
    bot.stick(0, 1);
    expect(bot.run(5, () => h.pos.z > 42.21), JSON.stringify(h.pos)).toBe(true);
    expect(h.pos.y).toBeCloseTo(255, 1);
    bot.stick(0, -1);
    expect(bot.run(5, () => h.pos.z < 29.08), JSON.stringify(h.pos)).toBe(true);
    expect(h.pos.y).toBeCloseTo(260, 1);
    bot.stick(-1, 0);
    expect(bot.run(6, () => h.pos.x < 63.9), JSON.stringify(h.pos)).toBe(true);
    expect(h.pos.y).toBeCloseTo(255, 1);
  });
});
