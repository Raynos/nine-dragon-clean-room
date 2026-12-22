// K28: on the roof at full speed. He stands where he stands, goes under a beam or is hit by it, hangs from the side, is thrown
// off and gets back on, and nobody slips through it. Beside each, the broken one that the check must see.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { fromCar } from '../../src/core/rides';
import { about } from '../../src/rides/line';
import type { PassEvent } from '../../src/rides/passing';
import { Rider, Run, type RunOptions } from '../../src/rides/run';
import { alongAt, CAR, carAt, CARS, NINE } from '../../src/rides/train';

const THREE = { crossings: 3, power: true } as const, DOWN = { crossings: 1, power: false } as const;
async function ride(o: RunOptions = {}) {
  const run = await Run.open({ line: THREE, against: null, ...o }), hand = new Hand(), look = { yaw: run.ride.cars[NINE].pose.yaw + Math.PI, pitch: -0.2 }, met: PassEvent[] = [];
  run.onTurn = (by) => { look.yaw += by; }; run.passing.on((e) => { met.push(e); });
  const go = (s: number, until: () => boolean = () => false, each?: () => void): boolean => { for (let i = 0; i < s * 60; i++) { hand.now += 1 / 60; run.tick(hand, look); each?.(); if (until()) return true; } return false; };
  const at = (): Vec => carAt(run.ride, run.hero.pos).l, of = (type: PassEvent['type']) => met.filter((e) => e.type === type);
  /** the stick, in the train's own directions: x its left, z ahead */
  const stick = (x: number, z: number): void => { const yaw = run.ride.cars[NINE].pose.yaw, wx = x * Math.cos(yaw) + z * Math.sin(yaw), wz = -x * Math.sin(yaw) + z * Math.cos(yaw), s = Math.sin(look.yaw), c = Math.cos(look.yaw); hand.move.x = c * wx - s * wz; hand.move.y = -s * wx - c * wz; };
  const put = (x: number, y: number, z: number, faces = 0): void => { const { pose } = run.ride.cars[NINE]; run.hero.teleport(fromCar(pose, { x, y, z }), pose.yaw + faces); };
  return { run, hand, look, met, go, at, of, stick, put };
}
/** how deep he is inside a coach, on foot or on the hook (m); 0 when he is outside, as he always must be */
const inside = ({ run }: { run: Run }): number => { const { l } = carAt(run.ride, run.hero.pos); return Math.abs(l.x) < CAR.hx && Math.abs(l.z) < CAR.hz && l.y > -1 ? Math.max(0, Math.min(CAR.roof - l.y, CAR.hx - Math.abs(l.x))) : 0; };
/** how far he strays from his place on the roof in so many seconds, the hands off it (m) */
async function strays(from: number, seconds: number, spoil?: (r: Awaited<ReturnType<typeof ride>>) => void): Promise<number> {
  const r = await ride({ from }); r.run.fight.shield = true; r.go(0.5);
  const a = r.at(); let most = 0;
  r.go(seconds, undefined, () => { spoil?.(r); const l = r.at(); most = Math.max(most, Math.hypot(l.x - a.x, l.y - a.y, l.z - a.z)); });
  expect(r.run.ride.v).toBeGreaterThan(11);
  return most;
}

describe('standing on it', () => {
  it('stays within three centimetres of where he stands: over the valley at 21 m/s, and in both bends', async () => {
    const { course } = (await ride()).run, of = (id: string) => course.stretches.find((x) => x.id === id)!.from;
    for (const from of [of('over the valley, 1') - 40, of('the west bend') + 60, of('the east bend') + 60]) expect(await strays(from, 14), `from ${from}`).toBeLessThan(0.03);
  });
  it('the broken one: a train that leaves him behind is seen at once', async () => { expect(await strays(420, 0.4, (r) => { r.run.hero.carry = () => {}; })).toBeGreaterThan(0.5); });
  it('cannot be walked off, sprinted off or dodged off, on either side or at its end', async () => {
    for (const [x, z] of [[1, 0], [-1, 0], [0, -1], [1, -1]]) {
      const r = await ride({ from: 860 }); r.go(0.3);
      for (let i = 0; i < 8; i++) { r.stick(x, z); if (i % 3 === 1) r.hand.tap('dodge'); r.go(0.5, undefined, () => { r.stick(x, z); }); }
      expect(r.run.hero.dead).toBe(false); expect(r.at().y).toBeGreaterThan(CAR.roof - 0.1);
    }
  });
});

