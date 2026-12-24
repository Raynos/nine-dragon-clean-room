// The lift from the round hall to The Well (W12) and the winding stair to Riverside (W13), used with the real body: up in the cage and out on the gangway, down again; up all 300 steps, over the rim and
// through the gate in the tower's wall, and back; and nobody gets out of the cage on its way, or runs over the rails of gangway and stair.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Extra, Game } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { ground as ring } from '../../src/districts/round-hall/shapes';
import { card } from '../../src/districts/tower-lift/card';
import { lift } from '../../src/districts/tower-lift/ride';
import { ground, shapes } from '../../src/districts/tower-lift/shapes';
import { BRIDGE, FOOT, GANGWAY, GATE, HEAD, LOOKS, LOW, RIM, STAIR, STREET, heightAt, on, out } from '../../src/districts/tower-lift/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

let place: Place, extra: Extra, rides: Rides; const hero: { pos: { x: number; y: number; z: number }; grounded: boolean } = { pos: { ...FOOT }, grounded: false }, [ox, oz] = out(LOOKS), [sx, sz] = on(LOOKS, 40);
const turned = (deg: number) => ({ x: 0, y: Math.sin(deg * Math.PI / 360), z: 0, w: Math.cos(deg * Math.PI / 360) });
/** the rock rim round the hole, and the street above, which are the city's */
const theirs = (): Solid[] => [...Array.from({ length: 32 }, (_, i): Solid => { const [x, z] = on(i * 11.25, 26); return { tone: 'floor', x, y: 63.6, z, hx: 3.2, hy: .4, hz: 11.2, rot: turned(i * 11.25) }; }), { tone: 'floor', x: sx, y: STREET - .26, z: sz, hx: 8, hy: .2, hz: 6.5, rot: turned(LOOKS) }];
beforeAll(async () => {
  place = new Place(await Physics.create(), { solids: [...ring(), ...ground(), ...theirs()], anchors: [], updrafts: [], labels: [], spawn: { x: FOOT.x + ox * 4, y: LOW + .1, z: FOOT.z + oz * 4 } });
  rides = new Rides(place.phys, []); extra = lift().begin({ fight: { phys: place.phys }, rides, hero, sound: () => {} } as unknown as Game); place.phys.step(); place.phys.refreshQueries();
}, 60_000);
class Him {
  readonly pad = new CodePad(); readonly look = { yaw: 0, pitch: 0 }; readonly hero: Climber;
  constructor([x, z]: readonly [number, number], y: number) { this.hero = new Climber(place, { x, y: y + .1, z }, 0); this.waits(.3); }
  get y(): number { return this.hero.pos.y; }
  step(x = 0, z = 0): void { this.pad.now += M.tick; if (x || z) { this.look.yaw = Math.atan2(x, z) + Math.PI; this.pad.world(x, z, this.look); } else this.pad.world(0, 0, this.look); this.hero.tick(this.pad, this.look); rides.tick(this.hero); hero.pos = this.hero.pos; hero.grounded = this.hero.grounded; extra.tick?.(M.tick); place.phys.step(); }
  waits(s: number): void { for (let t = 0; t < s; t += M.tick) this.step(); }
  to([x, z]: readonly [number, number], s = 6, near = .3, fast = .6): boolean { for (let t = 0; t < s; t += M.tick) { const a = x - this.hero.pos.x, b = z - this.hero.pos.z, d = Math.hypot(a, b); if (d < near) { this.step(); return true; } this.step(a / d * fast, b / d * fast); } return false; }
  leaps(x: number, z: number, s = 2.5): void { for (let t = 0, n = 0; t < s; t += M.tick, n++) { if (n % 50 === 14 || n % 50 === 30) this.pad.press('jump'); else if (n % 5 === 0) this.pad.release('jump'); this.step(x, z); } this.pad.release('jump'); }
}
const ride = () => rides.rides[0]!, goes = (him: Him, stop: number, s = 60): number => { let t = 0; for (; t < s && ride().at !== stop; t += M.tick) him.step(); return t; };
const from = (p: { x: number; z: number }, r: number): readonly [number, number] => [p.x + ox * r, p.z + oz * r], MIDDLE = (STAIR.r0 + STAIR.r1) / 2;
/** along the stair, from angle to angle */
const walks = (him: Him, a: number, b: number): void => { const n = Math.ceil(Math.abs(b - a) / 8); for (let i = 1; i <= n; i++) { const deg = a + (b - a) * i / n; expect(him.to(on(deg, MIDDLE), 5, .5, 1), `the stair at ${deg.toFixed(0)}, he is at ${him.y.toFixed(1)}`).toBe(true); expect(Math.abs(him.y - Math.min(RIM, Math.max(LOW, heightAt(deg)))), `${deg.toFixed(0)}`).toBeLessThan(1); } };
describe('the lift to The Well', () => {
  it('takes him up and lets him out on the street', () => {
    const him = new Him(from(FOOT, 5), LOW); expect(him.to(from(FOOT, 3))).toBe(true); him.waits(1); expect(him.to([FOOT.x, FOOT.z])).toBe(true); const t = goes(him, 1); expect(ride().at).toBe(1); console.log('up in', t.toFixed(1), 's'); expect(t).toBeLessThan(40); expect(him.y).toBeCloseTo(STREET, 0);
    him.waits(1.2); expect(him.to(from(HEAD, 4))).toBe(true); expect(him.to(on(LOOKS, 37))).toBe(true); expect(him.y).toBeCloseTo(STREET, 0); expect(ride().aboard).toBe(null);
  });
  it('comes for whoever waits below, and takes him down again', () => { const low = new Him(from(FOOT, 3), LOW); expect(goes(low, 0)).toBeLessThan(20); const him = new Him(on(LOOKS, 36), STREET); expect(him.to(from(HEAD, 3))).toBe(true); goes(him, 1); him.waits(1.2); expect(him.to([HEAD.x, HEAD.z])).toBe(true); goes(him, 0); him.waits(1.2); expect(him.to(from(FOOT, 4))).toBe(true); expect(him.y).toBeCloseTo(LOW, 0); });
  // (whoever leaps over the gangway's rail does fall: the rails are what one sees, with no unseen wall over them)
  it('lets nobody fall out of the cage on its way, leaping, or from the gangway, running', () => {
    const him = new Him(from(FOOT, 3), LOW); goes(him, 0); him.waits(1.2); him.to([FOOT.x, FOOT.z]); for (let t = 0; t < 8 && ride().at !== null; t += M.tick) him.step(); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) him.leaps(x, z, 2); expect(him.y - ride().cars[0]!.pose.y).toBeGreaterThan(-.2); goes(him, 1);
    const other = new Him(from(FOOT, 3), LOW); goes(other, 0); for (const [x, z] of [[ox, oz], [-ox, -oz], [oz, -ox], [-oz, ox]] as const) { const he = new Him(on(LOOKS, (GANGWAY.from + GANGWAY.to) / 2 + 1), STREET); for (let t = 0; t < 1.5; t += M.tick) he.step(x, z); expect(he.y, `the gangway, ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(STREET - 1); }
  }, 60_000);
});
describe('the winding stair', () => {
  it('takes him from the hall over the rim and out through the gate, and back', () => {
    const foot = STAIR.from + 7, him = new Him(on(foot, MIDDLE), LOW); walks(him, foot, STAIR.to); expect(him.y).toBeCloseTo(RIM, 0);
    for (const p of [on(BRIDGE.deg, MIDDLE), on(BRIDGE.deg, 16), on(-140.6, 28), on(-140.6, 52)]) expect(him.to(p, 9, .4)).toBe(true); expect(him.y).toBeCloseTo(RIM, 0);
    for (const p of [on(-140.6, 28), on(BRIDGE.deg, 16), on(BRIDGE.deg, MIDDLE), on(STAIR.to, MIDDLE)]) expect(him.to(p, 9, .4)).toBe(true); walks(him, STAIR.to, foot); expect(him.y).toBeCloseTo(LOW, 0);
  }, 60_000);
  it('lets nobody run over its rails', () => { for (const deg of [440, 300, 160, 20, -100]) for (const v of [-1, 1]) { const him = new Him(on(deg, MIDDLE), heightAt(deg) + .2), [x, z] = out(deg); for (let t = 0; t < 1.5; t += M.tick) him.step(x * v, z * v); expect(him.y, `${deg}, ${v}`).toBeGreaterThan(heightAt(deg) - 1.5); } }, 60_000);
});
it('is not too much to draw, and stands where First Station is', () => { expect(card.partOf).toBe('first-station'); let n = 0; const { look, lamps } = shapes({ phone: false }); for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet]) n += s?.triangles ?? 0; console.log(n, 'triangles,', lamps.length, 'lamps'); expect(n).toBeLessThan(200_000); expect(GATE).toBeGreaterThan(1.6); });
