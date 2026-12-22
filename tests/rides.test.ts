// Rides with the real hero: a lift and a monorail on a bare floor, then the pair on the test course.
import RAPIER from '@dimforge/rapier3d-compat';
import { describe, expect, it } from 'vitest';
import type { Vec } from '../src/core/hook';
import { G_WORLD, groups, Physics, type BoxCol } from '../src/core/physics';
import { Place } from '../src/core/place';
import { Rescue } from '../src/core/rescue';
import { fromCar, Rides, toCar, type Ride, type RideSpec } from '../src/core/rides';
import { along, Track } from '../src/core/track';
import { buildCourse } from '../src/course/course';
import { CAGE, TRAM } from '../src/course/cars';
import { BODY_C, M } from '../src/metrics';
import { Bot, box, rig } from './bot';

const G = 50; // the rig's floor
/** a bot in the game's own tick order: hero, rides, rescue, world */
class Rider extends Bot {
  readonly rides: Rides;
  readonly rescue = new Rescue(this.hero, () => ({ x: 0, y: G, z: 0 }));
  cures: string[] = [];
  constructor(place: Bot['place'], at: Vec, specs: RideSpec[]) { super(place, at); this.rides = new Rides(place.phys, specs); }
  override tick() {
    this.hero.tick(this.pad, this.look);
    this.look.yaw += this.rides?.tick(this.hero) ?? 0;
    const k = this.rescue?.tick();
    if (k) this.cures.push(k);
    this.place.phys.step();
    this.pad.now += M.tick;
    this.n++;
  }
  get ride(): Ride { return this.rides.rides[0]; }
  local(car = 0): Vec { return toCar(this.ride.cars[car].pose, this.hero.pos); }
  /** deepest the body is in any car box that is solid now (0: clear) */
  inCar(): number {
    let deep = 0;
    this.ride.cars.forEach((c, i) => {
      const l = toCar(c.pose, this.hero.pos);
      [...this.ride.spec.car.boxes, ...this.ride.spec.car.doors.filter((_, d) => !this.ride.doorOpen[i][d])].forEach((b) => {
        // the capsule's axis against the box (cars here stay upright)
        const y0 = l.y + M.bodyRadius, y1 = y0 + 2 * M.bodyHalfHeight;
        const dx = Math.max(0, Math.abs(l.x - b.x) - b.hx), dz = Math.max(0, Math.abs(l.z - b.z) - b.hz), dy = Math.max(0, b.y - b.hy - y1, y0 - (b.y + b.hy));
        deep = Math.max(deep, M.bodyRadius - Math.hypot(dx, dy, dz));
      });
    });
    return deep;
  }
  /** the body is more than a centimetre into something that never moves */
  get inWall(): boolean {
    const p = this.hero.pos;
    return !!this.place.phys.world.intersectionWithShape({ x: p.x, y: p.y + BODY_C, z: p.z }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Capsule(M.bodyHalfHeight, M.bodyRadius - 0.01), undefined, groups(0xffff, G_WORLD));
  }
}

// ---- a cage turned half round: its door to the south (+z) at the foot, to the west (-x) at the top
const HI = G + 20, FOOT = G + 0.14;
const liftSpec = (street = false): RideSpec => ({
  id: 'lift', kind: 'lift', car: CAGE, yaw: Math.PI, corners: [{ x: 0, y: FOOT, z: 0 }, { x: 0, y: HI, z: 0 }],
  stops: [
    { id: 'foot', at: { x: 0, y: FOOT, z: 0 }, doors: [0], gates: [box(0, G + 1.4, 1.7, 1.5, 1.4, 0.1)], ...(street ? { street: { x: 0, y: G, z: 12, r: 1.2 } } : {}) },
    { id: 'top', at: { x: 0, y: HI, z: 0 }, doors: [2], gates: [box(-1.7, HI + 1.4, 0, 0.1, 1.4, 1.5)], ...(street ? { street: { x: -12, y: HI, z: 0, r: 1.2 } } : {}) },
  ],
});
/** the deck at the top, west of the shaft */
const TOPDECK = box(-11.6, HI - 10, 0, 10, 10, 6);
const lift = async (at: Vec, street = false, more: BoxCol[] = []) => new Rider(await rig([TOPDECK, ...more]), at, [liftSpec(street)]);

