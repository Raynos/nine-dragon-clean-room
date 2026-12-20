import { expect, it } from 'vitest';
import { StackCity } from '../src/ground/stack';
import { PRACTICE } from '../src/places/stack/vein';
import { Bot, rig } from './bot';

async function vein(x: number, y: number, z: number) {
  const city = new StackCity();
  const b = city.builds.get('dragon-vein')!;
  const parts = [...b.parts,...city.builds.get('taiping-ward')!.parts];
  const place = await rig(parts.filter(p => !p.soft), { anchors:b.anchors, updrafts:b.updrafts });
  const bot = new Bot(place, { x, y: y + .08, z });
  const walk = (x: number,y:number,z:number) => {
    const h = bot.hero;
    const ok = bot.run(14,() => {
      const dx = x-h.pos.x, dz = z-h.pos.z, d = Math.hypot(dx,dz);
      bot.stick(dx/Math.max(1,d),dz/Math.max(1,d));
      return d < .23;
    });
    bot.stick(0,0); bot.run(.34);
    const msg = JSON.stringify({ target:[x,y,z], at:h.pos });
    expect(ok,msg).toBe(true);
    expect(Math.abs(h.pos.y-y),msg).toBeLessThan(.32);
    expect(h.grounded,msg).toBe(true);
  };
  return { bot, walk };
}

it('takes the Warm Row practice plume through the aperture onto the trunk bridge',async () => {
  const { x,y,z } = PRACTICE, { bot } = await vein(x,y,z), h = bot.hero;
  bot.look.yaw = -Math.PI / 2;
  bot.pad.press('jump');
  expect(bot.run(1.6,() => h.st === 'glide')).toBe(true);
  bot.pad.release('jump');
  expect(bot.run(5,() => h.pos.x>-59.4 && h.pos.y>214), JSON.stringify(h.pos)).toBe(true);
  bot.pad.tap('jump');
  expect(bot.run(2,() => h.grounded)).toBe(true);
  expect(h.pos.y,JSON.stringify(h.pos)).toBeCloseTo(214,1);
  expect(h.pos.x).toBeGreaterThan(-61.5);
  expect(h.pos.x).toBeLessThan(-50.5);
});

it('walks the Works stair and both red main levels without steam or a hook',async () => {
  const { walk } = await vein(-26.5,206,18);
  walk(-26.5,206,24);
  walk(-30,206,27);
  walk(-30,206,39.97);
  walk(-43.1,206,39.97);
  walk(-43.1,206,47.5);
  walk(-19.5,215,47.5);
  walk(-12,215,47.5);
  walk(-12,215,53);
  walk(22,215,53);
  walk(22,210,60);
  walk(18.5,210,60);
  walk(6.5,215,60);
  walk(6.5,215,53);
  walk(43,215,53);
});

it('reaches the upper Water Gate seal directly from the red main', async () => {
  const { walk } = await vein(33,215,53);
  walk(43,215,53);
  walk(43,215,46);
  walk(43,230,17);
  walk(46.5,230,17);
});
