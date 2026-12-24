// The sky cable (W20) ridden with the real body: from Engine Row over the boards into the cabin, down over the city to the tea terraces and out; back up; it comes for whoever waits; whoever wants to leaps
// out on the way; and nobody falls off a landing who only walks.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Extra, Game } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { over } from '../../src/districts/engine-row/edge';
import { gap } from '../../src/districts/engine-row/where';
import { block, on, type Deck } from '../../src/districts/mill-roofs/plan';
import { card } from '../../src/districts/sky-cable/card';
import { cabin, lid } from '../../src/districts/sky-cable/made';
import { lift, paceAt } from '../../src/districts/sky-cable/ride';
import { RIDERS } from '../../src/districts/sky-cable/riders';
import { ground, shapes } from '../../src/districts/sky-cable/shapes';
import { Shape } from '../../src/look/parts/shape';
import { FLAG, LANTERNS, LENGTHS, lanterns, moving } from '../../src/districts/sky-cable/village';
import { CABIN, END, HIGH, LINE, LOW, ROW, TEA, TOP, TURN } from '../../src/districts/sky-cable/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

let place: Place, extra: Extra, rides: Rides; const sounds: string[] = [], cam = { riding: false, eye: { x: 0, y: 0, z: 0 } }, hero: { pos: { x: number; y: number; z: number }; grounded: boolean } = { pos: { ...TOP }, grounded: false };
/** a place before a landing, `z` along the way of the cabin */ const at = (d: Deck, x: number, z: number): { x: number; z: number } => { const [X, , Z] = on(d, x, z); return { x: X, z: Z }; };
beforeAll(async () => {
  place = new Place(await Physics.create(), { solids: [...ground(), /* (the row's own rail on both sides) */ over([-223.3, -108], [-223.9, -103], HIGH, -1), over([-223.9, -103], gap(-1), HIGH, -1), over(gap(1), [-224.7, -97.6], HIGH, -1), over([-224.7, -97.6], [-225.9, -92.2], HIGH, -1), block(on(ROW, 0, -3.1, -.2), TURN, 14, .2, 3, 'floor'), block(on(TEA, 0, 3, -.2), TURN, 5, .2, 3, 'floor')], anchors: [], updrafts: [], labels: [], spawn: { x: ROW.x, y: HIGH + .1, z: ROW.z } });
  rides = new Rides(place.phys, []); extra = lift().begin({ fight: { phys: place.phys }, rides, hero, cam, sound: (w: string) => { sounds.push(w); } } as unknown as Game); place.phys.step(); place.phys.refreshQueries();
}, 60_000);
class Him {
  readonly pad = new CodePad(); readonly look = { yaw: 0, pitch: 0 }; readonly hero: Climber;
  constructor(d: Deck, x: number, z: number) { const p = at(d, x, z); this.hero = new Climber(place, { ...p, y: d.y + .1 }, 0); this.waits(.3); }
  get y(): number { return this.hero.pos.y; }
  step(x = 0, z = 0): void { this.pad.now += M.tick; if (x || z) { this.look.yaw = Math.atan2(x, z) + Math.PI; this.pad.world(x, z, this.look); } else this.pad.world(0, 0, this.look); this.hero.tick(this.pad, this.look); rides.tick(this.hero); hero.pos = this.hero.pos; hero.grounded = this.hero.grounded; extra.tick?.(M.tick); place.phys.step(); }
  waits(s: number): void { for (let t = 0; t < s; t += M.tick) this.step(); }
  to(p: { x: number; z: number }, s = 6, near = .3): boolean { for (let t = 0; t < s; t += M.tick) { const a = p.x - this.hero.pos.x, b = p.z - this.hero.pos.z, d = Math.hypot(a, b); if (d < near) { this.step(); return true; } this.step(a / d * .6, b / d * .6); } return false; }
  leaps(x: number, z: number, s = 2.5): void { for (let t = 0, n = 0; t < s; t += M.tick, n++) { if (n % 50 === 14 || n % 50 === 30) this.pad.press('jump'); else if (n % 5 === 0) this.pad.release('jump'); this.step(x, z); } this.pad.release('jump'); }
}
const ride = () => rides.rides[0]!, goes = (him: Him, stop: number, s = 150): number => { let t = 0; for (; t < s && ride().at !== stop; t += M.tick) him.step(); return t; }, side = { x: Math.cos(TURN * Math.PI / 180), z: -Math.sin(TURN * Math.PI / 180) };
describe('the sky cable', () => {
  it('takes him from the wind engines down to the terraces, slowly over the middle, and he steps out', () => {
    const him = new Him(ROW, 0, -3); him.waits(1.2); expect(him.to(at(ROW, 0, .6))).toBe(true); expect(him.to(TOP)).toBe(true); him.waits(.5); expect(ride().aboard).toBe(0); expect(cam.riding).toBe(true);
    let t = 0, low = 9, slow = 9; for (; t < 150 && ride().at !== 1; t += M.tick) { him.step(); low = Math.min(low, him.y - ride().cars[0]!.pose.y); if (t > 20 && t < 60) slow = Math.min(slow, ride().v); }
    expect(ride().at).toBe(1); expect(low).toBeGreaterThan(-.15); expect(slow).toBeLessThan(4); expect(t).toBeGreaterThan(65); expect(t).toBeLessThan(115); him.waits(1.2); expect(him.to(at(TEA, 0, -.6))).toBe(true); expect(him.to(at(TEA, 0, 3))).toBe(true); expect(him.y).toBeCloseTo(LOW, 1); expect(ride().aboard).toBe(null); expect(cam.riding).toBe(false); expect(sounds).toContain('lever'); expect(sounds).toContain('gong');
  }, 60_000);
  it('comes for whoever waits at the other landing, and takes him up again', () => {
    const him = new Him(ROW, 0, -2); expect(ride().at).not.toBe(0); expect(goes(him, 0)).toBeLessThan(40); expect(ride().at).toBe(0); const back = new Him(TEA, 0, 2); expect(goes(back, 1)).toBeLessThan(40); back.waits(1.2); expect(back.to(END)).toBe(true); goes(back, 0); expect(ride().at).toBe(0); back.waits(1.2); expect(back.to(at(ROW, 0, -3))).toBe(true); expect(back.y).toBeCloseTo(HIGH, 1);
  }, 60_000);
  it('keeps whoever only walks on the landings, with the cabin there or away', () => {
    for (const [d, v] of [[ROW, 1], [TEA, -1]] as const) for (const [x, z] of [[0, v], [side.x, side.z], [-side.x, -side.z]] as const) { const him = new Him(d, 0, -v * .6), a = z === v ? Math.sin(TURN * Math.PI / 180) * v : x, b = z === v ? Math.cos(TURN * Math.PI / 180) * v : z; for (let t = 0; t < 1.5; t += M.tick) him.step(a * .6, b * .6); expect(him.y, `${d.y}, ${x}, ${z}`).toBeGreaterThan(d.y - .6); }
  }, 60_000);
  it('lets nobody leap off the landing up at the row on foot, with the cabin there or away', () => {
    const far: string[] = [], tries = (when: string): void => { for (const out of [0, 1]) for (let a = -80; a <= 80; a += 20) { const him = new Him(ROW, 0, out ? .7 : -1.2), turn = (TURN + a) * Math.PI / 180; him.leaps(Math.sin(turn), Math.cos(turn), 1.8); if (him.y < HIGH - 6) far.push(`${when}, from ${out ? 'the boards' : 'before them'}, ${a} deg: ${him.hero.pos.x.toFixed(1)}, ${him.y.toFixed(1)}, ${him.hero.pos.z.toFixed(1)}`); } };
    const up = new Him(ROW, 0, -2); goes(up, 0); up.waits(1.2); tries('there'); const down = new Him(TEA, 0, 2); goes(down, 1); down.waits(1); expect(ride().at).toBe(1); const away = new Him(ROW, 0, -9); away.waits(.2); for (let a = -60; a <= 60; a += 20) { const him = new Him(ROW, 0, -1.2), turn = (TURN + a) * Math.PI / 180; him.leaps(Math.sin(turn), Math.cos(turn), 1.4); if (him.y < HIGH - 4) far.push(`away, ${a} deg`); } expect(far).toEqual([]);
  }, 110_000);
  it('lets whoever wants to leap out over its rail', () => {
    const him = new Him(ROW, 0, -2); goes(him, 0); him.waits(1.2); him.to(at(ROW, 0, .6)); him.to(TOP); for (let t = 0; t < 40; t += M.tick) him.step(); expect(ride().at).toBe(null); expect(him.y - ride().cars[0]!.pose.y).toBeGreaterThan(-.15); him.leaps(-side.x, -side.z, 4); expect(him.y - ride().cars[0]!.pose.y).toBeLessThan(-3); expect(ride().aboard).toBe(null); expect(cam.riding).toBe(false);
  }, 60_000);
  it('belongs to Cloud Gardens, hangs clear of its rail where the riders are, and costs little', () => {
    expect(card.partOf).toBe('cloud-gardens'); expect(LINE[8]!.y).toBeLessThan((HIGH + LOW) / 2 - 10); expect(paceAt(.5)).toBeLessThan(4); expect(paceAt(0)).toBeGreaterThan(7); for (const r of RIDERS) { expect(Math.abs(r.x)).toBeLessThan(CABIN.hx - .25); expect(Math.abs(r.z)).toBeLessThan(CABIN.hz - .3); expect(Math.abs(r.x)).toBeGreaterThan(CABIN.gate + .3); }
    let n = cabin().triangles + lid().triangles; const { look } = shapes({ phone: false }); for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet]) n += s?.triangles ?? 0; expect(n).toBeLessThan(90_000);
  });
});