// ---- a train of two open cars on a loop that climbs 4 m
const Y = G + 6;
const railSpec = (shape = TRAM): RideSpec => ({
  id: 'rail', kind: 'rail', car: shape, cars: 2, pitch: 9.6, radius: 20,
  corners: [{ x: -60, y: Y, z: 20 }, { x: 60, y: Y, z: 20 }, { x: 60, y: Y + 4, z: -60 }, { x: -60, y: Y + 4, z: -60 }],
  stops: [{ id: 'near', at: { x: 0, y: Y, z: 20 } }, { id: 'far', at: { x: 0, y: Y + 4, z: -60 } }],
});
/** the near platform: its edge 10 cm from the cars, top level with their floor */
const PLATFORM = box(0, Y - 1, 15.4, 12, 1, 3);
const rail = async (at: Vec, more: BoxCol[] = [], shape = TRAM) => new Rider(await rig([PLATFORM, ...more]), at, [railSpec(shape)]);
const ON_PLATFORM = { x: -4.8, y: Y, z: 16 }; // in front of car 0's or 1's door

describe('a track', () => {
  it('walks at an even pace, with no kink, through bends that climb', () => {
    const r = railSpec(), t = new Track(r.corners, true, r.radius);
    let p = t.at(0);
    for (let s = 0.25; s <= t.length + 1; s += 0.25) {
      const q = t.at(s);
      expect(Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)).toBeCloseTo(0.25, 2);
      expect(q.dx * p.dx + q.dy * p.dy + q.dz * p.dz).toBeGreaterThan(0.9998); // under 1.2 degrees in 25 cm
      p = q;
    }
    expect(t.nearest({ x: 0, y: Y, z: 20 }).off).toBeLessThan(1e-6);
  });
  it('a stop off its track is refused at once', async () => {
    const bad = liftSpec(); bad.stops[1].at = { x: 1, y: HI, z: 0 };
    const p = await rig();
    expect(() => new Rides(p.phys, [bad])).toThrow(/off its track/);
  });
});

