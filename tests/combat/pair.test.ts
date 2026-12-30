import { expect, it } from 'vitest';
import { FINISHER, RULES } from '../../src/combat/data';
import { OWN } from '../../src/foes/kinds';
import { M } from '../../src/metrics';
import { SafetyLine } from '../../src/move/line';
import { ring } from './ring';

it('steps into or backs out to the shared mark, then holds both actors until release', async () => {
  for (const gap of [0.85, 1.25, 2.85]) {
    const r = await ring({ level: 3 }), [f] = r.face(['cleaver_boy'], gap);
    r.run(0.1);
    f.turnedAside(true); f.turnedAside(true);
    r.run(0.05);
    expect(r.fighter.finish).toBe(f);
    r.hand.tap('attack'); r.tick();
    const start = r.fight.time - M.tick;
    expect(r.fighter.act?.move).toBe(FINISHER);
    r.hand.move.y = 1;
    r.run(1, () => r.fight.time - start > 0.3);
    const at = { ...f.pos };
    for (let i = 0; i < 130 && r.fighter.act?.kill; i++) {
      if (i === 25) { r.hand.tap('jump'); r.hand.tap('holster'); r.hand.tap('parry'); }
      r.tick();
      const h = r.hero.pos;
      expect(Math.hypot(h.x - f.pos.x, h.z - f.pos.z)).toBeCloseTo(RULES.pairDistance, 2);
      expect(Math.hypot(at.x - f.pos.x, at.z - f.pos.z)).toBeLessThan(0.01);
      expect(Math.cos(f.facing - r.hero.facing)).toBeCloseTo(-1, 2);
      expect(r.hero.grounded).toBe(true);
      expect(r.fighter.drawn).toBe('melee');
    }
    expect(r.fight.time - start).toBeCloseTo(1.4 + RULES.finishStop * M.tick, 3); // (the clock runs on through the hold)
    expect(r.of('finish')).toHaveLength(1);
    expect(r.of('kill')).toHaveLength(1);
  }
});

it('gives a wide strike one shared impact hold even if it hits three targets', async () => {
  const r = await ring();
  r.face(['cleaver_boy', 'cleaver_boy', 'cleaver_boy'], 2.1);
  r.hand.tap('heavy'); r.run(0.7);
  const stops = r.of('hit').map((e) => e.hit.stop).filter((n) => n > 0);
  expect(r.of('hit')).toHaveLength(3);
  expect(stops).toHaveLength(1);
  expect(stops[0] * M.tick).toBeLessThanOrEqual(0.15);
});

it.each([-1, 1])('a third guard carries his momentum past the occupied finishing mark on side %i', async side => {
  const r = await ring({ level: 3 }), [f] = r.face(['cleaver_boy'], 1.95);
  r.run(.1);
  f.turnedAside(true);
  f.turnedAside(true);
  r.run(.05);
  expect(r.fighter.finish).toBe(f);
  const h = r.hero.pos;
  const other = r.fight.spawn('cleaver_boy', 3, { x: h.x + side * .6, y: h.y, z: h.z - .9 });
  other.wake();
  other.hold(2);
  other.grounded = true;
  other.vel.x = -side * 4.2;
  other.vel.z = 2.7;
  r.hand.tap('attack');
  r.tick();
  expect(r.fighter.paired).toBe(f);
  const start = r.fight.time;
  let closest = Infinity, speed = 0;
  for (let i = 0; i < 90 && r.fighter.paired; i++) {
    r.tick();
    const dx = other.pos.x - h.x, dz = other.pos.z - h.z;
    closest = Math.min(closest, Math.hypot(dx, dz));
    speed = Math.max(speed, Math.hypot(other.vel.x, other.vel.z));
    if (r.fight.time - start > .32) expect(side * dx).toBeGreaterThan(.55);
  }
  expect(closest).toBeGreaterThan(.57);
  expect(speed).toBeLessThan(5.5);
  expect(r.of('finish')).toHaveLength(1);
});

it('a reserve changing ends yields most of the step to his active partner', async () => {
  const r = await ring({ level: 3 }), h = r.hero.pos;
  const guard = (x: number, hold: number) => {
    const f = r.fight.spawn('cleaver_boy', 3, { x: h.x + x, y: h.y, z: h.z - 2 });
    f.wake();
    f.hold(hold);
    f.grounded = true;
    f.line = new SafetyLine({ ...f.pos });
    return f;
  };
  const lead = guard(-.32, 2), reserve = guard(.32, Infinity);
  const xl = lead.pos.x, xr = reserve.pos.x;
  r.tick();
  expect(lead.pos.x).toBeLessThan(xl);
  expect(reserve.pos.x - xr).toBeGreaterThan(2 * (xl - lead.pos.x));
  expect(reserve.waits).toBe(true);
});

