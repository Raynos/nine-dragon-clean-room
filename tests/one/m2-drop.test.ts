// The drop on to the 6:10 (src/one/m2/drop-time.ts): whoever presses his button while it is offered comes down on a roof, not behind the train; and the seconds he is told are true.
// (At GitHub, 24 December 2026: "Drop on to the train" stood there and none had come. He climbed over the railing and fell 7 m on to the line, and from its edge 20 m more.)
import { expect, it } from 'vitest';
import { GAP } from '../../src/districts/station-road/bridge';
import { comesIn, EAST, FALLS, paceAt, under, WEST } from '../../src/one/m2/drop-time';
import { AHEAD, CityTrain, TRACK } from '../../src/rides/city-train';
import { CAR } from '../../src/rides/train';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';

it('is offered only while a roof is still under him when he comes down, and says how long it takes', async () => {
  const place = new Place(await Physics.create(), { solids: [{ tone: 'floor', x: 0, y: 200, z: 0, hx: 9, hy: 0.5, hz: 9 }], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 201, z: 0 } }), rides = new Rides(place.phys, []), hero = new Climber(place, { x: 0, y: 201, z: 0 }, 0);
  const train = new CityTrain(place.phys, rides, new Fight({ place, hero, level: 4, seed: 'drop', nav: { nearest: () => null, path: () => null, lineClear: () => false } }), 189.3 - AHEAD), at = GAP.x - 0.7; let t = 0; const seen: { t: number; on: boolean; says: number; lies: boolean }[] = [];
  for (; t < 150; t += M.tick) { if (train.x > EAST) train.stands(WEST); train.goes('east', paceAt(train.x)); rides.tick(hero); seen.push({ t, on: under(train.x, at), says: comesIn(train.x, train.v, at), lies: Math.abs(train.x - at) < AHEAD + CAR.hz }); }
  const ticks = Math.round(FALLS / M.tick), late = seen.filter((s, i) => s.on && seen[i + ticks] && !seen[i + ticks]!.lies); expect(seen.some((s) => s.on)).toBe(true); expect(late.map((s) => s.t)).toEqual([]);
  // (from the moment it has gone until it is there again: never wrong by more than three seconds)
  const gone = seen.findIndex((s, i) => i > 0 && !s.on && seen[i - 1]!.on), back = seen.findIndex((s, i) => i > gone && s.on); expect(gone).toBeGreaterThan(0); expect(back).toBeGreaterThan(gone); expect(seen[back]!.t - seen[gone]!.t).toBeLessThan(75);
  for (let i = gone; i < back; i += 30) expect(Math.abs(seen[i]!.t + seen[i]!.says - seen[back]!.t), `${seen[i]!.t.toFixed(0)} s: says ${seen[i]!.says.toFixed(1)}, takes ${(seen[back]!.t - seen[i]!.t).toFixed(1)}`).toBeLessThan(3); expect(TRACK.y).toBeLessThan(300);
}, 60_000);