describe('the lift', () => {
  it('step in, ride up in real time, step off; no tick through the floor, none off it', async () => {
    const b = await lift({ x: 0, y: G, z: 5 });
    b.stick(0, -1);
    expect(b.run(3, () => b.hero.pos.z < 0.2)).toBe(true);
    b.stick(0, 0);
    expect(b.run(3, () => b.ride.at === null)).toBe(true);
    const t0 = b.n;
    let least = Infinity, most = -Infinity, air = 0, vtop = 0;
    expect(b.run(20, () => {
      const y = b.local().y; least = Math.min(least, y); most = Math.max(most, y); vtop = Math.max(vtop, b.ride.v);
      if (!b.hero.grounded) air++;
      return b.ride.at === 1;
    })).toBe(true);
    const secs = (b.n - t0) * M.tick, rise = HI - FOOT;
    expect(secs).toBeCloseTo(rise / M.liftSpeed + M.liftSpeed / M.liftAccel, 0); // speed up, run, slow down
    expect(vtop).toBeLessThanOrEqual(M.liftSpeed);
    expect(least).toBeGreaterThan(-0.01); expect(most).toBeLessThan(0.06);
    expect(air).toBe(0);
    b.stick(-1, 0); b.run(1.5);
    expect(b.hero.pos.x).toBeLessThan(-3); expect(b.hero.pos.y).toBeCloseTo(HI, 1);
    expect(b.cures).toEqual([]);
  });
  it('a shaft that leans, as the Throat Lift does, carries them just as still', async () => {
    const lean = liftSpec(), mid = { x: 1, y: G + 10, z: -3 }, high = { x: 5, y: HI, z: -7 };
    lean.corners = [{ x: 0, y: FOOT, z: 0 }, mid, high]; lean.stops = [lean.stops[0], { id: 'top', at: high }];
    const b = new Rider(await rig(), { x: 0, y: FOOT, z: 0 }, [lean]);
    b.run(0.5); const at = b.local();
    expect(b.run(12, () => b.ride.at === 1)).toBe(true);
    expect(Math.hypot(b.local().x - at.x, b.local().y - at.y, b.local().z - at.z)).toBeLessThan(0.02);
  });
  it('lying low, as in a slide, he stays on the floor that takes him up, and wherever he is put', async () => {
    const b = await lift({ x: 0, y: FOOT, z: 0 }), { hero } = b, { cap } = hero, { phys } = hero.place;
    b.run(0.5);
    // (what src/moves/arts/slide.ts does)
    cap.halfH = 0.1; cap.collider.setHalfHeight(0.1); phys.teleport(cap, hero.pos.x, hero.pos.y + cap.halfH + cap.radius, hero.pos.z);
    let least = Infinity, most = -Infinity, air = 0, rode = 0;
    b.run(9, () => {
      const a = b.n * 0.05; hero.drive(Math.sin(a) * 1.5, Math.cos(a) * 1.5);
      const y = b.local().y; least = Math.min(least, y); most = Math.max(most, y); if (!hero.grounded) air++; if (b.ride.v > 0.5) rode++; return false;
    });
    expect(rode).toBeGreaterThan(60); expect(least).toBeGreaterThan(-0.01); expect(most).toBeLessThan(0.06); expect(air).toBe(0);
    hero.teleport({ x: -6, y: HI + M.bodySkin, z: 0 }); let deep = Infinity; b.run(0.5, () => { deep = Math.min(deep, hero.pos.y); return false; });
    expect(deep).toBeGreaterThan(HI - 0.01); expect(hero.grounded).toBe(true);
  });
  it('walk, sprint, jump and dodge about on the way: the rails hold, the floor holds', async () => {
    const b = await lift({ x: 0, y: FOOT, z: 0 });
    b.run(2);
    let a = 0;
    b.run(12, () => {
      if (b.n % 25 === 0) { a += 2.1; b.stick(Math.sin(a), Math.cos(a)); }
      if (b.n % 90 === 30) b.pad.tap('dodge');
      const l = b.local();
      if (b.ride.at === null) { expect(l.y).toBeGreaterThan(-0.02); expect(Math.max(Math.abs(l.x), Math.abs(l.z))).toBeLessThan(1.5); }
      expect(b.inCar()).toBeLessThan(0.01);
      return b.ride.at === 1;
    });
    expect(b.ride.at).toBe(1);
  });
  it('a jump in a moving cage comes down on the same spot', async () => {
    const b = await lift({ x: 0, y: FOOT, z: 0 });
    b.run(3);
    expect(b.ride.at).toBeNull();
    const at = b.local();
    b.pad.tap('jump'); b.tick(); b.run(1, () => b.hero.grounded);
    expect(b.ride.aboard).toBe(0);
    expect(Math.hypot(b.local().x - at.x, b.local().z - at.z)).toBeLessThan(0.02);
  });
  it('under the cage as it comes down: it waits over their head, and comes on once they have left', async () => {
    const b = await lift({ x: 0, y: G, z: 5 });
    b.ride.send('top'); b.run(8, () => b.ride.at === 1);
    b.hero.teleport({ x: 0.2, y: G, z: 0 }); // (no way in with the gate shut: put there)
    b.ride.send('foot');
    b.run(8);
    const under = b.ride.cars[0].pose.y - 0.12 - G;
    expect(b.ride.at).toBeNull();
    expect(under).toBeGreaterThan(2 * BODY_C - 0.01); expect(under).toBeLessThan(2 * BODY_C + 0.6);
    expect(b.inCar()).toBeLessThan(0.01); expect(b.hero.pos.y).toBeGreaterThan(G - 0.01);
    expect(b.cures).toEqual([]);
    b.hero.teleport({ x: 0, y: G, z: 6 });
    expect(b.run(5, () => b.ride.at === 0)).toBe(true);
  });
  it('standing in the doorway holds the door, and a lift never goes with a door open', async () => {
    // in the car's door, between the two, in the landing's gate: each time both stay open, and the way out is free
    for (const z of [1.2, 1.45, 1.6, 1.95]) {
      const b = await lift({ x: 0, y: G, z: 5 });
      b.run(0.2); b.hero.teleport({ x: 0, y: G + 0.2, z }); b.run(0.3);
      b.ride.send('top'); b.run(4);
      expect(b.ride.at, `standing at ${z}`).toBe(0);
      expect([b.ride.doorOpen[0][0], b.ride.gateOpen[0]], `standing at ${z}`).toEqual([true, true]);
      b.stick(0, 1); b.run(1); b.stick(0, 0);
      expect(b.hero.pos.z, `standing at ${z}`).toBeGreaterThan(4);
      expect(b.run(1, () => b.ride.at === null)).toBe(true);
      expect(b.hero.pos.y).toBeLessThan(G + 0.1);
    }
  });
  it('a wall in the shaft holds the ride, never the hero in the wall', async () => {
    const b = await lift({ x: 0, y: FOOT, z: 0 }, false, [box(0, G + 12, 0, 1.2, 0.5, 1.2)]); // someone built a slab in it
    b.run(12, () => { expect(b.inWall).toBe(false); expect(b.inCar()).toBeLessThan(0.01); return false; });
    expect(b.ride.at).toBeNull(); expect(b.ride.v).toBeLessThan(0.1);
    expect(b.cures).toEqual([]);
  });
});