it.each([-1, 1])('a guard rushing a planted sword cut stops short and keeps his side step on %i', async side => {
  const r = await ring({ level: 3 }), [f] = r.face(['cleaver_boy'], .74);
  f.grounded = true;
  f.hold(1);
  f.vel.z = 4.3;
  f.vel.x = side * 1.3;
  r.hand.tap('attack');
  let closest = Infinity;
  for (let i = 0; i < 15; i++) {
    r.tick();
    const h = r.hero.pos;
    closest = Math.min(closest, Math.hypot(f.pos.x - h.x, f.pos.z - h.z));
  }
  expect(closest).toBeGreaterThan(.54);
  expect(side * (f.pos.x - r.hero.pos.x)).toBeGreaterThan(.045);
  expect(r.of('hit')).toHaveLength(1);
});

it.each(['swing', 'high'])('a roof guard plants short of a stationary target and still lands his %s on time', async id => {
  const r = await ring({ level: 3 }), h = r.hero.pos;
  const f = r.fight.spawn('cleaver_boy', 3, { ...h, z: h.z - 1.04 }, { own: OWN.baton });
  f.wake();
  f.grounded = true;
  f.line = new SafetyLine({ ...f.pos });
  const a = f.kind.attacks.find(a => a.id === id)!, at = r.fight.time + a.wind;
  f.begin(a, at);
  let closest = Infinity;
  while (r.fight.time < at + .05 && !r.of('hurt').length) {
    r.tick();
    closest = Math.min(closest, Math.hypot(f.pos.x - h.x, f.pos.z - h.z));
  }
  expect(r.of('hurt')).toHaveLength(1);
  expect(r.fight.time).toBeCloseTo(at, 2);
  expect(closest).toBeGreaterThan(.55);
});

it('leaves a scripted stance in place during the windup instead of pushing the opponent out of a lesson', async () => {
  const r = await ring({ level: 3 }), h = r.hero.pos;
  const own = { ...OWN.baton, mind: () => ({ fight: () => true }) };
  const f = r.fight.spawn('cleaver_boy', 3, { ...h, z: h.z - .4 }, { own });
  f.wake();
  f.grounded = true;
  const { x, z } = f.pos;
  r.hand.tap('attack');
  r.tick();
  expect(r.fighter.act).toBeTruthy();
  expect(r.of('hit')).toHaveLength(0);
  expect(Math.hypot(f.pos.x - x, f.pos.z - z)).toBeLessThan(.002);
});

it.each([-1, 1])('a reserve at shoulder %i stays clear of a sword cut while changing ends without becoming a target', async side => {
  const r = await ring({ level: 3 }), h = r.hero.pos;
  const f = r.fight.spawn('cleaver_boy', 3, { x: h.x + .16 * side, y: h.y, z: h.z - .78 });
  f.wake();
  f.hold(Infinity);
  f.hidden = f.grounded = true;
  f.line = new SafetyLine({ ...f.pos });
  f.vel.z = 4.2;
  r.hand.tap('attack');
  let closest = Infinity;
  for (let i = 0; i < 18; i++) {
    r.tick();
    closest = Math.min(closest, Math.hypot(f.pos.x - h.x, f.pos.z - h.z));
  }
  expect(closest).toBeGreaterThan(.5);
  expect(side * (f.pos.x - h.x)).toBeGreaterThan(.2);
  expect(f.waits).toBe(true);
  expect(r.of('hit')).toHaveLength(0);
});

it('a downed opponent stays put as an incoming sword arm clears him', async () => {
  const r = await ring({ level: 3 }), [f] = r.face(['cleaver_boy'], .34);
  f.grounded = true;
  f.st = 'down';
  f.stT = 0;
  const { x, z } = f.pos;
  r.hand.tap('attack');
  r.tick();
  expect(f.st).toBe('down');
  expect(Math.hypot(f.pos.x - x, f.pos.z - z)).toBeLessThan(.002);
});

it('a guard can close over the fallen man during the follow-through of a finisher', async () => {
  const r = await ring({ level: 3 }), [f] = r.face(['cleaver_boy'], 1.95);
  r.run(.1);
  f.turnedAside(true);
  f.turnedAside(true);
  r.run(.05);
  r.hand.tap('attack');
  r.run(1.05);
  expect(f.alive).toBe(false);
  expect(r.fighter.paired).toBe(f);
  const next = r.fight.spawn('cleaver_boy', 3, { ...f.pos, x: f.pos.x + .57 });
  next.wake();
  next.grounded = true;
  next.hold(1);
  next.vel.x = -2;
  const before = next.pos.x;
  r.tick();
  expect(next.pos.x).toBeLessThan(before - .02);
});
