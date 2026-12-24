// The dark stair of Sparrow Town with the real body, on its own solids and the city's slab: he walks up the steps, along both rows of beams over them, and
// no leap takes him out between the cloths or over the boarded end. (Its north end, where the city's stairs come in, isn't here: tools/zone/rails.mjs tries it.)
import { beforeAll, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { shapes } from '../../src/districts/sparrow-town-below/shapes';
import { BEAMS, FLOOR, FROM, ROWS, TO, rise, spot } from '../../src/districts/sparrow-town-below/where';
import { HALF, LEAN, LONG } from '../../src/districts/sparrow-town/where';
import { zone } from '../../src/districts/sparrow-town-below/zone';
import type { Camp } from '../../src/zone/grounds';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const RAD = Math.PI / 180, SOUTH = LEAN * RAD, OUT = (LEAN - 90) * RAD;
const [mx, , mz] = spot(LONG / 2, 0), slab: Solid = { tone: 'floor', x: mx, y: FLOOR - .3, z: mz, hx: HALF, hy: .3, hz: LONG / 2, rot: { x: 0, y: Math.sin(SOUTH / 2), z: 0, w: Math.cos(SOUTH / 2) } };
let place: Place;
beforeAll(async () => { place = new Place(await Physics.create(), { solids: [slab, ...shapes({ phone: false }).ground.solids], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }); place.phys.step(); place.phys.refreshQueries(); });
/** he goes that way for so many seconds; leaps when told to. Where he is then, in the street's metres, and the lowest he was */
function goes(s: number, q: number, up: number, way: number, time: number, leaps: boolean): { s: number; q: number; up: number; low: number } {
  const [x, y, z] = spot(s, q, up), h = new Climber(place, { x, y: y + .05, z }, way), pad = new CodePad(), look = { yaw: way + Math.PI, pitch: 0 }; h.roams = true; /* (as in the city: nothing unseen holds him) */ let low = Infinity;
  for (let t = 0, n = 0; t < time; t += M.tick, n++) { pad.now += M.tick; if (n > 10) pad.world(Math.sin(way), Math.cos(way), look); if (leaps && (n % 60 === 16 || n % 60 === 34)) pad.press('jump'); else if (n % 5 === 0) pad.release('jump'); h.tick(pad, look); place.phys.step(); low = Math.min(low, h.pos.y - FLOOR); }
  const [ox, , oz] = spot(0, 0), dx = h.pos.x - ox, dz = h.pos.z - oz; return { s: dx * Math.sin(SOUTH) + dz * Math.cos(SOUTH), q: dx * Math.sin(OUT) + dz * Math.cos(OUT), up: h.pos.y - FLOOR, low };
}
it('he walks up all the steps', () => { const e = goes(FROM - 4, 0, 0, SOUTH, 14, false); expect(e.s, JSON.stringify(e)).toBeGreaterThan(TO); expect(e.up).toBeGreaterThan(rise(TO) - .2); });
it('along both rows of beams, over the steps, from one end to the other', () => { for (const q of ROWS) { const e = goes(FROM, q, rise(FROM) + BEAMS + .1, SOUTH, 3.5, false); expect(e.s, `${q}: ${JSON.stringify(e)}`).toBeGreaterThan(FROM + 8); expect(e.low, `${q}: ${JSON.stringify(e)}`).toBeGreaterThan(rise(FROM) + BEAMS - .3); } });
it('he gets up to the beams over the crates, by jumping', () => {
  const [x, y, z] = spot(2.6, -1.7), h = new Climber(place, { x, y: y + .05, z }, SOUTH), pad = new CodePad(), look = { yaw: SOUTH + Math.PI, pitch: 0 }; let high = 0;
  for (let n = 0; n < 60 * 8 && high < BEAMS - .1; n++) { pad.now += M.tick; if (n > 10) pad.world(Math.sin(SOUTH), Math.cos(SOUTH), look); if (n % 50 === 20) pad.press('jump'); else if (n % 5 === 0) pad.release('jump'); h.tick(pad, look); place.phys.step(); high = Math.max(high, h.pos.y - FLOOR); }
  expect(high, JSON.stringify(h.pos)).toBeGreaterThan(BEAMS - .1);
});
it('no run takes him out through the cloths, from the steps or from the beams', () => {
  const out: string[] = []; for (let s = 5; s < LONG - 1; s += 3) for (const up of [rise(s), ...(s > FROM && s < TO ? [rise(s) + BEAMS + .1] : [])]) for (const aslant of s < 17 ? [0, 35] : /* (north of the first cloth the city's stairs come in) */ [-35, 0, 35]) { const e = goes(s, up > rise(s) ? 1.1 : -.4, up + .1, OUT + aslant * RAD, 2.4, false); if (e.q > HALF || e.low < -.5) out.push(`s ${s}, up ${up.toFixed(1)}, ${aslant}: ${JSON.stringify(e)}`); }
  const e = goes(LONG - 6, 0, rise(LONG) + .1, SOUTH, 3, true); if (e.s > LONG || e.low < 0) out.push(`the end: ${JSON.stringify(e)}`);
  expect(out, out.join('\n')).toEqual([]);
}, 170_000);
it('whoever comes in on foot finds both gangs there: none stands within 25 m of the way in, where they would not appear before his eyes', () => {
  const [x, y, z] = spot(-.6, 0); for (const c of zone.camps) for (const p of [c.mark, ...c.bands.flat().map((f) => f.at)]) expect(Math.hypot(p.x - x, p.y - y, p.z - z), c.id).toBeGreaterThan(27);
});
it('gang and patrol stand on the steps, clear of all that is solid, and never within 7 m of each other', () => {
  const clear = (p: { x: number; y: number; z: number }): number => Math.min(...Array.from({ length: 12 }, (_, i) => place.phys.cast(p.x, p.y + .9, p.z, Math.sin(i * Math.PI / 6), 0, Math.cos(i * Math.PI / 6), 3)?.t ?? 3));
  const down = (p: { x: number; y: number; z: number }): number => place.phys.cast(p.x, p.y + 1, p.z, 0, -1, 0, 3)?.t ?? 9, [patrol, night] = zone.camps as [Camp, Camp], ways = Array.from({ length: 21 }, (_, i) => i / 20);
  for (const c of zone.camps) for (const f of c.bands.flat()) { expect(clear(f.at), c.id).toBeGreaterThan(.5); expect(Math.abs(down(f.at) - 1), c.id).toBeLessThan(.12); }
  const { by } = patrol.walks!; for (const f of patrol.bands.flat()) for (const k of ways) { const p = { x: f.at.x + by.x * k, y: f.at.y + by.y * k, z: f.at.z + by.z * k }; expect(clear(p)).toBeGreaterThan(.4); expect(Math.abs(down(p) - 1)).toBeLessThan(.3); for (const o of night.bands.flat()) expect(Math.hypot(o.at.x - p.x, o.at.z - p.z)).toBeGreaterThan(7); }
  for (const { id, on } of zone.finds!.hidden) expect(Math.abs(down(on!.at) - 1), id).toBeLessThan(.15);
});