describe('a lift with more than one way to go', () => {
  const MID = G + 10;
  const tall = (): RideSpec => { const s = liftSpec(); s.stops.splice(1, 0, { id: 'mid', at: { x: 0, y: MID, z: 0 }, doors: [2], gates: [box(-1.7, MID + 1.4, 0, 0.1, 1.4, 1.5)] }); return s; };
  const in3 = async (at: Vec = { x: 0, y: FOOT, z: 0 }) => { const b = new Rider(await rig([TOPDECK]), at, [tall()]); b.run(0.2); return b; };

  it('goes where its rider says, past the stops between', async () => {
    const b = await in3();
    expect(b.ride.choices).toEqual([1, 2]);
    expect(b.ride.send('top')).toBe(true);
    expect(b.run(1, () => b.ride.at === null)).toBe(true);
    expect(b.ride.choices).toEqual([]); // on the way there is nothing to pick
    expect(b.run(20, () => b.ride.at !== null)).toBe(true);
    expect(b.ride.at).toBe(2);
  });
  it('waits 8 s for a first choice, then goes on to the next open stop by itself', async () => {
    const b = await in3();
    expect(b.run(7.5, () => b.ride.at === null)).toBe(false);
    expect(b.run(1, () => b.ride.at === null)).toBe(true);
    expect(b.run(20, () => b.ride.at !== null)).toBe(true);
    expect(b.ride.at).toBe(1);
  });
  it('with only one other stop open it leaves as soon as it ever did', async () => {
    const b = await in3();
    b.ride.setShut(true, 'mid');
    expect(b.ride.choices).toEqual([2]);
    expect(b.run(M.liftWait + 0.2, () => b.ride.at === null)).toBe(true);
  });
  it('left waiting with the hero in the doorway: it never shuts on them nor goes, and either way out of the door works', async () => {
    // (the foot's door is to the south: z 1.5 or so is the sill)
    let held = 0;
    for (const z of [1.2, 1.4, 1.6, 1.8]) for (const pick of [false, true]) for (const [way, where] of [[-1, 'in'], [1, 'off']] as const) {
      const b = await in3({ x: 0, y: FOOT, z });
      if (pick) b.ride.send('top');
      const blocks = !b.run(12, () => b.ride.at === null || b.inCar() > 0.01 || b.inWall);
      const why = `z ${z}, ${pick ? 'picked' : 'not picked'}, then ${where}`;
      expect(b.inCar(), why).toBeLessThan(0.01); expect(b.inWall, why).toBe(false);
      if (blocks) held++;
      if (!blocks) { expect(b.ride.at, why).toBeNull(); expect(b.ride.aboard, why).not.toBeNull(); continue; } // stood far enough in: it went, with them
      b.stick(0, way);
      b.run(1, () => (way < 0 ? b.hero.pos.z < 0.2 : b.hero.pos.z > 3.4));
      b.stick(0, 0);
      if (way < 0) expect(b.run(10, () => b.ride.at === null), why).toBe(true);
      // a stop they picked is still gone to, empty, as any sent lift is; one it would have gone to by itself is not
      else if (pick) expect(b.run(1, () => b.ride.at === null), why).toBe(true);
      else { expect(b.run(10, () => b.ride.at === null), why).toBe(false); expect(b.ride.to, why).toBeNull(); expect(b.ride.gateOpen[0], why).toBe(true); }
      expect(b.cures, why).toEqual([]);
    }
    expect(held).toBeGreaterThan(8); // (the spots are in the doorway)
  }, 30_000);
  it('a call from a landing is not a rider\'s, and still brings the empty cage', async () => {
    const b = await in3({ x: -3, y: HI, z: 0 });
    expect(b.run(20, () => b.ride.at === 2)).toBe(true);
  });
});

describe('stations', () => {
  it('open only once reached on foot at the street door: not from in front, not by a dive past it', async () => {
    const b = await lift({ x: 0, y: G, z: 4 }, true);
    b.run(2);
    expect(b.ride.gateOpen).toEqual([false, false]);
    b.hero.teleport({ x: 0, y: G + 0.9, z: 12 }); // dropping in is not there yet
    b.tick(); expect(b.hero.grounded).toBe(false); expect(b.ride.isOpen(0)).toBe(false);
    b.run(1); expect(b.ride.isOpen(0)).toBe(true); // standing on it is
    expect(b.rides.news).toBe('foot');
    expect(b.ride.gateOpen[0]).toBe(true);
  });
  it('with only one station open the lift stays; once the top is reached on foot it runs, and comes when called', async () => {
    const b = await lift({ x: 0, y: G, z: 12 }, true);
    b.run(0.3); b.hero.teleport({ x: 0, y: FOOT, z: 0 }); b.run(5);
    expect(b.ride.at).toBe(0);
    expect(b.ride.send('top')).toBe(false);
    b.hero.teleport({ x: -12, y: HI, z: 0 }); b.run(0.3);
    expect(b.ride.isOpen(1)).toBe(true);
    b.hero.teleport({ x: -3.2, y: HI, z: 0 }); // at the landing gate: it is called
    expect(b.run(10, () => b.ride.at === 1 && b.ride.gateOpen[1])).toBe(true);
    b.stick(1, 0); b.run(0.55); b.stick(0, 0);
    expect(b.run(12, () => b.ride.at === 0)).toBe(true);
    expect(b.ride.aboard).toBe(0); expect(b.local().y).toBeGreaterThan(-0.02);
  });
  it('the story shuts the line: no calls, no rides; a rider on the way still gets there and off; then it stays shut', async () => {
    const b = await lift({ x: 0, y: FOOT, z: 0 });
    b.run(3); expect(b.ride.at).toBeNull();
    b.ride.setShut(true);
    expect(b.run(10, () => b.ride.at === 1)).toBe(true);
    b.run(10); expect(b.ride.at).toBe(1); expect(b.ride.gateOpen[1]).toBe(true);
    b.stick(-1, 0); b.run(1.2); b.stick(0, 0); b.run(0.5);
    expect(b.hero.pos.x).toBeLessThan(-2); expect(b.ride.gateOpen).toEqual([false, false]);
    b.hero.teleport({ x: 0, y: G, z: 3.2 }); b.run(4);
    expect(b.ride.at).toBe(1); expect(b.ride.send('foot')).toBe(false);
    b.ride.setShut(false);
    expect(b.run(10, () => b.ride.at === 0 && b.ride.gateOpen[0])).toBe(true);
  });
  it('a save brings back what was reached, what is shut and where the cage stands', async () => {
    const a = await lift({ x: 0, y: G, z: 12 }, true);
    a.run(0.3); a.ride.setShut(true, 'top');
    const s = JSON.parse(JSON.stringify(a.ride.save())), b = await lift({ x: 0, y: G, z: 5 }, true);
    b.ride.load({ ...s, at: 'top' });
    expect([...b.ride.reached]).toEqual(['foot']); expect([...b.ride.shut]).toEqual(['top']);
    expect(b.ride.at).toBe(1); expect(b.ride.cars[0].pose.y).toBeCloseTo(HI);
  });
});

