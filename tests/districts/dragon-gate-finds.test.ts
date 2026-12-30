import { expect, test } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { DECK, FLOOR, HOUSES, KIOSKS, NECK, PLAN, STAIR, TEMPLE, WELL } from '../../src/districts/dragon-gate/plan';
import { hooks } from '../../src/districts/dragon-gate/hooks';
import { roofStops } from '../../src/districts/dragon-gate/roofs';
import { stops } from '../../src/districts/dragon-gate/square';
import { finds } from '../../src/districts/dragon-gate/finds';
import { streetLook } from '../../src/look/street/look';
import { anchorOf } from '../../src/zone/hooks';
import { scopeAt } from '../../src/zone/laid';
import { Hands } from '../move/hands';

const flat = (tone: 'wall' | 'floor', x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, a = 0) => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, ...(a ? { rot: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } } : {}) });
const deck = (x0: number, x1: number, z0: number, z1: number) => flat('floor', x0, x1, FLOOR - 1, FLOOR, z0, z1), [X0, X1, Z0, Z1] = DECK, [wx0, wx1, wz0, wz1] = WELL, [sx0, sx1, sz0, sz1] = STAIR;
test('every find, viewpoint and landing of the square is on free floor, and he stays standing on it', async () => {
  const solids = [...stops(), ...roofStops(streetLook(PLAN, () => {}).roofs), deck(X0, wx0, Z0, Z1), deck(wx0, wx1, Z0, wz0), deck(wx0, wx1, wz1, Z1), deck(wx1, X1, sz1, Z1), deck(wx1, sx0, Z0, sz1), deck(sx1, X1, Z0, sz1), deck(sx0, sx1, Z0, sz0), ...NECK.map(([x0, x1, z0, z1, y]) => flat('floor', x0, x1, y - .4, y, z0, z1)),
    ...Object.values(HOUSES).map(([x0, x1, z0, z1, top]) => flat('wall', x0, x1, FLOOR, top, z0, z1)), ...KIOSKS.map(([x, z, t]) => flat('wall', x - 1.5, x + 1.5, FLOOR, FLOOR + 2.6, z - 1, z + 1, t * Math.PI / 180)), flat('wall', TEMPLE.x - TEMPLE.hall[0], TEMPLE.x + TEMPLE.hall[0], FLOOR, FLOOR + 5, TEMPLE.z - TEMPLE.hall[1], TEMPLE.z + TEMPLE.hall[1])];
  const place = new Place(await Physics.create(), { solids: solids as never, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: FLOOR, z: 90 } });
  // The handrail we meet alongside the opening telescope. A cut into
  // it should ring, while the flagstone at his feet stays stone.
  const lip = place.phys.cast(wx0-1,FLOOR+.9,112,1,0,0,1);
  expect(lip?.floor).toBe('metal');
  expect(lip?.t).toBeCloseTo(.83,3);
  expect(place.phys.below(wx0-1,FLOOR+.9,112,1)?.floor ?? 'stone').toBe('stone');
  for (const { id, on } of [...finds.views, ...finds.hidden, ...hooks.map((h) => ({ id: `iron ${h.id}`, on: { at: anchorOf(h, '').land, facing: 0 } }))]) { const { at, facing } = on!, h = new Hands(place, at, undefined, facing); h.run(0.6); const p = h.hero.pos; expect([id, h.hero.grounded, Math.hypot(p.x - at.x, p.z - at.z) < 0.05, Math.abs(p.y - at.y) < 0.12]).toEqual([id, true, true, true]); h.remove(); }
  // beside a viewpoint stands a telescope that looks where he will look; on the high roof's narrow edge it would be in his way
  const scopes = finds.views.map(({ id, on, from, to }) => { const s = scopeAt(place.phys, { at: on!.at, out: (from + to) / 2 }); return [id, s && Math.abs(s.y - on!.at.y) < .12]; }); expect(scopes).toEqual([['opening', true], ['south-edge', true], ['high-roof', true]]);
});
