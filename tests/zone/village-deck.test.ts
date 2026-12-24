// The page shuts what stands about in a district in the floors as well, with room for a man round it (city/edge.ts, shuts). On the upper deck of the Hanging Village the kitchen's counter took the last row of
// floor beside it: for the arrow the deck ended there, and in missions 15 and 20 it sent him from the gate back over Goodnight Bridge until the time was up (24 December 2026).
import { expect, it } from 'vitest';
import { shapes } from '../../src/districts/hanging-village/shapes';
import { shuts } from '../../src/zone/city/edge';
import { all, spot } from './follows';

it('with everything that stands there the upper deck leads on from the gate at the bridge to the topmost gallery and to the stop', () => {
  for (const q of shapes({ phone: false }).ground.solids) if (!q.edge && q.tone !== 'floor') { const { min, max, on } = shuts(q); all.close(min, max, '', on); }
  const gate = all.nearest({ x: -178, y: 339.7, z: -88.5 }, 1)!; for (const [name, to] of Object.entries({ gallery: { x: -175.6, y: 362.55, z: -154.2 }, stop: spot('hanging-village', 'stop') })) { const way = all.path(gate, all.nearest(to, 4)!); expect(way?.length ?? 0, name).toBeGreaterThan(0); }
}, 60_000);
