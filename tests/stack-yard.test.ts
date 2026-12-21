// Exercise the actual district collisions, including t16's intersection
// with the salvage roof. The same apertures are in the navigation build.
import { describe, expect, it } from 'vitest';
import { footbridge } from '../src/places/stack/footbridge';
import { StackCity } from '../src/ground/stack';
import { Bot, rig } from './bot';

async function yard() {
  const b = new StackCity().builds.get('through-tower-station')!;
  return rig(b.parts.filter((p) => !p.soft), { anchors: b.anchors });
}

describe('Station shortcut', () => {
  it('locks both approaches, then permits a full descent and return via the same gates', async () => {
    const place = await yard();
    const open = footbridge(place.phys, false);
    const top = new Bot(place, { x: 58, y: 261.08, z: 15.4 });
    top.stick(0, 1);
    top.run(1);
    expect(top.hero.pos.z).toBeLessThan(17.01);
    const bottom = new Bot(place, { x: 58, y: 255.08, z: 36.1 });
    bottom.stick(0, -1);
    bottom.run(1);
    expect(bottom.hero.pos.z).toBeGreaterThan(34.76);
    bottom.remove();
    open();
    expect(top.run(6, () => top.hero.pos.z > 36), JSON.stringify(top.hero.pos)).toBe(true);
    expect(top.hero.pos.y).toBeCloseTo(255, 1);
    top.stick(0, -1);
    expect(top.run(6, () => top.hero.pos.z < 15.84), JSON.stringify(top.hero.pos)).toBe(true);
    expect(top.hero.pos.y).toBeCloseTo(261, 1);
  });
});

describe('Tower Yard', () => {
  it('boards the retired coach, walks through its cabin and climbs onto its roof', async () => {
    const place = await yard();
    const bot = new Bot(place, { x: 77.05, y: 255.08, z: 44.91 });
    const h = bot.hero;
    bot.stick(0, 1);
    expect(bot.run(2, () => h.pos.z > 49.32), JSON.stringify(h.pos)).toBe(true);
    expect(h.pos.y).toBeCloseTo(255.68, 1);
    bot.stick(0, -1);
    expect(bot.run(2, () => h.pos.z < 44.41), JSON.stringify(h.pos)).toBe(true);
    bot.stick(0, 0);
    bot.run(0.4);
    const eye = h.eye;
    bot.look.yaw = Math.atan2(eye.x - 79.73, eye.z - 47.69);
    bot.look.pitch = Math.atan2(259.207 - eye.y, Math.hypot(eye.x - 79.73, eye.z - 47.69));
    bot.stick(0.56, 0.82);
    bot.run(0.19);
    bot.stick(0, 0);
    expect(h.hook?.id).toBe('coach-roof');
    bot.pad.tap('grapple');
    bot.run(2);
    expect(h.pos.y).toBeCloseTo(259, 1);
  });


  it('vaults from the west stair onto the actual Inner Balconies lip', async () => {
    const place = await yard();
    const bot = new Bot(place, { x: 74.5, y: 260.37, z: 28.94 }, 0);
    const h = bot.hero;
    const eye = h.eye;
    const target = place.anchors.near(eye, 20).find((p) => Math.abs(p.x - 73) < 0.01 && Math.abs(p.z - 26.16) < 0.01);
    expect(target).toBeDefined();
    const a = target!;
    bot.look.yaw = Math.atan2(eye.x - a.x, eye.z - a.z);
    bot.look.pitch = Math.atan2(a.y - eye.y, Math.hypot(eye.x - a.x, eye.z - a.z));
    bot.stick(-0.43, -0.87);
    bot.run(0.19);
    bot.stick(0, 0);
    expect(h.hook?.id).toBe(a.id);
    bot.pad.tap('grapple');
    bot.run(2);
    expect(h.pos.y, JSON.stringify(h.pos)).toBeCloseTo(266, 1);
    expect(h.pos.z).toBeLessThan(25.98);
  });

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
