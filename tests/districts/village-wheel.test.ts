// The basket of the Hanging Village's wheel, ridden with the real body: from the first row's planks through the gap in the rail into it, up to the lip and out on the planks, and down again; it comes for
// whoever waits, and goes by itself when nobody does; nobody falls from the planks or out of the basket; and nothing of the city or its districts stands in its way.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Extra, Game } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { solids as carp } from '../../src/districts/golden-carp/shapes';
import { card } from '../../src/districts/village-wheel/card';
import { GATES, also } from '../../src/districts/village-wheel/made';
import { people } from '../../src/districts/village-wheel/people';
import { lift } from '../../src/districts/village-wheel/ride';
import { ground, shapes, stood } from '../../src/districts/village-wheel/shapes';
import { tall } from '../../src/districts/village-wheel/tall';
import { CAGE, DECK, FOOT, HEAD, HIGH, LOW, ROW_END } from '../../src/districts/village-wheel/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

let place: Place, extra: Extra, rides: Rides; const sounds: string[] = [], hero: { pos: { x: number; y: number; z: number }; grounded: boolean } = { pos: { ...FOOT }, grounded: false };
const floor = (x0: number, x1: number, y: number, z0: number, z1: number): Solid => ({ tone: 'floor', x: (x0 + x1) / 2, y: y - .2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: .2, hz: (z1 - z0) / 2 });
beforeAll(async () => {
  place = new Place(await Physics.create(), { solids: [...ground(), floor(-181, ROW_END.x, LOW - .02, -98, -89.6), floor(-200, DECK.x0, HIGH, -96, -84)], anchors: [], updrafts: [], labels: [], spawn: { x: -178, y: LOW + .1, z: -91 } });
  rides = new Rides(place.phys, []); extra = lift().begin({ fight: { phys: place.phys }, rides, hero, sound: (w: string) => { sounds.push(w); } } as unknown as Game); place.phys.step(); place.phys.refreshQueries();
}, 60_000);
class Him {
  readonly pad = new CodePad(); readonly look = { yaw: 0, pitch: 0 }; readonly hero: Climber;
  constructor(x: number, y: number, z: number) { this.hero = new Climber(place, { x, y, z }, 0); this.waits(.3); }
  get y(): number { return this.hero.pos.y; }
  step(x = 0, z = 0): void { this.pad.now += M.tick; if (x || z) { this.look.yaw = Math.atan2(x, z) + Math.PI; this.pad.world(x, z, this.look); } else this.pad.world(0, 0, this.look); this.hero.tick(this.pad, this.look); rides.tick(this.hero); hero.pos = this.hero.pos; hero.grounded = this.hero.grounded; extra.tick?.(M.tick); place.phys.step(); }
  waits(s: number): void { for (let t = 0; t < s; t += M.tick) this.step(); }
  to(x: number, z: number, s = 6, near = .3): boolean { for (let t = 0; t < s; t += M.tick) { const a = x - this.hero.pos.x, b = z - this.hero.pos.z, d = Math.hypot(a, b); if (d < near) { this.step(); return true; } this.step(a / d * .6, b / d * .6); } return false; }
  leaps(x: number, z: number, s = 2.5): void { for (let t = 0, n = 0; t < s; t += M.tick, n++) { if (n % 50 === 14 || n % 50 === 30) this.pad.press('jump'); else if (n % 5 === 0) this.pad.release('jump'); this.step(x, z); } this.pad.release('jump'); }
}
const ride = () => rides.rides[0]!, goes = (him: Him, stop: number, s = 60): number => { let t = 0; for (; t < s && ride().at !== stop; t += M.tick) him.step(); return t; };
describe('the village\'s wheel', () => {
  it('takes him from the first row up to the lip in a quarter of a minute, and he walks out on the planks and on into the city', () => {
    const him = new Him(-178, LOW + .1, -91); goes(him, 0); him.waits(1.2); expect(him.to(FOOT.x, FOOT.z)).toBe(true); him.waits(.5); expect(ride().aboard).toBe(0);
    let low = 9, t = 0; for (; t < 60 && ride().at !== 1; t += M.tick) { him.step(); low = Math.min(low, him.y - ride().cars[0]!.pose.y); } expect(ride().at).toBe(1); expect(low).toBeGreaterThan(-.15); expect(t).toBeGreaterThan(9); expect(t).toBeLessThan(22);
    him.waits(1.2); const out = him.to(-178, -91); expect(out, JSON.stringify([him.hero.pos, ride().at, ride().doorAt, ride().aboard])).toBe(true); expect(him.to(-183.5, -89.4)).toBe(true); expect(him.to(-189.8, -88.6)).toBe(true); expect(him.to(-194, -88.4)).toBe(true); expect(him.y).toBeCloseTo(HIGH, 1); expect(ride().aboard).toBe(null);
  });
  it('comes for whoever waits at the other landing, and takes him down again', () => { const low = new Him(-178, LOW + .1, -91); expect(goes(low, 0)).toBeLessThan(12); const him = new Him(-178, HIGH + .1, -91); expect(goes(him, 1)).toBeLessThan(12); him.waits(1.2); expect(him.to(HEAD.x, HEAD.z)).toBe(true); goes(him, 0); expect(ride().at).toBe(0); him.waits(1.2); expect(him.to(-178, -91)).toBe(true); expect(him.y).toBeCloseTo(LOW, 1); });
  it('keeps whoever it has brought down, however long he stands in it, and goes up again only when he has stepped out and in', () => {
    const him = new Him(-178, HIGH + .1, -91); goes(him, 1); him.waits(1.2); expect(ride().stepOut, 'nobody has been brought').toBe(null); expect(him.to(HEAD.x, HEAD.z)).toBe(true); goes(him, 0); expect(ride().at).toBe(0);
    const out = ride().stepOut!; expect(out.x, 'the way out is over the planks').toBeLessThan(ROW_END.x + .2); expect(out.y).toBeCloseTo(LOW, 1); him.waits(20); expect(ride().at).toBe(0); expect(ride().aboard).toBe(0);
    him.leaps(0, 0, 3); him.waits(10); expect(ride().at, 'nor after a leap on the spot').toBe(0); expect(him.to(out.x, out.z)).toBe(true); him.waits(.5); expect(ride().stepOut).toBe(null); expect(him.to(FOOT.x, FOOT.z)).toBe(true); expect(goes(him, 1)).toBeLessThan(22); expect(ride().at).toBe(1);
  });
  it('does not set off while somebody is at his throat, and does when that is over', () => {
    const him = new Him(-178, LOW + .1, -91); goes(him, 0); him.waits(1.2); rides.pressed = () => true; expect(him.to(FOOT.x, FOOT.z)).toBe(true); him.waits(12); expect(ride().at).toBe(0); rides.pressed = () => false; expect(goes(him, 1)).toBeLessThan(24); expect(ride().at).toBe(1);
  });
  it('goes by itself when nobody waits: the wheel turns for whoever looks up', () => { const him = new Him(-184, HIGH + .1, -90.4), was = ride().at; expect(was).not.toBe(null); let t = 0; for (; t < 60 && ride().at === was; t += M.tick) him.step(); expect(t).toBeLessThan(45); });
  it('lets nobody fall: from the planks, from the first row\'s end, out of the basket on its way', () => {
    for (const [ax, az] of [[-176.6, -94.4], [-176.6, -87.6], [-177, -91], [-181, -94.4], [-181.4, -87.9]] as const) for (const [x, z] of [[1, 0], [0, 1], [0, -1], [.7, .7], [.7, -.7]] as const) { const him = new Him(ax, HIGH + .1, az); him.leaps(x, z, 1.8); expect(him.y, `the planks at ${ax}, ${az}, ${x}, ${z}`).toBeGreaterThan(HIGH - 1); }
    for (const [x, z] of [[1, 0], [.8, .6], [.8, -.6]] as const) { const him = new Him(-177, LOW + .1, -91); for (let t = 0; t < 1.8; t += M.tick) him.step(x, z); expect(him.y, `the first row, ${x}, ${z}`).toBeGreaterThan(LOW - .6); }
    const him = new Him(-178, LOW + .1, -91); goes(him, 0); him.waits(1.2); him.to(FOOT.x, FOOT.z); for (let t = 0; t < 6 && ride().at !== null; t += M.tick) him.step(); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) him.leaps(x, z, 1.8); expect(him.y - ride().cars[0]!.pose.y).toBeGreaterThan(-.2);
  }, 90_000);
  it('has nothing of the Golden Carp in its way, and nobody on the planks stands in a thing', () => {
    const w = CAGE.half + .1, cage = { x0: FOOT.x - CAGE.half, x1: FOOT.x + w, y0: LOW, y1: HIGH + CAGE.high, z0: FOOT.z - w, z1: FOOT.z + w }, meets = (b: Solid): boolean => { const r = b.rot ? Math.hypot(b.hx, b.hz) : 0, ex = r || b.hx, ez = r || b.hz; return b.x + ex > cage.x0 && b.x - ex < cage.x1 && b.y + b.hy > cage.y0 && b.y - b.hy < cage.y1 && b.z + ez > cage.z0 && b.z - ez < cage.z1; };
    expect([...carp(), ...also()].filter(meets).filter((b) => !b.edge)).toEqual([]); expect(card.partOf).toBe('hanging-village'); expect(GATES).toHaveLength(2);
    const all = stood().filter((b) => b.y > 398 && b.tone !== 'floor' && !b.edge), free = (x: number, z: number, more: number): boolean => !all.some((b) => { const yaw = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; }), bad: string[] = [];
    for (const { id, at, role } of people.stands) if (role !== 'sitter' && !free(at.x, at.z, .2)) bad.push(id); for (const { id, along } of people.rounds) for (const p of along) if (!free(p.x, p.z, .25)) bad.push(`${id} ${p.x}, ${p.z}`); for (const [name, { at }] of Object.entries(card.spots)) if (at.y > 398 && !free(at.x, at.z, .25)) bad.push(name); expect(bad).toEqual([]);
  });
  it('costs little, from near and from afar', () => { const count = (all: Iterable<{ triangles: number } | undefined>): number => { let n = 0; for (const s of all) n += s?.triangles ?? 0; return n; }, { look } = shapes({ phone: false }), far = tall(true)!, near = count([...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet]), away = count([...Object.values(far.shapes), ...far.movers.map((v) => v.shape)]); console.log(`the planks ${near}, the wheel ${away} triangles`); expect(near).toBeLessThan(120_000); expect(away).toBeLessThan(30_000); });
});
