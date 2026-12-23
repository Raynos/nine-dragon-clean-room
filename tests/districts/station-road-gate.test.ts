// The gate in the footbridge over the track (D24): nobody gets through or over it, unless mission 2 opens it, and then it shuts again.
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { BRIDGE, bridgeSolids, GAP } from '../../src/districts/station-road/bridge';
import { gateSolids, opens } from '../../src/districts/station-road/gate';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

it('holds whoever runs or leaps at it, and lets him through only while it is open', async () => {
  const place = new Place(await Physics.create(), { solids: [...bridgeSolids(), ...gateSolids()], anchors: [], updrafts: [], labels: [], spawn: { x: BRIDGE.x, y: BRIDGE.deck, z: GAP.z } }); place.phys.step(); place.phys.refreshQueries();
  /** how far under the planks he comes, running at the gap: without a leap, with one, with two */
  const falls = (leaps: number): number => {
    const h = new Climber(place, { x: BRIDGE.x + .3, y: BRIDGE.deck + .05, z: GAP.z }, -Math.PI / 2), pad = new CodePad(), look = { yaw: Math.PI / 2, pitch: 0 };
    for (let n = 0; n < 150; n++) { pad.now += M.tick; if (n > 10) pad.world(-1, 0, look); if ((leaps > 0 && n % 60 === 16) || (leaps > 1 && n % 60 === 34)) pad.press('jump'); else if (n % 5 === 0) pad.release('jump'); h.tick(pad, look); place.phys.step(); if (h.pos.y < BRIDGE.deck - 2) break; }
    return BRIDGE.deck - h.pos.y;
  };
  for (const n of [0, 1, 2]) expect(falls(n), `shut, ${n} leaps`).toBeLessThan(.2);
  const shut = opens(place.phys); place.phys.step(); expect(falls(1), 'open').toBeGreaterThan(1.9);
  shut(); place.phys.step(); for (const n of [0, 2]) expect(falls(n), `shut again, ${n} leaps`).toBeLessThan(.2);
}, 60_000);
