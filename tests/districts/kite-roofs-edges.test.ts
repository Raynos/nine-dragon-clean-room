// Nobody is lost over an edge of the Kite Roofs: tried with the real body, running, without a leap, with one and with two, the umbrella shut, at every metre
// of the street's lip and its ends, the net's own rim, the red bridge, and every roof. He may fall, for that is the place; but into a net or onto a floor.
// With KITE_CITY=<the city's file, .city.gz>, for without the real towers there is nothing on the other side.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import places from '../../pages/city/places.json';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { card } from '../../src/districts/kite-roofs/card';
import { HIGH, NETS, NEXT, RING, rimsOf, softsOf, solidsOf } from '../../src/districts/kite-roofs/solid';
import { bodies } from '../../src/districts/kite-roofs/things';
import { BRIDGE, ENGINE, HALF, HOUSES, NET, STREET, middle } from '../../src/districts/kite-roofs/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { RockLand } from '../../src/page/rock';
import { Edge } from '../../src/zone/city/edge';
import { undress } from '../../src/zone/city/undress';

type Out = readonly [x: number, z: number];
interface Try { what: string; x: number; y: number; z: number; out: Out }
const WEST: Out = [-1, 0], EAST: Out = [1, 0], NORTH: Out = [0, -1], SOUTH: Out = [0, 1], BACK = 2.6;
const range = (a: number, b: number, by = 1): number[] => Array.from({ length: Math.max(1, Math.floor((b - a) / by) + 1) }, (_, i) => a + i * by);
/** the four sides of a flat floor, from so far inside each */
const sides = (what: string, x0: number, x1: number, y: number, z0: number, z1: number, by = 1.5): Try[] => { const b = Math.min(BACK, (x1 - x0) / 2), c = Math.min(BACK, (z1 - z0) / 2); return [
  ...range(z0 + .5, z1 - .5, by).flatMap((z) => [{ what, x: x0 + b, y, z, out: WEST }, { what, x: x1 - b, y, z, out: EAST }]), ...range(x0 + .5, x1 - .5, by).flatMap((x) => [{ what, x, y, z: z0 + c, out: NORTH }, { what, x, y, z: z1 - c, out: SOUTH }]) ]; };
const TRIES: readonly Try[] = [
  ...range(-177.5, -99.5).map((z) => ({ what: 'lip', x: middle(z) - HALF + BACK, y: STREET, z, out: WEST })),
  ...[-2.5, -1, .5, 2].flatMap((o) => [{ what: 'north end', x: middle(-175) + o, y: STREET, z: -175, out: NORTH }, { what: 'south end', x: middle(-101) + o, y: STREET, z: -101, out: SOUTH }]),
  ...NETS.flatMap((n, i) => sides(`net ${i}`, n.x0, n.x1, NET, n.z0, n.z1, 2)),
  ...RING.flatMap((n, i) => sides(`high net ${i}`, n.x0, n.x1, HIGH, n.z0, n.z1, 2)),
  ...range(168, 204).flatMap((x) => [{ what: 'bridge', x, y: BRIDGE.top, z: BRIDGE.z, out: NORTH }, { what: 'bridge', x, y: BRIDGE.top, z: BRIDGE.z, out: SOUTH }]),
  // the roof of a house below the street's south end, onto which one may leap from the lip. It has no railing: from there the border of what is open brings him back
  ...sides('terrace', 161, 171, 394, -111.5, -101, 2),
  ...HOUSES.flatMap((h) => sides(h.id, h.x - h.hx, h.x + h.hx, h.top, h.z - h.hz, h.z + h.hz)), ...sides('engine', ENGINE.x - 4.4, ENGINE.x + 4.4, ENGINE.deck, ENGINE.z - 4.4, ENGINE.z + 4.4),
];
describe.runIf(process.env.KITE_CITY)('the edges of the Kite Roofs', () => {
  it('lose nobody, however he leaps', async () => {
    const file = JSON.parse(gunzipSync(readFileSync(process.env.KITE_CITY!)).toString()) as Packed; undress(file);
    const city = builtCity(file, places as never).geo.solids.filter((b: Solid) => b.x > 125 && b.x < 235 && b.z > -262 && b.z < -60 && b.y + b.hy > 300);
    // the rock, as the same triangles that the page draws
    const { land } = file.city, verts: number[] = [], idx: number[] = []; new RockLand(land.rock, land.rooms).mesh((t) => { if (t.some(([x, , z]) => x! > 135 && x! < 230 && z! > -215 && z! < -70)) for (const v of t) { idx.push(idx.length); verts.push(...v); } });
    const place = new Place(await Physics.create(), { solids: [...city, ...solidsOf(), ...bodies(), ...rimsOf()], anchors: [], updrafts: [], labels: [], spawn: { x: 171, y: STREET, z: -157 } }); place.phys.addStatic([], { verts, idx }); place.phys.step(); place.phys.refreshQueries();
    const lost: string[] = [], hurt = new Map<string, number>(); let runs = 0, fetched = 0;
    for (const { what, x, y, z, out } of TRIES) for (const leaps of [0, 1, 2]) {
      runs++; const h = new Climber(place, { x, y: y + .1, z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(out[0], out[1]) + Math.PI, pitch: 0 }; h.catches.add('kite-roofs', softsOf()); place.phys.refreshQueries();
      const border = what === 'terrace' ? new Edge([{ ...card, open: true }]) : null; let back = false;
      let n = 0, still = 0; for (let t = 0; t < 7 && still < .5; t += M.tick, n++) {
        pad.now += M.tick; if (t > .1 && t < 2.2) pad.world(out[0], out[1], look); else pad.world(0, 0, look); if (leaps && (n === 44 || (leaps > 1 && n === 66))) pad.press('jump'); else if (n % 5 === 0) pad.release('jump');
        h.tick(pad, look); place.phys.step(); if (border?.tick(h, M.tick)) { back = true; break; } if (h.dead || h.pos.y < NET - (border ? 20 : 2.4)) break; still = t > 2.3 && h.grounded ? still + M.tick : 0;
      }
      if (back) fetched++; else if (h.dead || h.pos.y < NET - 2.4) lost.push(`${what} ${x.toFixed(1)} ${z.toFixed(1)} to ${out} with ${leaps}: ${h.dead ? 'dead ' : ''}${h.pos.x.toFixed(1)} ${h.pos.y.toFixed(1)} ${h.pos.z.toFixed(1)}`); else if (h.vital.hp < h.vital.max) hurt.set(what, Math.max(hurt.get(what) ?? 0, 1 - h.vital.hp / h.vital.max));
      h.catches.drop('kite-roofs');
    }
    console.log(runs, 'runs, lost', lost.length, 'fetched back by the border', fetched, 'hurt at most', JSON.stringify([...hurt].map(([k, v]) => `${k} ${v.toFixed(2)}`)));
    expect(lost).toEqual([]);
  }, 900_000);
});
it('nothing unseen stands between the roof of the engine house and the next roof, where the ridge begins', () => {
  for (const r of rimsOf()) for (let x = NEXT[0] + .4; x < NEXT[1] - .3; x += .5) for (let z = -178.5; z > -186; z -= .5) for (const y of [421, 424, 428]) expect([x, z, Math.abs(x - r.x) < (Math.abs(r.rot!.y) > .5 && Math.abs(r.rot!.y) < .9 ? .35 : r.hx) && Math.abs(z - r.z) < (Math.abs(r.rot!.y) > .5 && Math.abs(r.rot!.y) < .9 ? r.hx : .35) && Math.abs(y - r.y) < r.hy]).toEqual([x, z, false]);
});
