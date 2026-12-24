// The carousel yard: one gets round the carousel from both ways in, whoever stands there stands on the paving and in nothing, and the deck takes him three times round, with his real body.
import { beforeAll, describe, expect, test } from 'vitest';
import type { Extra, Game } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { card } from '../../src/districts/carousel-yard/card';
import { pinwheels } from '../../src/districts/carousel-yard/make';
import { people } from '../../src/districts/carousel-yard/people';
import { carousel } from '../../src/districts/carousel-yard/round';
import { ground, shapes } from '../../src/districts/carousel-yard/shapes';
import { HOUSES, ROUND, Y } from '../../src/districts/carousel-yard/where';
import { zone } from '../../src/districts/carousel-yard/zone';
import { hits } from '../../src/districts/lantern-yard/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const ALL = ground();
const near = (q: (typeof ALL)[number], x: number, z: number, r: number): boolean => { const t = q.rot ? 2 * Math.atan2(q.rot.y, q.rot.w) : 0, dx = x - q.x, dz = z - q.z; return Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) < q.hx + r && Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) < q.hz + r; };
const floor = (x: number, z: number): boolean => ALL.some((q) => q.tone === 'floor' && near(q, x, z, .02));
const inside = (x: number, z: number, r: number): string | undefined => { const house = Object.entries(HOUSES).find(([, h]) => hits(h, x, z, r)); if (house) return house[0]; const q = ALL.find((b) => b.tone === 'wall' && near(b, x, z, r) && b.y - b.hy < Y + 1.5 && b.y + b.hy > Y + .3); return q && `${q.x.toFixed(1)}, ${q.z.toFixed(1)}`; };
const free = (x: number, z: number, r: number, who: string): void => { expect(floor(x, z), `${who}: floor at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); expect(inside(x, z, r), `${who} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeUndefined(); };
const onFoot = (line: readonly (readonly [number, number])[], r: number, who: string): void => { line.slice(1).forEach(([bx, bz], i) => { const [ax, az] = line[i]!, n = Math.ceil(Math.hypot(bx - ax, bz - az) / .2); for (let k = 0; k <= n; k++) free(ax + (bx - ax) * k / n, az + (bz - az) * k / n, r, who); }); };

let place: Place, extra: Extra, rides: Rides; const hero = { pos: { x: 0, y: 0, z: 0 } };
beforeAll(async () => {
  place = new Place(await Physics.create(), { solids: ALL, anchors: [], updrafts: [], labels: [], spawn: { x: 20, y: Y, z: -52 } });
  rides = new Rides(place.phys, []); extra = carousel().begin({ fight: { phys: place.phys }, rides, hero, sound: () => undefined } as unknown as Game); place.phys.step(); place.phys.refreshQueries();
}, 60_000);
class Him {
  readonly pad = new CodePad(); readonly look = { yaw: 0, pitch: 0 }; readonly hero: Climber;
  constructor(x: number, z: number) { this.hero = new Climber(place, { x, y: Y + .05, z }, 0); this.waits(.3); }
  step(x = 0, z = 0): void { this.pad.now += M.tick; if (x || z) this.look.yaw = Math.atan2(x, z) + Math.PI; this.pad.world(x, z, this.look); this.hero.tick(this.pad, this.look); rides.tick(this.hero); hero.pos = this.hero.pos; extra.tick!(M.tick); place.phys.step(); place.phys.refreshQueries(); }
  waits(s: number): void { for (let t = 0; t < s; t += M.tick) this.step(); }
  to(x: number, z: number, s = 6): boolean { for (let t = 0; t < s; t += M.tick) { const a = x - this.hero.pos.x, b = z - this.hero.pos.z, d = Math.hypot(a, b); if (d < .25) return true; this.step(a / d * .6, b / d * .6); } return false; }
  get round(): number { return Math.atan2(this.hero.pos.x - ROUND.x, this.hero.pos.z - ROUND.z); }
  get off(): number { return Math.hypot(this.hero.pos.x - ROUND.x, this.hero.pos.z - ROUND.z); }
}
const ride = () => rides.rides[0]!;

describe('the carousel yard', () => {
  test('round the carousel on foot, from both ways in, and to its eastern end', () => {
    onFoot([[22.4, -62.6], [22.4, -58], [24.6, -57], [30.4, -58.6], [36, -57.2], [38, -52.6], [36, -47], [30.4, -46], [24.6, -46.4], [21.2, -50], [21.4, -56], [22.4, -58]], .3, 'the way round');
    onFoot([[9.4, -51], [18, -51.4], [21.2, -50]], .35, 'the way in from the lanterns'); onFoot([[38, -52.6], [48, -53], [50.4, -53.4]], .35, 'the eastern end'); onFoot([[38, -52.6], [47, -48.4], [51, -46.6], [54.8, -46.3]], .4, 'the way to the chess players');
  });
  test('whoever is there stands on something and in nothing, and out of the way of the deck', () => {
    for (const { id, at, role } of people.stands) { expect(Math.hypot(at.x - ROUND.x, at.z - ROUND.z), id).toBeGreaterThan(ROUND.to / Math.cos(Math.PI / 8) + .15); if (role === 'sitter') expect(floor(at.x, at.z), id).toBe(true); else if (role !== 'vendor') free(at.x, at.z, .12, id); }
    for (const { id, along } of people.rounds) onFoot(along.map((p) => [p.x, p.z] as const), .25, id);
  });
  test('his places are free, and so are those of the gang', () => { for (const [name, { at }] of Object.entries(card.spots)) free(at.x, at.z, .3, name); for (const c of zone.camps) for (const band of c.bands) for (const { at } of band) free(at.x, at.z, .3, c.id); });
  test('he steps on while it stands, is taken three times round, and steps off again', () => {
    const him = new Him(ROUND.x, ROUND.z + 7.6); for (let t = 0; t < 90 && ride().at === null; t += M.tick) him.step(); expect(ride().at).toBe(0);
    // (between two animals, to the mirrors)
    const a = 0, spot = (r: number): [number, number] => [ROUND.x + Math.sin(a) * r, ROUND.z + Math.cos(a) * r]; expect(him.to(...spot(6))).toBe(true); expect(him.to(...spot(2.6)), `he is at ${him.hero.pos.x}, ${him.hero.pos.z}`).toBe(true); expect(him.hero.pos.y).toBeGreaterThan(Y + ROUND.deck - .05);
    for (let t = 0; t < 12 && ride().at !== null; t += M.tick) him.step();
    let last = him.round, all = 0, secs = 0, slips = 0; const was = him.off; for (; secs < 90 && ride().at === null; secs += M.tick) { him.step(); all += Math.atan2(Math.sin(him.round - last), Math.cos(him.round - last)); last = him.round; slips = Math.max(slips, Math.abs(him.off - was)); }
    expect(Math.abs(all) / Math.PI / 2, `rounds in ${secs.toFixed(0)} s`).toBeGreaterThan(2.9); expect(secs).toBeLessThan(60); expect(slips).toBeLessThan(.3);
    const b = him.round; him.to(ROUND.x + Math.sin(b) * 7, ROUND.z + Math.cos(b) * 7); expect(him.off).toBeGreaterThan(5.6); expect(him.hero.pos.y).toBeLessThan(Y + .15);
  }, 60_000);
  test('who stands close beside it is not thrown about', () => { const him = new Him(ROUND.x + 5.35, ROUND.z); him.waits(30); expect(Math.abs(him.hero.pos.y - Y)).toBeLessThan(.6); });
  test('what it draws', () => {
    const { look, lamps } = shapes({ phone: false }); let n = 0, own = 0; for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet]) n += s?.triangles ?? 0; for (const q of [...carousel().movers, ...pinwheels()]) own += q.shape.triangles;
    expect(n + own, `${n} and ${own} that move, ${lamps.length} lamps`).toBeLessThan(400_000); expect(own, `${n} and ${own} that move, ${lamps.length} lamps`).toBeLessThan(60_000);
  });
});
