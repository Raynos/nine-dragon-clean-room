// P8: ten foes fought on the moving, swaying roof of a cable car, and nobody slides off; twenty guards, ten at once at most, six on a phone.
import { describe, expect, it } from 'vitest';
import { fromCar, toCar } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { Back } from '../../src/move/back';
import { CABLE_CAR, CarHooks } from '../../src/move/cars';
import { N } from '../../src/move/numbers';
import { car } from './deck-rig';
import { box, floor, Hands, yard } from './hands';

describe('a fight on the roof of a cable car', () => {
  it('goes at 7 m/s, sways 2 degrees, and takes him along standing still', async () => {
    const c = await car(); let fast = 0, lean = 0, off = 0; const was = toCar(c.deck.pose, c.hero.pos);
    for (let i = 0; i < 60 * 40; i++) {
      c.ring.tick(); fast = Math.max(fast, c.ride.v);
      const up = toCar({ ...c.deck.pose, x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }); lean = Math.max(lean, (Math.asin(Math.abs(up.x)) * 180) / Math.PI);
      const l = toCar(c.deck.pose, c.hero.pos); off = Math.max(off, Math.hypot(l.x - was.x, l.z - was.z), Math.abs(l.y - was.y)); expect(c.hero.grounded, `tick ${i}`).toBe(true);
    }
    expect(fast).toBeCloseTo(N.cableSpeed, 5); expect(lean).toBeGreaterThan(1.9); expect(lean).toBeLessThan(2.1); expect(off).toBeLessThan(0.12);
  }, 60000);
  it('ten who only stand and walk there stay there', async () => {
    const c = await car({ guards: 10 }); c.fight.shield = true;
    let low = Infinity;
    for (let i = 0; i < 60 * 30; i++) { c.ring.tick(); c.guards.tick(); for (const f of c.guards.here) low = Math.min(low, toCar(c.deck.pose, f.pos).y); }
    expect(c.guards.alive).toBe(10); expect(low).toBeGreaterThan(CABLE_CAR.roof - 0.3); expect(c.ride.v).toBeGreaterThan(6);
  }, 60000);
  for (const phone of [false, true]) it(`twenty guards fought by a bot, ${phone ? 'six at once on a phone' : 'ten at once'}: nobody slides off`, async () => {
    const c = await car({ phone, hero: 8 }), fell: string[] = [], slid: string[] = [];
    // (all who may be there at once come first, and stand; then it begins)
    c.fight.shield = true; expect(c.ring.run(40, () => { c.guards.tick(); return c.guards.alive >= c.guards.cap; })).toBe(true); c.ring.run(5, () => { c.guards.tick(); return false; }); expect(c.guards.came).toBe(phone ? 6 : 10);
    c.fight.shield = false; c.ring.play(undefined, 4, { ranged: false, hook: false, heavy: true });
    const out = new Set<object>(); let t = 0;
    for (; t < 170 / M.tick && !c.guards.done; t++) {
      c.ring.tick(); c.guards.tick();
      c.fight.fighter.hp = c.fight.fighter.maxHp; // (this is about the floor, not about who wins)
      for (const f of c.guards.here) if (f.alive && !out.has(f) && toCar(c.deck.pose, f.pos).y < CABLE_CAR.roof - 0.6) { out.add(f); if (!(c.fight.time - f.hurtAt < 2.5)) slid.push(`${f.kind.id} at ${(t * M.tick).toFixed(1)} s, last hurt ${(c.fight.time - f.hurtAt).toFixed(1)} s before`); }
      const l = toCar(c.deck.pose, c.hero.pos); if (l.y < CABLE_CAR.roof - 0.6) { fell.push(`he, ${(t * M.tick).toFixed(1)} s, ${c.hero.st}`); break; }
    }
    // over the side: by a blow, that is his doing; by himself, that is the floor's
    const over = c.ring.of('kill').filter((e) => e.cause !== 'hero'), kills = c.ring.of('kill').length;
    if (process.env.SAY) console.log(c.guards.here.filter((f) => f.alive).map((f) => { const l = toCar(c.deck.pose, f.pos); return `${f.kind.id} hp ${f.hp.toFixed(0)} ${f.st} ${l.x.toFixed(1)} ${l.z.toFixed(1)}`; }).join('; '), 'he', JSON.stringify(toCar(c.deck.pose, c.hero.pos)), c.hero.st);
    if (process.env.SAY) console.log({ phone, t: (t * M.tick).toFixed(1), came: c.guards.came, most: c.guards.most, alive: c.guards.alive, over: over.length, slid, kills, fell, v: c.ride.v });
    expect(fell).toEqual([]); expect(slid).toEqual([]); expect(c.guards.most).toBe(phone ? 6 : 10); expect(c.guards.came).toBe(20); expect(c.guards.done).toBe(true);
  }, 120000);
});

