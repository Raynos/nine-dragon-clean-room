// K6: a stage's platform, a rising lift, a sledge, a water wheel, a cable, a counterweight. Nobody slips through any of them,
// whatever he presses; he stands still where he stands; and each takes him where it goes. Beside each check, the broken case.
import RAPIER from '@dimforge/rapier3d-compat';
import { describe, expect, it } from 'vitest';
import { fromCar, toCar } from '../../src/core/rides';
import { BODY_C, M } from '../../src/metrics';
import { Six, SIX, Sledge, sledgeLine, SLEDGE, type SixEvent, type SixId } from '../../src/rides/six';
import { SixBot } from '../../src/rides/six-bot';

const UP = { x: 0, y: 0, z: 0, w: 1 }, body = (): RAPIER.Capsule => new RAPIER.Capsule(M.bodyHalfHeight, M.bodyRadius);
/** how deep his body is in anything that moves (m) */
function deep(run: Six): number {
  const p = run.hero.pos, c = { x: p.x, y: p.y + BODY_C, z: p.z }, me = body(); let most = 0;
  for (const r of run.rides.rides) for (const { pose } of r.cars) for (const b of r.spec.car.boxes) {
    const at = fromCar(pose, b); if (Math.hypot(at.x - c.x, at.y - c.y, at.z - c.z) > Math.hypot(b.hx, b.hy, b.hz) + 2) continue;
    const hit = me.contactShape(c, UP, new RAPIER.Cuboid(b.hx, b.hy, b.hz), at, pose.rot, 0); if (hit) most = Math.max(most, -hit.distance);
  }
  return most;
}
const TAKES: Record<SixId, number> = { cloud: 15, lift: 110, sledge: 60, wheel: 60, cable: 45, weight: 40 };
async function open(id: SixId, wild = false, seed = 'six', guards = false) {
  const run = await Six.open(id, { guards }), bot = new SixBot(run, wild, seed), met: SixEvent[] = []; run.on((e) => met.push(e)); run.onTurn = (by) => { bot.look.yaw += by; };
  return { run, bot, met, tick: (): void => { bot.think(); run.tick(bot.hand, bot.look); } };
}

describe('all six', () => {
  it.each(SIX)('%s: takes him where it goes, unhurt, and he is never inside it', async (id) => {
    const r = await open(id); let most = 0;
    for (let i = 0; i < TAKES[id] * 60 && !r.run.there; i++) { r.tick(); most = Math.max(most, deep(r.run)); }
    expect(r.run.there).toBe(true); expect(r.run.falls).toBe(0); expect(most).toBeLessThan(0.02);
  }, 60_000);
  it.each(SIX)('%s: he stands still where he stands on it, all the way', async (id) => {
    const r = await open(id); let a: { x: number; y: number; z: number } | null = null, most = 0, n = 0;
    for (let i = 0; i < TAKES[id] * 60 && !r.run.there; i++) {
      const on = r.run.rides.carrying, v = on?.v ?? 0, { hero } = r.run, held = on !== null && v > 0.5 && (hero.grounded || hero.st === 'hang') && !(hero.st === 'hang' && (hero as unknown as { stT: number }).stT < 0.2);
      if (held && id !== 'sledge' && id !== 'cable') { r.bot.hand.move.x = r.bot.hand.move.y = 0; r.run.tick(r.bot.hand, r.bot.look); } else r.tick();
      if (!held || r.run.rides.carrying !== on) { a = null; continue; }
      const l = toCar(on!.cars[0].pose, hero.pos); if (!a) { if (Math.hypot(hero.vel.x, hero.vel.z) < 0.05 || id === 'sledge') a = l; continue; }
      if (id === 'sledge' && !hero.grounded) { a = null; continue; }
      n++; most = Math.max(most, Math.hypot(l.x - a.x, l.y - a.y, l.z - a.z)); if (n > 25 * 60) break;
    }
    expect(n).toBeGreaterThan(id === 'cloud' ? 240 : 600); expect(most).toBeLessThan(0.05);
  }, 60_000);
  it.each(SIX)('%s: somebody who presses everything goes through no part of it', async (id) => {
    for (const seed of ['a', 'b', 'c', 'd']) {
      const r = await open(id, true, seed); let most = 0, on = 0;
      for (let i = 0; i < 50 * 60; i++) { r.tick(); if (r.run.hero.dead) continue; most = Math.max(most, deep(r.run)); if (r.run.rides.carrying) on++; }
      expect(most, `${seed}, on it for ${(on / 60).toFixed(0)} s`).toBeLessThan(0.05);
    }
  }, 120_000);
  it('the broken ones: who is put in the middle of a lift is seen, and a sledge that leaves him behind too', async () => {
    const { run } = await open('lift'), { pose } = run.rides.rides[0].cars[0]; expect(deep(run)).toBe(0);
    run.hero.teleport(fromCar(pose, { x: 1, y: -1.6, z: 1 }), 0); expect(deep(run)).toBeGreaterThan(0.5);
    const r = await open('sledge'), [ride] = r.run.rides.rides; for (let i = 0; i < 4 * 60; i++) r.tick(); expect(ride.aboard).toBe(0);
    const a = toCar(ride.cars[0].pose, r.run.hero.pos); r.run.hero.carry = () => {}; for (let i = 0; i < 30; i++) r.tick();
    const l = toCar(ride.cars[0].pose, r.run.hero.pos); expect(Math.hypot(l.x - a.x, l.z - a.z)).toBeGreaterThan(0.3);
  }, 60_000);
});

