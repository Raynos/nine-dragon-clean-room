// The iron stair's outer railings (src/districts/yard-stair/plan.ts, by `railing` in src/zone/city/railing.ts): with his real body, roaming, from the steps of every flight, he runs and dodges at the railing beside
// him and stays on the stair. The railing had been six upright pieces, each as high as its lower end asks for, and at the upper end of each he stepped over it and fell up to 40 m (25 December 2026).
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { solids } from '../../src/districts/yard-stair/plan';
import { EAST, FLIGHTS, GROUND, HALF, SOUTH, WEST } from '../../src/districts/yard-stair/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

/** m: he has left the stair when he is so far below the steps he began on, and outside it */ const DEEP = 2.5, OUT = .5;
/** the city's own floor at the stair's foot */ const FLOOR: Solid = { tone: 'floor', x: -160, y: GROUND - .5, z: 230, hx: 30, hy: .5, hz: 30 };
const placeOf = async (all: Solid[]): Promise<Place> => { const place = new Place(await Physics.create(), { solids: [...all, FLOOR], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }); place.phys.step(); place.phys.refreshQueries(); return place; };
/** every start at which he gets off the stair: which flight, how far along it, how he turned, and whether he dodged */
function lost(place: Place): string[] {
  const out: string[] = [];
  for (const [n, f] of FLIGHTS.entries()) {
    const side = f.x === WEST ? -1 : 1, long = Math.abs(f.to - f.from), way = Math.sign(f.to - f.from); expect([WEST, EAST]).toContain(f.x);
    for (let s = .3; s < long - .2; s += .45) for (const turn of [0, -.6, .6]) for (const dodge of [false, true]) {
      const x = f.x - side * .2, z = f.from + way * s, y = f.y0 + (f.y1 - f.y0) * s / long, dx = side * Math.cos(turn), dz = Math.sin(turn), h = new Climber(place, { x, y: y + .1, z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(dx, dz) + Math.PI, pitch: 0 }; h.roams = true; let over: number | null = null;
      for (let t = 0, i = 0; t < 1.7; t += M.tick, i++) {
        pad.now += M.tick; if (i > 8) pad.world(dx, dz, look); if (dodge && i === 10) pad.press('dodge'); if (i === 15) pad.release('dodge'); h.tick(pad, look); place.phys.step();
        const past = (h.pos.x - f.x) * side; if (over === null && past > HALF + .1) over = h.pos.z;
        /* (out at the stair's own foot is no fall: there he passes the railing's line south of its first post) */ if (n === 0 && over !== null && over > SOUTH) break;
        if (h.pos.y < y - DEEP && past > HALF + OUT) { out.push(`flight ${n}, ${s.toFixed(2)} m along, turned ${turn}${dodge ? ', a dodge' : ''}, over it at z ${over?.toFixed(2)}`); break; }
      }
      place.phys.removeCapsule(h.cap); place.phys.step();
    }
  }
  return out;
}

it('holds him on every flight, however he runs or dodges at its outer railing', async () => { expect(lost(await placeOf(solids()))).toEqual([]); }, 300_000);
it('and without the climbing railings he falls, so the runs do reach the edge', async () => { const all = solids(), left = all.filter((b) => !b.hull); expect(left.length).toBeLessThan(all.length); expect(lost(await placeOf(left)).length).toBeGreaterThan(20); }, 300_000);