describe('the monorail', () => {
  /** on the platform, into the car whose door is nearest, still */
  const boarded = async (more: BoxCol[] = []) => {
    const b = await rail(ON_PLATFORM, more);
    b.stick(0, 1); b.run(2, () => b.hero.pos.z > 19.8); b.stick(0, 0); b.run(0.4);
    expect(b.ride.aboard).not.toBeNull();
    return b;
  };
  it('board, ride a bend that climbs, step off at the far stop, in real time', async () => {
    const b = await boarded(), car = b.ride.aboard!, at0 = b.local(car), face0 = b.hero.facing, yaw0 = b.look.yaw;
    expect(b.run(M.railDwell + 1, () => b.ride.at === null)).toBe(true);
    const t0 = b.n;
    let far = 0, air = 0;
    expect(b.run(40, () => { const l = b.local(car); far = Math.max(far, Math.hypot(l.x - at0.x, l.y - at0.y, l.z - at0.z)); if (!b.hero.grounded) air++; return b.ride.at === 1; })).toBe(true);
    const half = b.ride.track.length / 2;
    expect((b.n - t0) * M.tick).toBeCloseTo(half / M.railSpeed + M.railSpeed / M.railAccel, 0);
    expect(far).toBeLessThan(0.12); // stood still for the whole ride
    expect(air).toBe(0);
    expect(b.hero.pos.y).toBeCloseTo(Y + 4, 1);
    // half round the loop: they and the camera turned with it
    expect(Math.abs(Math.abs(b.hero.facing - face0) - Math.PI)).toBeLessThan(0.02);
    expect(b.look.yaw - yaw0).toBeCloseTo(b.hero.facing - face0, 5);
  });
  it('at full speed: walk the car end to end, jump on the spot, dodge; never through, never in a rail', async () => {
    const b = await boarded(), car = b.ride.aboard!;
    b.run(20, () => b.ride.v >= M.railSpeed - 0.01);
    expect(b.ride.v).toBeCloseTo(M.railSpeed, 1);
    const at = b.local(car);
    b.pad.tap('jump'); b.tick(); b.run(1, () => b.hero.grounded);
    expect(Math.hypot(b.local(car).x - at.x, b.local(car).z - at.z)).toBeLessThan(0.1);
    let lo = 9, hi = -9;
    for (let i = 0; i < 360; i++) {
      const f = b.ride.cars[car].pose.yaw + (i < 180 ? 0 : Math.PI);
      b.stick(Math.sin(f), Math.cos(f));
      if (i === 60) b.pad.tap('dodge');
      b.tick();
      const l = b.local(car); lo = Math.min(lo, l.z); hi = Math.max(hi, l.z);
      expect(l.y).toBeGreaterThan(-0.05); expect(b.inCar()).toBeLessThan(0.01);
    }
    expect(hi - lo).toBeGreaterThan(7);
    expect(b.cures).toEqual([]);
  });
  it('leaves while they are half on: each way of standing in the door ends on the train or on the platform, whole', async () => {
    const ends = { train: 0, platform: 0 };
    for (let i = 0; i <= 12; i++) {
      const b = await rail({ x: -4.8, y: Y, z: 16 });
      b.hero.teleport({ x: -4.8 + (i % 3 - 1) * 0.6, y: Y + 0.03, z: 18.05 + i * 0.07 }); // from just off to just on
      b.run(M.railDwell + 4, () => { expect(b.inCar(), `at ${i}`).toBeLessThan(0.01); expect(b.inWall, `at ${i}`).toBe(false); return false; });
      expect(b.hero.grounded, `at ${i}`).toBe(true); expect(b.hero.pos.y, `at ${i}`).toBeGreaterThan(Y - 0.1);
      expect(b.cures).toEqual([]);
      ends[b.ride.aboard !== null ? 'train' : 'platform']++;
    }
    expect(ends.train).toBeGreaterThan(3); expect(ends.platform).toBeGreaterThan(3);
  });
  it('on the track in front of it: shoved along and off, never run through', async () => {
    const b = await rail(ON_PLATFORM, [box(30, Y - 0.6, 20, 18, 0.1, 1), box(60, G - 0.5, 0, 60, 0.5, 60)]); // a walkway where the beam is, and the ground
    b.hero.teleport({ x: 35, y: Y - 0.5, z: 20 });
    b.run(M.railDwell + 9, () => { expect(b.inCar()).toBeLessThan(0.01); return false; });
    expect(b.hero.pos.y).toBeLessThan(Y - 4); // off the walkway, on the ground
    expect(b.hero.grounded).toBe(true); expect(b.ride.s).toBeGreaterThan(60);
    expect(b.cures).toEqual([]);
  });
  it('pinned between the train and a wall: the train waits', async () => {
    const b = await rail(ON_PLATFORM, [box(30, Y - 0.6, 20, 18, 0.1, 2), box(38, Y + 1, 20, 0.5, 2, 2.5), box(37, Y + 1, 17.9, 1.5, 2, 0.2), box(37, Y + 1, 22.1, 1.5, 2, 0.2)]);
    b.hero.teleport({ x: 37, y: Y - 0.5, z: 20 });
    b.run(M.railDwell + 8, () => { expect(b.inCar()).toBeLessThan(0.01); expect(b.inWall).toBe(false); return false; });
    expect(b.ride.at).toBeNull(); expect(b.ride.v).toBeLessThan(0.3);
  });
  it('jumping off at speed keeps the speed, and a lintel over the track takes a jumper off, not apart', async () => {
    const b = await boarded();
    b.run(20, () => b.ride.v >= M.railSpeed - 0.01);
    const way = b.ride.cars[0].pose.yaw + Math.PI / 2;
    b.stick(Math.sin(way), Math.cos(way)); b.run(0.3);
    b.pad.press('jump'); b.run(0.27); b.pad.release('jump');
    expect(b.run(1.5, () => b.ride.aboard === null)).toBe(true);
    expect(Math.hypot(b.hero.vel.x, b.hero.vel.z)).toBeGreaterThan(M.railSpeed * 0.8);
    expect(b.hero.speed).toBeLessThanOrEqual(M.topSpeed + 1e-6);

    const c = await boarded([box(30, Y + 4, 20, 0.5, 1.5, 4)]); // its foot 2.5 m over the car floor: a stander passes, a jumper does not
    c.run(20, () => c.ride.at === null);
    c.run(20, () => { if (c.hero.pos.x > 22 && c.hero.grounded) c.pad.tap('jump'); expect(c.inWall).toBe(false); expect(c.inCar()).toBeLessThan(0.01); return c.hero.pos.x > 45; });
    expect(c.cures).toEqual([]);
  });
  it('loaded at a stop, it waits its full time there', async () => {
    const b = await rail(ON_PLATFORM);
    b.run(M.railDwell - 0.5); b.ride.load(b.ride.save());
    b.run(M.railDwell - 0.5); expect(b.ride.at).toBe(0);
    b.run(1); expect(b.ride.at).toBeNull();
  });
  it('keeps time, however often someone hops on and off', async () => {
    const b = await rail(ON_PLATFORM);
    expect(b.run(M.railDwell + 0.5, () => { b.stick(0, Math.sin(b.n / 30)); return b.ride.at === null; })).toBe(true);
  });
  it('met head on at full speed, with nothing to stand on: thrown ahead, never through the front rail', async () => {
    for (const ahead of [0.36, 0.45, 0.55, 0.65]) for (const side of [-1, 0, 0.5]) {
      const b = await rail(ON_PLATFORM);
      b.run(30, () => b.ride.v >= M.railSpeed - 0.01);
      b.hero.teleport(fromCar(b.ride.cars[0].pose, { x: side, y: 0.1, z: TRAM.hz + ahead }));
      for (let i = 0; i < 4; i++) { b.tick(); expect(b.local().z, `${ahead} ahead, tick ${i}`).toBeGreaterThan(TRAM.hz); }
    }
  });
  it('a line that does not close runs out and back, and takes them both ways', async () => {
    const line: RideSpec = { ...railSpec(), id: '9:40', loop: false, corners: [{ x: 0, y: Y, z: 20 }, { x: 70, y: Y, z: 20 }, { x: 70, y: Y + 3, z: -60 }], stops: [{ id: 'here', at: { x: 0, y: Y, z: 20 } }, { id: 'there', at: { x: 70, y: Y + 3, z: -60 } }] };
    const b = new Rider(await rig([PLATFORM]), ON_PLATFORM, [line]);
    b.stick(0, 1); b.run(2, () => b.hero.pos.z > 19.8); b.stick(0, 0); b.run(0.3);
    const car = b.ride.aboard!, at = b.local(car);
    for (const stop of [1, 0]) {
      expect(b.run(M.railDwell + 20, () => b.ride.at === stop)).toBe(true);
      expect(Math.hypot(b.local(car).x - at.x, b.local(car).z - at.z)).toBeLessThan(0.15);
      b.run(M.railDwell + 1, () => b.ride.at === null);
    }
    expect(b.cures).toEqual([]);
  });
  it('the floor of a car near the ground is not safe ground either', async () => {
    const b = await lift({ x: 0.9, y: FOOT, z: 0 }, true); // (its stations shut: it stands still)
    b.rescue.placed(); b.stick(-1, 0); b.run(0.5); b.stick(1, 0); b.run(0.5);
    expect(b.ride.aboard).toBe(0); expect(b.rescue.lastSafe).toBeNull();
  });
  it('the last safe ground is the platform, never the train', async () => {
    const b = await boarded();
    b.run(M.railDwell + 8);
    expect(b.ride.at).toBeNull();
    expect(b.rescue.lastSafe!.z).toBeLessThan(18.5);
  });
});

