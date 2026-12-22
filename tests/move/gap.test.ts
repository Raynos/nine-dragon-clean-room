// Mission 1, steps 1 and 4: out of the hatch by his own hands; and over to the other car, the handle, and back.
import { describe, expect, it } from 'vitest';
import { Fight } from '../../src/combat/fight';
import { Rides, toCar } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { Back } from '../../src/move/back';
import { cableLine, CABLE_CAR, HATCH, openingCar, WayBack } from '../../src/move/cars';
import { Climber } from '../../src/move/climber';
import { farCar, HANDLE, twoCars, type GapEvent } from '../../src/move/gap';
import { Ring } from '../combat/ring';
import { floor, yard } from './hands';

const { roof } = CABLE_CAR;
/** as on the mission's page: his car stands still, 250 m over the ground, and the other one comes; he is in it, or on its roof */
async function cars(inside = false) {
  const place = await yard([floor(-250, 900)]), here = { ...cableLine('roof', [{ x: 0, y: 0, z: -20 }, { x: 0, y: 0, z: 20 }], [{ id: 'here', at: { x: 0, y: 0, z: 0 } }]), car: openingCar() }, rides = new Rides(place.phys, [here, farCar()]), own = rides.get('roof'), far = rides.get('far');
  const hero = new Climber(place, { x: 0, y: inside ? 0.05 : roof + 0.05, z: inside ? -1 : 1 }, 0), drift = { speed: 4, to: 4 }; hero.umbrella = false;
  const fight: Fight = new Fight({ level: 4, seed: 3, hero, place, nav: { nearest: (p) => p, path: (_, to) => [to], lineClear: () => true }, aboard: () => own.aboard !== null, moved: () => { ring.look.yaw += rides.tick(hero); way.tick(); } });
  hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Climber['vital'];
  const gap = twoCars({ fight, hero, rides, drift }), way = new WayBack(hero, rides.rides), back = new Back(hero, () => ({ at: gap.own.point(0, 0), facing: 0 })), ring: Ring = new Ring(fight), said: GapEvent[] = [];
  back.aboard = () => way.find(); gap.on = (e) => said.push(e);
  /** steps on, with the stick in the frame of his own car (x to the other one) */
  const go = (secs: number, x = 0, z = 0, until?: () => boolean) => { for (let i = Math.round(secs * 60); i > 0; i--) { ring.look.yaw = Math.PI; Object.assign(ring.hand.move, { x: -x, y: z }); ring.tick(); gap.tick(); drift.speed += Math.max(-1.5 / 60, Math.min(1.5 / 60, drift.to - drift.speed)); back.tick(M.tick / hero.pace); if (until?.()) return true; } return !until; };
  const on = () => toCar(gap.own.pose, hero.pos), there = () => toCar(gap.far.pose, hero.pos);
  return { place, own, far, drift, hero, fight, gap, ring, back, said, go, on, there, tap: (a: 'jump' | 'grapple') => ring.hand.tap(a) };
}
/** up to the handle: over, the man there beaten */
async function atHandle() {
  const c = await cars(); c.go(1); c.gap.brake(); expect(c.go(20, 0, 0, () => c.gap.state === 'stands')).toBe(true);
  c.fight.shield = true; c.go(1.2, 1, 0, () => c.on().x > 1.6); c.go(0.3); expect(c.hero.hook?.id).toBe('far-lamp-0'); c.tap('grapple'); expect(c.go(3, 0, 0, () => c.gap.over && c.hero.grounded)).toBe(true);
  return c;
}
async function apart() {
  const c = await atHandle(); c.go(1); c.gap.guard!.hurl(22, 0, 4); expect(c.go(4, 0, 0, () => c.gap.guardDown)).toBe(true); c.go(0.5); expect(c.fight.fighting).toBe(false); expect(c.gap.guard!.line!.held).toBe(true);
  expect(c.go(4, 0, -1, () => c.there().z > HANDLE.z - 0.8)).toBe(true); const at = c.go(3, 0.8, 0, () => c.gap.prompt !== null || c.there().x < -1); if (process.env.SAY && !at) console.log('no handle', c.hero.st, c.there(), c.gap.state, c.gap.over, c.gap.guardDown, c.gap.guard?.st, c.gap.guard?.line?.held, c.back.deaths, c.said.join(' ')); expect(at).toBe(true); expect(c.gap.use()).toBe(true); expect(c.go(2, 0, 0, () => c.gap.state === 'apart')).toBe(true);
  return c;
}

describe('out of the hatch', () => {
  it.each(['one jump', 'two jumps'])('from the floor of the car on to its roof, by %s and the edge; and the hatch holds him', async (how) => {
    const c = await cars(true); c.go(1); expect(c.hero.grounded).toBe(true); expect(c.on().y).toBeLessThan(0.1);
    expect(c.go(4, 0, -1, () => c.on().z < HATCH.z + 0.25)).toBe(true); c.go(0.4);
    c.tap('jump'); c.go(0.22, 0, 0.3); if (how === 'two jumps') c.tap('jump');
    const up = c.go(3, 0, 1, () => c.hero.grounded && c.on().y > roof - 0.1); if (process.env.SAY) console.log(how, up, c.hero.st, c.on()); expect(up).toBe(true); c.go(0.3);
    expect(c.go(4, 0, -1, () => c.on().z < HATCH.z)).toBe(true); c.go(0.6); expect(c.on().y).toBeGreaterThan(roof - 0.1);
  }, 60000);
});