it('hangs nothing of the village\'s upper rows into mission 15\'s way up the cliff, and costs little', () => {
  // (its two strips before the galleries: x from, to; y from, to; z from, to)
  const ways = [[-175, -172.5, 374.5, 382, -157, -111], [-175.5, -172, 384, 388.5, -162, -100]] as const, into = ([x, y, z]: readonly [number, number, number], r: number): boolean => ways.some(([a, b, c, d, e, f]) => x + r > a && x - r < b && y + r > c && y - r < d && z + r > e && z - r < f);
  expect(LANTERNS.filter((p) => into(p, .24))).toEqual([]); for (const { at: [x, y, z], long } of LENGTHS) for (let k = 0; k <= long; k++) expect(into([x, y - k, z], .3)).toBe(false); expect(into(FLAG, 1)).toBe(false);
  const s = new Shape(); lanterns(s); expect(s.triangles).toBeLessThan(45_000); expect(moving().reduce((n, m) => n + m.shape.triangles, 0)).toBeLessThan(12_000);
});
// (he held W for the arrow while the cabin came in, stepped on to a seat and from there over the side: 24 December 2026. A leap still takes him out, see above)
it('without a leap nobody gets over the cabin\'s sides, not by the seats either', async () => {
  const { spec } = rides.rides.find((r) => r.spec.id === 'sky-cable')!, solids = [...spec.car.boxes, ...spec.car.doors].map((b) => ({ ...b, tone: 'floor' as const })), out: string[] = [];
  for (const dash of [false, true]) for (const [x, z] of [[0, 0], [0, 1.6], [0, -1.6]] as const) for (let a = 0; a < 360; a += 15) {
    const cab = new Place(await Physics.create(), { solids, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }); cab.phys.step(); cab.phys.refreshQueries();
    const h = new Climber(cab, { x, y: .1, z }, 0), pad = new CodePad(), r = a * Math.PI / 180, look = { yaw: r + Math.PI, pitch: 0 };
    for (let n = 0; n * M.tick < 2.5; n++) { pad.now += M.tick; if (n > 10) pad.world(Math.sin(r), Math.cos(r), look); if (dash && n === 14) pad.press('dodge'); h.tick(pad, look); cab.phys.step(); if (h.pos.y < -.5) { out.push(`${dash ? 'a dash' : 'a walk'} from ${x}, ${z} towards ${a} degrees`); break; } }
  }
  expect(out).toEqual([]);
}, 60_000);