describe('whatever they press', () => {
  /** minutes of random thumbs round a ride; the worst of everything */
  const fuzz = async (make: () => Promise<Rider>, back: (b: Rider, rnd: () => number) => Vec, reach: number) => {
    const worst = { inCar: 0, inWall: 0, cures: 0, under: 0, rode: 0, runs: 0 };
    for (let seed = 1; seed <= 16; seed++) {
      let r = seed * 7919;
      const rnd = () => { r = (Math.imul(r, 1664525) + 1013904223) | 0; return (r >>> 0) / 2 ** 32; };
      const b = await make();
      let was: number | null = 0;
      b.run(45, () => {
        if (b.n % 20 === 0) { const a = rnd() * 7, m = rnd() < 0.3 ? 0 : 1; b.stick(Math.sin(a) * m, Math.cos(a) * m); }
        if (rnd() < 0.012) b.pad.press('jump'); else if (rnd() < 0.06) b.pad.release('jump');
        if (rnd() < 0.006) b.pad.tap('dodge');
        const p = b.hero.pos;
        // strayed: put them where the trouble is
        if (b.ride.aboard === null && b.hero.grounded && b.n % 60 === 0 && Math.hypot(b.local().x, b.local().y * 2, b.local().z) > reach) b.hero.teleport(back(b, rnd));
        worst.inCar = Math.max(worst.inCar, b.inCar());
        if (b.inWall) worst.inWall++;
        if (p.y < G - 0.02) worst.under++;
        if (b.ride.aboard !== null && b.ride.v > 1) worst.rode++;
        if (was !== null && b.ride.at === null) worst.runs++;
        was = b.ride.at;
        return false;
      });
      worst.cures += b.cures.length;
    }
    return worst;
  };
  const GROUND = box(0, G - 0.5, 0, 120, 0.5, 120);
  it('round the lift: never in the cage, never in a wall, never under the floor, never rescued', async () => {
    const w = await fuzz(() => lift({ x: 0, y: FOOT, z: 0 }, false, [GROUND]), () => ({ x: 0, y: G, z: 2.6 }), 5);
    expect(w.runs).toBeGreaterThan(20); expect(w.rode).toBeGreaterThan(2000);
    expect(w).toMatchObject({ inWall: 0, cures: 0, under: 0 }); expect(w.inCar).toBeLessThan(0.01);
  }, 30000);
  it('round the monorail: the same', async () => {
    const w = await fuzz(() => rail(ON_PLATFORM, [GROUND]), (b, rnd) => {
      // in a car, on its rail or in its doorway; or on the track in front of it
      if (rnd() < 0.7) return fromCar(b.ride.cars[0].pose, { x: (rnd() - 0.5) * 2, y: 0.2 + rnd() * 2, z: (rnd() - 0.5) * 8 });
      const t = b.ride.track.at(b.ride.s + 25), out = (rnd() - 0.5) * 4;
      return { x: t.x + t.dz * out, y: t.y + 0.1, z: t.z - t.dx * out };
    }, 8);
    expect(w.runs).toBeGreaterThan(12); expect(w.rode).toBeGreaterThan(2000);
    expect(w).toMatchObject({ inWall: 0, cures: 0, under: 0 }); expect(w.inCar).toBeLessThan(0.01);
  }, 30000);
});

