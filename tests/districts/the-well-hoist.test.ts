// The porters' hoist of The Well, ridden with the real body among all that is solid there: in from the street, up, out on the terrace, and it comes back.
import * as THREE from 'three/webgpu';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Extra, Game } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { MID, hoist } from '../../src/districts/the-well/hoist';
import { load } from '../../src/districts/the-well/look';
import { AT, RAD, TERRACE, on } from '../../src/districts/the-well/where';
import well from '../../src/districts/the-well/well.json';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

let place: Place, extra: Extra, rides: Rides; const TOP = TERRACE.y + 0.05, sounds: string[] = [];
// (the ride stands in the city's metres, so all that is solid is brought there too)
beforeAll(async () => {
  const city: Solid[] = (well.boxes as unknown as number[][]).map(([x, y, z, l, h, w, deg]) => ({ tone: 'wall', x: x!, y: y!, z: z!, hx: l! / 2, hy: h! / 2, hz: w! / 2, rot: { x: 0, y: Math.sin((deg! * RAD) / 2), z: 0, w: Math.cos((deg! * RAD) / 2) } }) as Solid);
  const all = [...city, ...((await load({ phone: false } as never)).ground!.solids as Solid[])].map((s) => ({ ...s, x: s.x + AT.x, y: s.y + AT.y, z: s.z + AT.z }));
  place = new Place(await Physics.create(), { solids: all, anchors: [], updrafts: [], labels: [], spawn: { x: AT.x + 4.9, y: AT.y + 0.1, z: AT.z + 60 } });
  rides = new Rides(place.phys, []); extra = hoist(new THREE.Group()).begin({ fight: { phys: place.phys }, rides, sound: (w: string) => { sounds.push(w); } } as unknown as Game); place.phys.step(); place.phys.refreshQueries();
}, 90_000);
/** a place in the terrace's metres, in the city's */
const spot = (along: number, r: number, y: number) => { const [x, h, z] = on(TERRACE.deg, r, y, along); return { x: AT.x + x, y: AT.y + h, z: AT.z + z }; };
class Him {
  readonly pad = new CodePad(); readonly look = { yaw: 0, pitch: 0 }; readonly hero: Climber;
  constructor(at: { x: number; y: number; z: number }) { this.hero = new Climber(place, at, 0); this.waits(0.2); }
  get y(): number { return this.hero.pos.y - AT.y; }
  step(x = 0, z = 0): void { this.pad.now += M.tick; if (x || z) { this.look.yaw = Math.atan2(x, z) + Math.PI; this.pad.world(x, z, this.look); } else this.pad.world(0, 0, this.look); this.hero.tick(this.pad, this.look); rides.tick(this.hero); extra.tick?.(M.tick); place.phys.step(); }
  waits(s: number): void { for (let t = 0; t < s; t += M.tick) this.step(); }
  /** walks there; true when he got there */
  to(q: { x: number; z: number }, s = 5, near = 0.25): boolean { for (let t = 0; t < s; t += M.tick) { const x = q.x - this.hero.pos.x, z = q.z - this.hero.pos.z, d = Math.hypot(x, z); if (d < near) { this.step(); return true; } this.step((x / d) * 0.5, (z / d) * 0.5); } return false; }
}
const middle = { x: AT.x + MID[0], z: AT.z + MID[2] };
describe('the hoist of The Well', () => {
  it('takes him from the street to the terrace, and he steps out there', () => {
    const him = new Him(spot(5.2, 34.4, 0.1)), ride = rides.rides[0]!; expect(him.to(middle)).toBe(true); him.waits(1); expect(ride.aboard).toBe(0);
    let low = 99; for (let t = 0; t < 12 && ride.at !== 1; t += M.tick) { him.step(); if (ride.at === null) low = Math.min(low, him.y - (ride.cars[0]!.pose.y - AT.y)); } expect(ride.at).toBe(1); expect(low).toBeGreaterThan(-0.08); expect(him.y).toBeCloseTo(TOP, 1); expect(sounds.length).toBeGreaterThan(0);
    expect(him.to(spot(4.6, 34.4, 0))).toBe(true); him.waits(0.5); expect(him.y).toBeCloseTo(TOP, 1); expect(ride.aboard).toBe(null);
  }, 30_000);
  it('has a gate shut while it is away, and comes to whoever waits at it', () => {
    const below = new Him(spot(5.2, 34.4, 0.1)), ride = rides.rides[0]!; for (let t = 0; t < 14 && ride.at !== 0; t += M.tick) below.step(); expect(ride.at).toBe(0);
    // away from the call, he runs at the gate from the terrace
    const him = new Him(spot(2.5, 34.4, TOP)); him.to(spot(9, 34.4, 0), 1.2); expect(him.y).toBeCloseTo(TOP, 1);
    for (let t = 0; t < 14 && ride.at !== 1; t += M.tick) him.step(); expect(ride.at).toBe(1); expect(him.to(middle)).toBe(true); for (let t = 0; t < 14 && ride.at !== 0; t += M.tick) him.step(); expect(ride.at).toBe(0); expect(him.y).toBeLessThan(0.3); expect(him.to(spot(5.2, 34.4, 0))).toBe(true);
  }, 30_000);
});