describe('a beam at head height', () => {
  const before = async () => { const r = await ride({ from: 420 }), b = r.run.passing.due(r.run.hero.pos)!; r.go(9, () => (r.run.passing.due(r.run.hero.pos)?.t ?? 9) < 0.5); return { ...r, b }; };
  it('takes a third of him when he stands, and when he jumps', async () => {
    for (const jumps of [false, true]) {
      const r = await before(), hp = r.run.fight.fighter.hp; r.go(0.2); if (jumps) r.hand.tap('jump'); r.go(0.7);
      expect(r.of('struck').length, jumps ? 'jumping' : 'standing').toBe(1); expect(r.run.fight.fighter.hp).toBeLessThan(hp * 0.75);
      expect(r.run.hero.dead).toBe(false);
    }
  });
  it('goes over him when he goes down in time, and he stays where he is on the roof', async () => {
    const r = await before(), hp = r.run.fight.fighter.hp, a = r.at(); r.hand.tap('dodge'); r.go(1.2);
    expect(r.of('ducked').length).toBe(1); expect(r.of('struck').length).toBe(0); expect(r.run.fight.fighter.hp).toBe(hp);
    expect(Math.hypot(r.at().x - a.x, r.at().z - a.z)).toBeLessThan(0.1);
  });
});

describe('over the side', () => {
  const thrown = async (from = 440) => {
    const r = await ride({ from }); r.go(0.3); r.put(CAR.hx - 0.5, CAR.roof + 0.03, -2); r.go(0.2);
    const c = r.run.ride.cars[NINE].pose, left = { x: Math.cos(c.yaw), z: -Math.sin(c.yaw) };
    const foe = r.run.fight.spawn('cleaver_boy', 1, r.run.roofs.point(NINE, -1, -2), { nav: r.run.roofs });
    // (a blow that puts him down, towards the side he is near)
    r.run.fight.emit({ type: 'hurt', how: 'down', dx: left.x, dz: left.z, tell: { foe, attack: { heavy: true } } } as never); foe.hit({ amount: 1e6, poise: 0, knock: 0, heavy: false, dx: 0, dz: 0 });
    return r;
  };
  it('a heavy blow near the edge puts him over it, and for a second and a half he is still beside the train', async () => {
    const r = await thrown(); expect(r.of('thrown').length).toBe(1);
    r.go(0.4); expect(r.run.ride.aboard).toBeNull();
    r.go(1.1); expect(Math.abs(carAt(r.run.ride, r.run.hero.pos).l.z)).toBeLessThan(CAR.hz + 8); expect(carAt(r.run.ride, r.run.hero.pos).i).toBeGreaterThan(CARS - 3);
  });
  it('the broken one: with the air taking his speed at once, the train is gone', async () => {
    const r = await thrown(); r.go(1.5, undefined, () => { r.run.passing.slip = null; });
    expect(alongAt(r.run.ride, NINE, 0) - r.run.passing.along(r.run.hero.pos)).toBeGreaterThan(12);
  });
  it('the hook takes him back up on to the roof', async () => {
    const r = await thrown(), rider = new Rider(r.run); rider.look.yaw = r.look.yaw; r.run.onTurn = (by) => { rider.look.yaw += by; };
    let back = false; for (let i = 0; i < 60 * 6 && !back; i++) { rider.think(); r.run.tick(rider.hand, rider.look); back = r.run.ride.aboard !== null && r.run.hero.grounded; }
    expect(back).toBe(true); expect(r.of('back').map((e) => (e as { how: string }).how)).toContain('hook'); expect(r.at().y).toBeCloseTo(CAR.roof, 0);
  });
  it('hangs from the edge of the roof at full speed for five seconds, and pulls himself up', async () => {
    const r = await ride({ from: 440 }); r.go(0.3);
    r.put(CAR.hx + 0.55, CAR.roof - 1.95, -2, -Math.PI / 2);
    expect(r.go(1.2, () => r.run.hero.st === 'hang', () => { r.stick(-1, 0); })).toBe(true);
    r.stick(0, 0); r.go(0.3); const a = r.at(); r.go(5);
    expect(r.run.hero.st).toBe('hang'); expect(Math.hypot(r.at().x - a.x, r.at().y - a.y, r.at().z - a.z)).toBeLessThan(0.05);
    expect(r.go(3, () => r.run.hero.st === 'move' && r.run.hero.grounded, () => { r.stick(-1, 0); })).toBe(true);
    expect(r.at().y).toBeCloseTo(CAR.roof, 0);
  });
  it('is not left hanging when the rock closes in: he is up before it, and unhurt', async () => {
    const r = await ride({ from: 640 }); r.go(0.3); r.put(-(CAR.hx + 0.55), CAR.roof - 1.95, -2, Math.PI / 2);
    expect(r.go(1.2, () => r.run.hero.st === 'hang', () => { r.stick(1, 0); })).toBe(true); r.stick(0, 0);
    r.run.fight.shield = true; const near = (): number => about(r.run.course, r.run.at).right;
    let hung = 0, closest = Infinity;
    expect(r.go(30, () => r.run.stretch.id === 'the west bend' && near() < 0.3, () => { if (r.run.hero.st === 'hang') { hung++; closest = Math.min(closest, near()); } })).toBe(true);
    expect(hung).toBeGreaterThan(120); expect(closest).toBeGreaterThan(0.6); expect(r.of('struck').length).toBe(0); expect(r.run.hero.dead).toBe(false); expect(r.run.hero.st).toBe('move'); expect(r.at().y).toBeGreaterThan(CAR.roof - 0.2);
  });
});