describe('what else moves', () => {
  it('thrown over the side at full speed, a guard on a line hangs and climbs back on to the car; one without falls', async () => {
    const c = await car({ guards: 2 }); c.fight.shield = true; c.ring.run(20, () => { c.guards.tick(); return false; }); expect(c.ride.v).toBeGreaterThan(6.9);
    const [free, tied] = c.guards.here; expect(free.line).toBe(null); expect(tied.line).not.toBe(null);
    for (const f of [free, tied]) { const l = toCar(c.deck.pose, f.pos), at = c.deck.point(CABLE_CAR.hx - 0.4, l.z); f.carry(() => at, 0); const y = c.deck.pose.yaw; f.hurl(9 * Math.cos(y), -9 * Math.sin(y), 3); }
    let hung = false; c.ring.run(9, () => { hung ||= !!tied.line!.held; return false; });
    expect(free.alive).toBe(false); expect(hung).toBe(true); expect(tied.alive).toBe(true); expect(toCar(c.deck.pose, tied.pos).y).toBeCloseTo(CABLE_CAR.roof, 0); expect(c.deck.on(tied.pos)).toBe(true);
  }, 60000);
  it('a hook point on a car: he throws at it as it goes by and comes down on the roof', async () => {
    const c = await car(), hooks = new CarHooks(); c.ride.aboard = null;
    hooks.add(c.ride, [{ id: 'roof', car: 0, at: { x: 0, y: CABLE_CAR.roof + 1.8, z: 0 }, land: { x: 0, y: CABLE_CAR.roof, z: 0 } }]); hooks.give(c.hero);
    // on a tower beside the line, in the middle of it
    c.place.phys.addStatic([{ x: 10, y: 30, z: -100, hx: 3, hy: 31.5, hz: 3 }]); c.hero.teleport({ x: 10, y: 61.53, z: -100 }, -Math.PI / 2);
    let threw = 0, gap = 0;
    const seen = c.ring.run(60, () => {
      hooks.moved(); const p = c.ride.cars[0].pose;
      c.ring.look.yaw = Math.atan2(-(p.x - c.hero.pos.x), -(p.z - c.hero.pos.z)); c.hero.facing = c.ring.look.yaw + Math.PI;
      if (!threw && c.hero.hook?.id === 'roof' && c.ride.v > 6.9) { threw = c.fight.time; c.ring.hand.tap('grapple'); }
      if (c.hero.zip) gap = Math.max(gap, Math.hypot(c.hero.zip.a.x - fromCar(p, { x: 0, y: CABLE_CAR.roof + 1.8, z: 0 }).x, c.hero.zip.a.z - fromCar(p, { x: 0, y: 0, z: 0 }).z));
      return !!threw && c.deck.on(c.hero.pos) && c.hero.grounded;
    });
    expect(threw).toBeGreaterThan(0); expect(seen).toBe(true); expect(gap).toBeLessThan(0.5);
    c.ring.run(2); expect(toCar(c.deck.pose, c.hero.pos).y).toBeCloseTo(CABLE_CAR.roof, 1);
  }, 60000);
  it('he hangs from the rim of the moving roof, goes with it round the bend, and climbs back up', async () => {
    const c = await car(); c.ring.run(22); expect(c.ride.v).toBeGreaterThan(6.9);
    const rim = fromCar(c.deck.pose, { x: CABLE_CAR.hx + 0.7, y: CABLE_CAR.roof - 1.9, z: 0 }), out = c.deck.pose.yaw - Math.PI / 2;
    c.hero.teleport(rim, out); c.hero.grounded = false; c.ring.look.yaw = out + Math.PI; c.ring.hand.move.y = 0.3; // (a light push: he takes hold and stays)
    expect(c.ring.run(1, () => c.hero.st === 'hang')).toBe(true); c.ring.hand.move.y = 0; c.ring.run(0.3);
    { const was = toCar(c.deck.pose, c.hero.pos); c.ring.run(20); const l = toCar(c.deck.pose, c.hero.pos); expect(c.hero.st).toBe('hang'); expect(Math.hypot(l.x - was.x, l.y - was.y, l.z - was.z)).toBeLessThan(0.35); }
    c.ring.look.yaw = c.hero.facing + Math.PI; c.ring.hand.move.y = 1; c.ring.run(1.2, () => c.hero.grounded); c.ring.hand.move.y = 0; c.ring.run(0.5);
    const l = toCar(c.deck.pose, c.hero.pos); expect(l.y).toBeCloseTo(CABLE_CAR.roof, 1); expect(c.ride.aboard).toBe(0);
  }, 60000);
  it('he falls off it and dies: he is back on it; and where there is no room, at its next stop', async () => {
    const c = await car(); c.ring.run(15); const from = toCar(c.deck.pose, c.hero.pos);
    const way = new Back(c.hero, () => ({ at: { x: 0, y: 0, z: 0 }, facing: 0 })); way.aboard = () => c.back.find();
    c.hero.teleport(fromCar(c.deck.pose, { x: CABLE_CAR.hx + 1.5, y: CABLE_CAR.roof, z: 1 }), 0); c.hero.grounded = false;
    let put = false; way.onBack = () => { put = true; };
    expect(c.ring.run(14, () => { way.tick(M.tick / c.hero.pace); return put; })).toBe(true); expect(way.took).toBeLessThan(3);
    c.ring.run(3); const l = toCar(c.deck.pose, c.hero.pos); expect(c.ride.aboard).toBe(0); expect(l.y).toBeCloseTo(CABLE_CAR.roof, 1); expect(Math.hypot(l.x - from.x, l.z - from.z)).toBeLessThan(N.backWithin);
    // something in the way over the whole roof
    const p = c.deck.pose; c.place.phys.addStatic([{ x: p.x, y: p.y + CABLE_CAR.roof + 1.2, z: p.z, hx: 9, hy: 0.6, hz: 9 }]); c.place.phys.step();
    const to = c.back.find()!, stop = c.ride.spec.stops[c.ride.to!].at; expect(Math.hypot(to.at.x - stop.x, to.at.z - stop.z)).toBeLessThan(0.01);
  }, 60000);
  it('an escalator adds 0.75 m/s to him, up, down and standing', async () => {
    const a = Math.atan2(5, 10), l = Math.hypot(5, 10), rot = { x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) };
    const h = new Hands(await yard([floor(0), { x: 0, y: 2.5 - 0.2 * Math.cos(a), z: -5 - 0.2 * Math.sin(a), hx: 1, hy: 0.2, hz: l / 2, rot }, box(0, 4.75, -14, 3, 0.25, 4)]), { x: 0, y: 0, z: 2 }, { belts: [{ id: 'e', a: { x: 0, y: 0, z: 0 }, b: { x: 0, y: 5, z: -10 }, half: 1 }] });
    h.hero.teleport({ x: 0, y: 1.05, z: -2 }); h.stick(0, 0); h.run(0.5); const z = h.hero.pos.z, y = h.hero.pos.y; h.run(4);
    expect(Math.hypot(h.hero.pos.z - z, h.hero.pos.y - y) / 4).toBeCloseTo(N.beltSpeed, 1); expect(h.hero.pos.y).toBeGreaterThan(y + 1); expect(h.hero.speed).toBeLessThan(2.1);
    const walk = (on: boolean, way: number) => { const at = { x: 0, y: on ? 2.55 : 0.03, z: on ? -5 : 20 }; h.hero.teleport(at); h.stick(0, way * 0.4); h.run(0.6); const p = { ...h.hero.pos }; h.run(0.6); return Math.hypot(h.hero.pos.x - p.x, h.hero.pos.y - p.y, h.hero.pos.z - p.z) / 0.6; };
    const flat = walk(false, -1); expect(walk(true, -1) - walk(true, 1)).toBeGreaterThan(1.1); expect(flat).toBeGreaterThan(1);
    // and off the top he keeps nothing of it
    h.hero.teleport({ x: 0, y: 4.6, z: -9 }); h.stick(0, 0); h.run(6); expect(h.hero.pos.y).toBeCloseTo(5, 1); expect(h.hero.pos.z).toBeGreaterThan(-11.5);
  });
});