describe('the lift', () => {
  it('two men on its roof ride up with it, and neither goes through it', async () => {
    const r = await open('lift', false, 'six', true), ride = r.run.rides.rides[0]; r.run.fight.shield = true; let seen = 0, low = 0;
    const { hand, look } = r.bot;
    // (once they are there he only stands: he would cut them down in seconds, and there would be nobody to look at)
    for (let i = 0; i < 30 * 60 && !r.run.there; i++) { if (r.run.fight.foes.length) { hand.now += 1 / 60; hand.move.x = hand.move.y = 0; hand.release('attack'); r.run.tick(hand, look); } else r.tick(); r.run.fight.shield = true; for (const f of r.run.fight.foes) if (f.alive && !f.line?.held) { const l = toCar(ride.cars[0].pose, f.pos); if (Math.abs(l.x) < 3 && Math.abs(l.z) < 4) { seen++; low = Math.min(low, l.y); } } }
    expect(seen).toBeGreaterThan(600); expect(low).toBeGreaterThan(-0.05);
  }, 60_000);
  it('slows for every bridge, and is up in less than four minutes', async () => {
    const r = await open('lift'); let slow = 0; for (let i = 0; i < 240 * 60 && !r.run.there; i++) { r.tick(); const v = r.run.rides.rides[0].v; if (v > 1 && v < 1.2) slow++; }
    expect(r.met.filter((e) => e.type === 'bridge').length).toBe(4); expect(slow / 60).toBeGreaterThan(20); expect(r.run.time).toBeLessThan(240);
  }, 60_000);
});

describe('the sledge', () => {
  it('has a line with roots, two gaps and nineteen bends or so, none of them in a bend', () => {
    const l = sledgeLine(); expect(l.bends.length).toBeGreaterThan(15); expect(l.things.filter((t) => t.what === 'gap').length).toBeGreaterThan(1); expect(l.things.filter((t) => t.what === 'root').length).toBeGreaterThan(5);
    for (const t of l.things) for (const b of l.bends) expect(t.s < b.from || t.s > b.to).toBe(true);
  });
  it('asks for its brake, his knees and a jump; and hurts who does none of it, but takes him down', async () => {
    const good = await open('sledge'), bad = await open('sledge'), least = { good: Infinity, bad: Infinity }; // (he mends by himself before the end: the least he had of it)
    for (let i = 0; i < 60 * 60 && !good.run.there; i++) { good.tick(); least.good = Math.min(least.good, good.run.fight.fighter.hp); }
    for (let i = 0; i < 90 * 60 && !bad.run.there; i++) { if (bad.run.rides.rides[0].at === 0) bad.tick(); else { bad.bot.hand.move.x = bad.bot.hand.move.y = 0; bad.run.tick(bad.bot.hand, bad.bot.look); } least.bad = Math.min(least.bad, bad.run.fight.fighter.hp); }
    const hurt = (x: typeof good): number => x.met.filter((e) => 'clean' in e && !e.clean).length;
    expect(hurt(good)).toBeLessThan(2); expect(hurt(bad)).toBeGreaterThan(10); expect(bad.run.there).toBe(true); expect(least.good).toBeGreaterThan(least.bad + 40);
  }, 60_000);
  it('waits for him when he is off it', async () => {
    const r = await open('sledge'), ride = r.run.rides.rides[0]; for (let i = 0; i < 9 * 60; i++) r.tick(); expect(ride.v).toBeGreaterThan(4);
    r.run.hero.teleport({ ...r.run.hero.pos, y: r.run.hero.pos.y + 0.2 }, 0); const back = ride.track.at(ride.s - 6); r.run.hero.teleport({ x: back.x, y: back.y + 0.1, z: back.z }, 0); r.bot.hand.release('parry');
    for (let i = 0; i < 6 * 60; i++) { r.bot.hand.move.x = r.bot.hand.move.y = 0; r.run.tick(r.bot.hand, r.bot.look); }
    expect(ride.v).toBe(0); expect((r.run.works as Sledge).ride.at).toBeNull(); expect(SLEDGE.bend).toBeGreaterThan(5);
  }, 60_000);
});

describe('the wheel', () => {
  it('keeps its twelve boards evenly round it for five minutes, though they stop for whoever is in their way', async () => {
    const r = await open('wheel', true, 'w'), L = r.run.rides.rides[0].track.length; let most = 0;
    for (let i = 0; i < 300 * 60; i++) { r.tick(); if (i % 60) continue; const s = r.run.rides.rides.map((b) => b.s).sort((a, b) => a - b); s.forEach((v, k) => { const gap = k ? v - s[k - 1] : v + L - s[s.length - 1]; most = Math.max(most, Math.abs(gap - L / 12)); }); }
    expect(most).toBeLessThan(0.6);
  }, 120_000);
});

describe('the cable', () => {
  it('runs 370 m, lets him go at the cliff, and drops who jumps off it on the way', async () => {
    const r = await open('cable'); for (let i = 0; i < 10 * 60; i++) r.tick(); expect(r.run.hero.st).toBe('hang'); expect(r.run.rides.rides[0].v).toBeGreaterThan(9);
    r.bot.hand.tap('jump'); r.run.tick(r.bot.hand, r.bot.look); r.run.tick(r.bot.hand, r.bot.look); expect(r.run.hero.st).not.toBe('hang');
    for (let i = 0; i < 8 * 60 && !r.run.falls; i++) { r.bot.hand.move.x = r.bot.hand.move.y = 0; r.run.tick(r.bot.hand, r.bot.look); } expect(r.run.falls).toBe(1);
  }, 60_000);
});
