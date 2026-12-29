import { expect, it, vi } from 'vitest';
import { REACH } from '../../src/foes/reach';
import { send } from '../../src/foes/kinds';
import { GridNav } from '../../src/foes/nav';
import { box } from '../bot';
import { ring } from '../combat/ring';

it('a baton guard above Tao steps off the landing before winding up his first blow', async () => {
  const r = await ring({ boxes: [box(0, 51, -1.6, 2, 1, .76)] });
  const { fight, hero } = r;
  const foe = send(fight, 'baton', 1, { x: 0, y: 52.05, z: -1.6 }, { committed: true });
  foe.wake();
  expect(r.run(8, () => !!foe.act)).toBe(true);
  expect(Math.abs(foe.pos.y - hero.pos.y)).toBeLessThan(1.3);
  expect(foe.rescued).toBe(0);
  fight.phys.world.free();
});

it('a guard close by through a closed door takes the opening around it', async () => {
  const r = await ring({ boxes: [box(0, 51.6, -.95, 2.3, 1.6, .12)] });
  const { fight } = r;
  const foe = send(fight, 'baton', 1, { x: 0, y: 50, z: -1.9 }, { committed: true });
  foe.wake();
  let side = 0;
  expect(r.run(5, () => {
    if (Math.abs(foe.pos.z + .95) < .45) side = Math.max(side, Math.abs(foe.pos.x));
    return !!foe.act;
  })).toBe(true);
  expect(side).toBeGreaterThan(2.3);
  expect(foe.rescued).toBe(0);
  fight.phys.world.free();
});

it('a missing spawn floor sends the guard back from outside the picture', async () => {
  const r = await ring();
  const foe = r.fight.spawn('cleaver_boy', 1, { x: 204, y: 50, z: -5 }, { committed: true });
  foe.wake();
  expect(r.run(16, () => Math.abs(foe.pos.x) < 25)).toBe(true);
  expect(r.fight.seesAt(foe.pos)).toBe(false);
  expect(foe.pos.z).toBeGreaterThan(REACH.lens);
  expect(r.run(5, () => Math.hypot(foe.pos.x, foe.pos.z) < 3)).toBe(true);
  expect(r.of('kill')).toEqual([]);
  r.fight.phys.world.free();
});

it.each([.8, 4])('takes a continuous path off a disconnected patch of radius %d m', async radius => {
  const r = await ring({ level: 6 }), { fight, hero } = r, map = fight.nav;
  const start = { ...hero.pos, z: hero.pos.z - 6 };
  const gap = (p: typeof start) => Math.hypot(p.x - start.x, p.z - start.z);
  const foe = fight.spawn('cleaver_boy', 6, start, { committed: true, nav: {
    nearest: (p, radius) => map.nearest(p, radius),
    lineClear: (a, b) => (gap(a) >= radius || gap(b) < .2) && map.lineClear(a, b),
    path: (a, b) => gap(a) < radius && gap(b) > .2 ? null : map.path(a, b),
  } });
  foe.wake();
  const wait = radius < REACH.beside ? REACH.steps : REACH.comes;
  let prev = { ...foe.pos }, widest = 0;
  const met = r.run(wait + 10, () => {
    widest = Math.max(widest, Math.hypot(foe.pos.x - prev.x, foe.pos.y - prev.y, foe.pos.z - prev.z));
    prev = { ...foe.pos };
    return Math.hypot(foe.pos.x - hero.pos.x, foe.pos.z - hero.pos.z) < 2.5;
  });
  if (process.env.TRACE) console.info('JOIN', { wait, widest, time: fight.time });
  expect(met).toBe(true);
  expect(fight.time).toBeGreaterThan(wait);
  expect(widest).toBeLessThan(.25);
  fight.phys.world.free();
});