describe('the others on it', () => {
  /** the farthest any of them is from a roof he should be standing on, all the way (m) */
  const furthest = (r: Awaited<ReturnType<typeof ride>>, seconds: number): number => {
    let most = 0;
    r.go(seconds, () => r.run.arrived, () => { for (const f of r.run.fight.foes) { if (f.gone || !f.alive || !f.grounded) continue; const { l } = carAt(r.run.ride, f.pos); most = Math.max(most, Math.abs(l.x) - CAR.hx, Math.abs(l.y - CAR.roof) - 0.05); } });
    return most;
  };
  it('the man with the blade is on it from the rock to the second bend, without a foot through it or past it', async () => {
    const r = await ride({ against: 'blade' }); r.run.fight.shield = true;
    expect(furthest(r, 70)).toBeLessThan(0.25); expect(r.run.king!.alive).toBe(true);
    expect(carAt(r.run.ride, r.run.king!.pos).i).toBeGreaterThan(CARS - 3);
  });
  it('so are the men who drop on to it in the dark, in the tilted bend', async () => {
    const r = await ride({ line: DOWN, against: 'gang' }); r.run.fight.shield = true;
    expect(r.go(80, () => r.run.fight.foes.length >= 2)).toBe(true); expect(r.run.dark).toBe(1);
    expect(furthest(r, 25)).toBeLessThan(0.25); expect(r.run.fight.foes.filter((f) => f.alive && f.grounded).length).toBe(2);
  });
});

describe('from end to end', () => {
  it('the broken one: a man inside a coach is seen', async () => { const r = await ride(); expect(inside(r)).toBe(0); r.put(0.3, 1.2, 1); expect(inside(r)).toBeGreaterThan(1); });
  it('somebody who has done it before rides all three crossings in three to four minutes, and beats him', async () => {
    const r = await ride({ against: 'blade' }), rider = new Rider(r.run, undefined, 'c'); r.run.onTurn = (by) => { rider.look.yaw += by; };
    let through = 0, ahead = 0, all = 0, last: unknown = null;
    while (!r.run.arrived && r.run.time < 260) { rider.think(); r.run.tick(rider.hand, rider.look); if (inside(r) > 0.02) through++; const act = r.run.king!.act; if (act && act !== last && act.a.id === 'slash') { all++; if (r.run.passing.along(r.run.king!.pos) > r.run.passing.along(r.run.hero.pos)) ahead++; } last = act; }
    // (passed under, he works his way round to the front before he swings again: what is coming comes from behind him, where it can be seen)
    expect(ahead / all).toBeGreaterThan(0.65);
    expect(r.run.arrived).toBe(true); expect(r.run.time).toBeGreaterThan(180); expect(r.run.time).toBeLessThan(240);
    expect(r.run.king!.yielded).toBe(true); expect(r.run.falls).toBeLessThan(6); expect(through).toBe(0); expect(r.of('ducked').length).toBeGreaterThan(9);
  }, 120_000);
  it('and downhill with no power, against ten in the dark', async () => {
    const r = await ride({ line: DOWN, against: 'gang' }), rider = new Rider(r.run, undefined, 'b'); let downed = 0;
    r.run.onTurn = (by) => { rider.look.yaw += by; }; r.run.fight.on((e) => { if (e.type === 'kill') downed++; });
    let through = 0;
    while (!r.run.arrived && r.run.time < 260) { rider.think(); r.run.tick(rider.hand, rider.look); if (inside(r) > 0.02) through++; }
    expect(through).toBe(0); expect(r.run.arrived).toBe(true); expect(r.run.time).toBeGreaterThan(110); expect(downed).toBeGreaterThan(5);
  }, 120_000);
});
