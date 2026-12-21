import { expect, it } from 'vitest';
import { evacuees } from '../src/chapter/evacuees';
import { ESCAPE } from '../src/places/stack/escape';
import { StackCity } from '../src/ground/stack';
import { Bot, rig } from './bot';
import { walk } from './chapter/walk';

it('keeps the departing families and Ma on real navigable ground all the way to shelter', async () => {
  const { nav } = await walk('Evacuation paths');
  const failures: string[] = [];
  for (const pursue of [true, false]) {
    const previous = new Map<string, { x: number; y: number; z: number }>();
    for (let frame = 0; frame < 42 * 10; frame++) {
      const group = evacuees(pursue, frame / 10, 1, ESCAPE.passengers);
      for (const [i, actor] of group.entries()) {
        const { pos: p, person: { id } } = actor;
        const last = previous.get(id);
        if (!nav.nearest(p, 0.411) || last && !nav.lineClear(last, p)) {
          failures.push(id + ' at ' + [p.x, p.y, p.z].map(n => n.toFixed(2)).join(','));
        }
        for (let j = 0; j < i; j++) {
          const q = group[j].pos;
          if (Math.hypot(p.x - q.x, p.z - q.z) < 0.63) failures.push(id + ' overlaps ' + group[j].person.id + ' at ' + frame);
        }
        previous.set(id, p);
      }
    }
    expect(previous.size).toBe(pursue ? 1 : 12);
  }
  expect(failures.length, failures.slice(0, 20).join('\n')).toBe(0);
  for (const p of evacuees(false, 80, 5, ESCAPE.stops[4].at)) expect(nav.nearest(p.pos, 0.39)).toBeTruthy();
}, 20000);

it('follows the chalk from the street, runs through the stop aperture and glides over Temple Court', async () => {
  const city = new StackCity(), b = city.builds.get('dragon-gate-square')!;
  const place = await rig(b.parts.filter(p => !p.soft), { anchors: b.anchors, updrafts: b.updrafts });
  const bot = new Bot(place, { ...ESCAPE.chalk, y: ESCAPE.chalk.y + 0.1 }), hero = bot.hero;
  bot.look.yaw = -Math.PI / 2;
  function walkTo(x: number, z: number) {
    const ok = bot.run(13, () => {
      const dx = x - hero.pos.x, dz = z - hero.pos.z, d = Math.hypot(dx, dz);
      bot.stick(dx / Math.max(1, d), dz / Math.max(1, d));
      return d < 0.19;
    });
    expect(ok, JSON.stringify({ x, z, at: hero.pos })).toBe(true);
    bot.stick(0, 0);
    bot.run(0.28);
  }
  walkTo(-68, -28);
  walkTo(-68, -18);
  walkTo(ESCAPE.chalkWay.x, ESCAPE.chalkWay.z);
  expect(hero.pos.y).toBeCloseTo(ESCAPE.chalkWay.y, 1);
  bot.stick(1, 0);
  expect(bot.run(7, () => hero.pos.x >= ESCAPE.chalkRoof.x), JSON.stringify(hero.pos)).toBe(true);
  bot.pad.press('jump');
  expect(bot.run(1.3, () => hero.st === 'glide'), JSON.stringify(hero.pos)).toBe(true);
  bot.pad.release('jump');
  expect(bot.run(3.2, () => hero.pos.x > 7), JSON.stringify(hero.pos)).toBe(true);
  bot.pad.tap('jump');
  expect(bot.run(2.5, () => hero.grounded), JSON.stringify(hero.pos)).toBe(true);
  expect(hero.pos.x).toBeGreaterThan(7);
  expect(hero.pos.y, JSON.stringify(hero.pos)).toBeCloseTo(250, 1);
});