// A waist-high wall leaves the whole approach in view. The second guard starts
// just beyond the surveyed ground, on the same physical floor.
it.each([false, true])('walks around the wall in sight, missing floor on grid %s', async (off) => {
  const r = await ring({ boxes: [box(0, 50.56, -4, 2.2, .56, .35)] });
  const { fight } = r, start = { x: 0, y: 50, z: -8.25 };
  const nav = off ? new GridNav(fight.phys, { min: { x: -8, y: 48, z: -7 }, max: { x: 8, y: 54, z: 5 } }) : fight.nav;
  expect(nav.nearest(start, .6) === null).toBe(off);
  expect(nav.lineClear(start, r.hero.pos)).toBe(false);
  expect(fight.seesAt(start)).toBe(true);
  const foe = fight.spawn('cleaver_boy', 1, start, { committed: true, nav });
  foe.wake();
  let prev = { ...foe.pos }, widest = 0, side = 0;
  const reached = r.run(REACH.comes, () => {
    const p = foe.pos;
    widest = Math.max(widest, Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z));
    if (Math.abs(p.z + 4) < .4) side = Math.max(side, Math.abs(p.x));
    prev = { ...p };
    return !!foe.act;
  });
  if (process.env.TRACE) console.info('Detour', { reached, widest, side, time: fight.time });
  expect(reached).toBe(true);
  expect(side).toBeGreaterThan(2.2);
  expect(widest).toBeLessThan(.2);
  expect(fight.time > REACH.steps).toBe(off);
  expect(r.of('kill')).toEqual([]);
  fight.phys.world.free();
});

it('walks out of sight before taking a hidden route back into the fight', async () => {
  const r = await ring({ boxes: [box(1.33, 51.65, -5.5, .73, 1.65, .32)] });
  const { fight } = r, start = { x: 0, y: 50, z: -8 }, map = fight.nav;
  // Only a street behind the lens joins the hero's route.
  const shut = (p: typeof start, q: typeof start) => p.z < 7.5 && q.z > -7;
  const foe = fight.spawn('cleaver_boy', 1, start, { committed: true, nav: {
    nearest: (p, radius) => map.nearest(p, radius),
    lineClear: (p, q) => !shut(p, q) && map.lineClear(p, q),
    path: (p, q) => shut(p, q) ? null : map.path(p, q),
  } });
  foe.wake();
  let last = { ...foe.pos }, jumps = 0;
  expect(fight.seesAt(start)).toBe(true);
  r.run(REACH.comes + 5, () => {
    const p = foe.pos;
    if (Math.hypot(p.x - last.x, p.z - last.z) > .25) {
      expect(fight.seesAt(last)).toBe(false);
      expect(fight.seesAt(p)).toBe(false);
      expect(p.z).toBeGreaterThan(7.5);
      jumps++;
    }
    last = { ...p };
    return !!jumps;
  });
  expect(jumps).toBe(1);
  expect(r.of('kill')).toEqual([]);
  fight.phys.world.free();
});

it.each([50, 58])('logs one exit without credit when a closed floor has no route for a minute, spawn y=%d', async y => {
  const r = await ring({ boxes: [box(0, 54, -8, 1.5, 4, 1.5)], at: { x: 0, y: 58.05, z: -8 } });
  const { fight } = r;
  // An unbuilt home 8 m above the real street mustn't count as a win at 12 s.
  const foe = fight.spawn('cleaver_boy', 1, { x: 0, y, z: -4 }, { committed: true });
  foe.wake();
  const log = vi.spyOn(console, 'info');
  try {
    r.run(REACH.off - .25);
    expect(foe.alive).toBe(true);
    r.run(3);
    expect(log.mock.calls.filter(([m]) => /OUT OF REACH.*has run off/.test(String(m)))).toHaveLength(1);
  } finally { log.mockRestore(); }
  expect(foe.gone).toBe(true);
  expect(r.of('kill').map(({ cause, credited, xp }) => ({ cause, credited, xp }))).toEqual([{ cause: 'lost', credited: false, xp: 0 }]);
  expect(fight.fighting).toBe(false);
  fight.phys.world.free();
});
