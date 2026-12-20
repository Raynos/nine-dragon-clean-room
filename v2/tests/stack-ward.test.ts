import { describe, expect, it } from 'vitest';
import { StackCity } from '../src/ground/stack';
import { WARD_POWER } from '../src/places/stack/ward';
import { Bot, rig } from './bot';

async function ward(x: number, y: number, z: number) {
  const b = new StackCity().builds.get('taiping-ward')!;
  const p = await rig(b.parts.filter(q => !q.soft), { anchors: b.anchors });
  const bot = new Bot(p, { x, y: 250.08 + y, z });
  const walk = (x: number, y: number, z: number) => {
    const h = bot.hero;
    const ok = bot.run(13, () => {
      const dx = x - h.pos.x, dz = z - h.pos.z, d = Math.hypot(dx, dz);
      bot.stick(dx / Math.max(1, d), dz / Math.max(1, d));
      return d < .204;
    });
    bot.stick(0, 0); bot.run(.36);
    const msg = JSON.stringify({ target: [x, y, z], at: h.pos });
    expect(ok, msg).toBe(true);
    expect(Math.hypot(h.pos.x - x, h.pos.y - 250 - y, h.pos.z - z), msg).toBeLessThan(.56);
    expect(h.grounded, msg).toBe(true);
  };
  return { bot, walk };
}

describe('Water Gate and Noodle Court', () => {
  it('walks the balcony from Water Gate, descends to the hand crank, then reaches both controls and the clinic', async () => {
    const { walk } = await ward(50, -20, 59);
    walk(50, -20, 18);
    walk(47.57, -20, 10);
    walk(47.57, -20, -3.18);
    walk(47.57, -20, 10);
    walk(27.94, -30, 10);
    walk(27.94, -30, 7);
    walk(32, -30, 7);
    walk(...WARD_POWER[1].at);
    walk(32, -30, 6.79);
    walk(42.12, -30, 6.79);
    walk(43.15, -30, 5.1);
    walk(44.85, -30, 5.1);
    walk(...WARD_POWER[0].at);
    walk(...WARD_POWER[2].at);
    walk(42, -30, -13);
    walk(42, -30, -50);
  });
  it('follows the other stair and traverses Laundry Deck as far as the Vein gate', async () => {
    const { walk } = await ward(53, -20, 14);
    walk(53, -30, -9.62);
    walk(42, -30, -9.62);
    walk(42, -30, -14.5);
    walk(-20, -30, -14.5);
  });
  it('hooks the high evacuation landing from beside the battery', async () => {
    const { bot } = await ward(42.15, -30, 1.14);
    const h = bot.hero, eye = h.eye, a = bot.place.anchors.near(eye, 18).find(p => p.id === 'ward-evac')!;
    bot.look.yaw = Math.atan2(eye.x - a.x, eye.z - a.z);
    bot.look.pitch = Math.atan2(a.y - eye.y, Math.hypot(eye.x - a.x, eye.z - a.z));
    bot.run(.18);
    expect(h.hook?.id).toBe(a.id);
    bot.pad.tap('grapple'); bot.run(2.43);
    expect(h.pos.y, JSON.stringify(h.pos)).toBeCloseTo(230, 1);
    expect(h.grounded).toBe(true);
  });
});

describe('Ward side streets', () => {
  it('walks the two flats and their upper kitchen, then descends beneath the gallery', async () => {
    const { walk } = await ward(-18.5, -30, -14.5);
    walk(-18.5, -30, -36);
    walk(-23, -30, -36);
    walk(9, -30, -36);
    walk(9, -30, -29.1);
    walk(16.6, -30, -29.1);
    walk(16.6, -26.262, -40.35);
    walk(12.63, -26.262, -40.35);
    walk(16.6, -26.262, -40.35);
    walk(16.6, -30, -29.1);
    walk(13.51, -30, -29.1);
    walk(13.51, -30, -46.81);
  });
  it('leaves the fire stair and Coffin Homes open from the tank yard', async () => {
    const { walk } = await ward(57.49, -20, -7);
    walk(57.49, -20, 2);
    walk(78, -20, 2);
    walk(57.49, -20, 2);
    walk(57.49, -20, -30);
    walk(64, -20, -30);
    walk(64, -30, -62);
  });
});

it('fits the trade interiors into every physical shop recess', () => {
  const city = new StackCity();
  for (const district of city.builds.values()) for (const m of district.marks) if (m.kind === 'street-shop') {
    const [w, , d] = m.size!;
    // A smaller shuttered unit is rejected by the street-shop renderer.
    expect(w, JSON.stringify(m)).toBeGreaterThanOrEqual(6);
    expect(d, JSON.stringify(m)).toBeGreaterThanOrEqual(3);
    const [x, y, z] = m.at, n = m.id === 'noodles' ? .81 : -.32;
    const cx = x - .68 * Math.cos(m.yaw) + n * Math.sin(m.yaw);
    const cz = z + .68 * Math.sin(m.yaw) + n * Math.cos(m.yaw);
    expect(district.parts.some(p => p.shade === 'wood' && !p.soft && !p.ghost &&
      Math.hypot(p.x - cx, p.z - cz, p.y + p.hy - y - .94) < .01), JSON.stringify(m)).toBe(true);
  }
});