describe('he runs off the roof of a car that stands', () => {
  it.each([['to the far car', 1, 0], ['the other side', -1, 0], ['the front', 0, 1]])('%s: he is on the roof again, never in the cabin, after two seconds or after the whole fall', async (_, x, z) => {
    for (const whole of [false, true]) {
      const c = await cars(); c.go(0.5); c.go(3, -x, -z, () => Math.max(-c.on().x * x, (-c.on().z * z) / 3) > 1.2); c.go(0.2);
      expect(c.go(5, x, z, () => c.on().y < roof - 1.5)).toBe(true);
      if (whole) expect(c.go(20, 0, 0, () => c.back.deaths > 0 && !c.hero.dead)).toBe(true); else {
        // (and now something stands where he would come back)
        c.go(1); const o = { x: x * 1.3, z: z * 6.2 + (x ? 1 : 0) }; c.place.phys.addStatic([{ x: o.x, y: roof + 1, z: o.z, hx: 0.5, hy: 1, hz: 0.8 }]); expect(c.hero.dead).toBe(false); c.hero.die(c.hero.drop); expect(c.go(3, 0, 0, () => c.back.deaths > 0 && !c.hero.dead)).toBe(true); }
      const at = { ...c.on() }; c.go(1); const l = c.on(); if (process.env.SAY) console.log('off the roof', _, whole, at, l, c.hero.st);
      expect(at.y).toBeGreaterThan(roof - 0.05); expect(l.y).toBeCloseTo(roof, 1); expect(c.hero.grounded).toBe(true); expect(c.hero.dead).toBe(false); expect(Math.abs(l.x)).toBeLessThan(CABLE_CAR.hx - 0.8);
    }
  }, 60000);
});

describe('the gap', () => {
  it('the cars stop side by side, twelve metres apart, and he lands hard on the other one', async () => {
    const c = await atHandle(), l = toCar(c.gap.own.pose, c.gap.far.pose);
    expect(Math.abs(l.z)).toBeLessThan(0.3); expect(Math.abs(l.x) - 2 * CABLE_CAR.hx).toBeCloseTo(12, 0); expect(c.said).toEqual(['stopped', 'plank', 'pulled', 'over']); expect(c.hero.st).toBe('stun');
  }, 60000);
  it('the five: the plank lies until they are down, and again after a retry; and a way leads over it', async () => {
    const c = await cars(); let down = false; c.gap.five(false, () => down); expect(c.go(12, 0, 0, () => c.gap.plank !== null)).toBe(true); c.go(1); expect(c.gap.plank).not.toBe(null);
    const way = c.gap.bridge.path(c.gap.far.point(0, -3), c.gap.own.point(0, 0)); expect(way?.length).toBe(3);
    down = true; c.go(0.1); expect(c.gap.plank).toBe(null); expect(c.gap.guardDown).toBe(false);
    down = false; c.gap.five(true, () => down); c.go(0.5); expect(c.gap.plank).not.toBe(null); expect(c.fight.foes.length).toBe(1);
  }, 60000);
  it('the handle works only when the man at it is beaten; then he has about six seconds, and the hook brings him home', async () => {
    const c = await apart(); let t = 0; c.go(12, 0, 0, () => { t = c.gap.since; return c.gap.late; });
    if (process.env.SAY) console.log('seconds to hook back, standing still at the handle', t.toFixed(1)); expect(t).toBeGreaterThan(5); expect(t).toBeLessThan(7.5);
    const d = await apart(); d.go(3); expect(d.hero.hook?.id).toMatch(/^own-lamp/); d.tap('grapple'); expect(d.go(4, 0, 0, () => d.gap.state === 'home')).toBe(true); expect(d.hero.vital.hp).toBe(d.hero.vital.max);
  }, 60000);
  for (const how of ['falls', 'waits, then hooks', 'waits half a minute, then hooks', 'hooks, but lets go']) it(`he misses (${how}): the end platform has him, he is hurt, and climbs up on to his own roof`, async () => {
    const c = await apart(), hp = c.hero.vital.hp; c.fight.shield = false;
    if (how === 'falls') { c.go(1); c.go(0.5, -1, 0); c.tap('jump'); c.go(0.3, -1, 0); } else c.go(how.includes('half') ? 30 : 9);
    if (how.includes('then hooks')) { expect(c.hero.hook?.id).toBe('own-end'); c.tap('grapple'); }
    if (how === 'hooks, but lets go') { c.tap('grapple'); c.go(0.35); c.tap('jump'); }
    const has = c.go(8, 0, 0, () => c.said.includes('slammed')); if (process.env.SAY) console.log(how, has, c.hero.st, c.said.join(' '), c.on(), 'hp', c.hero.vital.hp, 'of', hp); expect(has).toBe(true); expect(c.back.deaths).toBe(0);
    expect(c.hero.vital.hp).toBeLessThan(hp * 0.8); expect(c.hero.vital.hp).toBeGreaterThan(hp * 0.6);
    c.go(1); let n = 0; const up = c.go(12, 0, 1, () => { if (n++ % 40 === 39) c.tap('jump'); if (process.env.SAY === '2' && n % 8 === 0) console.log('step', c.hero.st, c.hero.grounded, c.on().y.toFixed(2), c.on().z.toFixed(2), c.hero.vel.y.toFixed(1)); return c.gap.state === 'home'; }); if (process.env.SAY) console.log('up', up, c.hero.st, c.on()); expect(up).toBe(true);
    c.go(6); expect(c.drift.speed).toBeCloseTo(4, 1); expect(c.far.cars[0].pose.z).toBeLessThan(-40); expect(c.on().y).toBeGreaterThan(roof - 0.1);
  }, 60000);
});