describe('the pair on the test course', () => {
  const course = buildCourse();
  const start = async (at: Vec = course.spawn) => {
    const place = new Place(await Physics.create(), course);
    return new Rider(place, at, course.rides);
  };
  /** walk to a spot on the level */
  const go = (b: Rider, x: number, z: number, secs = 12) => {
    const ok = b.run(secs, () => { const dx = x - b.hero.pos.x, dz = z - b.hero.pos.z, d = Math.hypot(dx, dz); b.stick(dx / d, dz / d); return d < 0.35; });
    b.stick(0, 0);
    expect(ok, `to ${x.toFixed(1)}, ${z.toFixed(1)}: stands at ${b.hero.pos.x.toFixed(1)}, ${b.hero.pos.y.toFixed(1)}, ${b.hero.pos.z.toFixed(1)}`).toBe(true);
  };

  it('the way is clear: no car, and no hero standing in one, ever meets anything solid', async () => {
    const b = await start(), at = { x: 0, y: 0, z: 0, w: 1 };
    for (const r of b.rides.rides) {
      const standing = box(0, 1 + M.headroomMin / 2, 0, r.spec.car.hx - 0.1, M.headroomMin / 2 - 0.05, r.spec.car.hz - 0.1);
      for (let s = 0; s <= r.track.length; s += 0.5) {
        const p = r.track.at(s), rot = r.spec.kind === 'rail' ? along(p) : at;
        for (const c of [...r.spec.car.boxes, ...r.spec.car.doors, standing]) {
          const q = fromCar({ ...p, yaw: 0, rot }, c);
          const hit = b.place.phys.world.intersectionWithShape(q, rot, new RAPIER.Cuboid(c.hx, c.hy, c.hz), undefined, groups(0xffff, G_WORLD));
          expect(!!hit, `${r.spec.id} at ${s} m, y ${q.y.toFixed(1)}`).toBe(false);
        }
      }
    }
  });

  it('on foot: up the ramp, open the platform; round the back, open the ground; up by hook, open the tower; ride down', async () => {
    const b = await start(), lift = b.rides.get('lift'), [ground, mid, top] = lift.spec.stops;
    expect([0, 1, 2].map((i) => lift.isOpen(i))).toEqual([false, false, false]);
    go(b, -11, 27); go(b, -11, mid.street!.z); b.run(0.1);
    expect([0, 1, 2].map((i) => lift.isOpen(i))).toEqual([false, true, false]);
    go(b, -11, 43); go(b, -11, 27); go(b, 27.5, 30); go(b, ground.street!.x, ground.street!.z); b.run(0.1);
    expect([0, 1, 2].map((i) => lift.isOpen(i))).toEqual([true, true, false]);
    // two hooks up the tower's front
    go(b, course.anchors.find((a) => a.id === 'tower-1')!.x, 25);
    b.stick(0, 1); b.run(0.15); b.stick(0, 0); b.look.yaw = Math.PI; b.look.pitch = 0.6; b.run(0.4);
    for (const lip of [12, 24]) { b.pad.tap('grapple'); expect(b.run(3, () => b.hero.grounded && b.hero.pos.y > 20 + lip - 0.1), `hook to ${lip}`).toBe(true); b.run(0.5); }
    go(b, top.street!.x, top.street!.z); b.run(0.1);
    expect(lift.isOpen(2)).toBe(true);
    // the cage comes to the tower gate by itself, and takes them down past the platform or to it
    go(b, top.at.x + 2.4, top.at.z); expect(b.run(15, () => lift.at === 2 && lift.gateOpen[2])).toBe(true);
    b.look.yaw = 0; go(b, top.at.x, top.at.z); b.run(0.1);
    expect(lift.aboard).toBe(0);
    expect(b.run(15, () => lift.at === 1)).toBe(true);
    expect(b.hero.pos.y).toBeCloseTo(mid.at.y, 1);
    expect(b.cures).toEqual([]);
  });

  it('the monorail takes them round the whole course, on time', async () => {
    const b = await start({ x: 4.8, y: course.rides[0].stops[0].at.y, z: 45.6 }), m = b.rides.get('monorail');
    b.stick(0, 1); b.run(1, () => b.hero.pos.z > 47.6); b.stick(0, 0);
    b.run(M.railDwell + 1, () => m.at === null);
    expect(m.aboard).not.toBeNull();
    for (const [i, name] of [[1, 'far platform'], [0, 'near platform']] as const) {
      expect(b.run(60, () => m.at === i), name).toBe(true);
      expect(m.aboard).not.toBeNull();
      b.run(M.railDwell + 1, () => m.at === null);
    }
    expect(b.cures).toEqual([]);
  }, 20000);
});
