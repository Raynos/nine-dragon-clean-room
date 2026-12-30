// The page shuts what stands about in a district in the floors as well, with room for a man round it (city/edge.ts, shuts). On the upper deck of the Hanging Village the kitchen's counter took the last row of
// floor beside it: for the arrow the deck ended there, and in missions 15 and 20 it sent him from the gate back over Goodnight Bridge until the time was up (24 December 2026).
import { expect, it } from 'vitest';
import { shapes } from '../../src/districts/hanging-village/shapes';
import { shuts } from '../../src/zone/city/edge';
import { all, spot } from './follows';
import { streetWay } from './street-way';

it('with everything that stands there the upper deck leads on from the gate at the bridge to the topmost gallery and to the stop', () => {
  for (const q of shapes({ phone: false }).ground.solids) if (!q.edge && q.tone !== 'floor') { const { min, max, on, core } = shuts(q); all.close(min, max, '', on, core); }
  const gate = all.nearest({ x: -178, y: 339.7, z: -88.5 }, 1)!;
  for (const [name, to] of Object.entries({ gallery: { x: -175.6, y: 362.55, z: -154.2 }, stop: spot('hanging-village', 'stop') })) {
    const landing = all.nearest(to, 4)!;
    expect(streetWay(all, gate, landing)?.length ?? 0, name).toBeGreaterThan(0);
    expect(streetWay(all, landing, gate)?.length ?? 0, name + ' on the way back').toBeGreaterThan(0);
  }
}, 60_000);
it('a thing a few centimetres too near makes a row of floor narrow, and not shut; the way goes there only for want of a better one, and between two such things nowhere', () => {
  // (the counter as it stood that morning, 8 cm further out)
  const counter = { tone: 'wall' as const, x: -175.13, y: 340.2, z: -121.2, hx: .35, hy: .47, hz: 1.16 }, close = (q: typeof counter, by: string): void => { const { min, max, on, core } = shuts(q); all.close(min, max, by, on, core); };
  const from = all.nearest({ x: -174.5, y: 339.65, z: -118.5 }, .6)!, to = all.nearest({ x: -174.5, y: 339.65, z: -123.5 }, .6)!; close(counter, 'near'); const through = all.path(from, to); expect(through?.length).toBeGreaterThan(0); expect(through!.length).toBeLessThan(6); expect(all.lineClear(from, to)).toBe(false);
  close({ ...counter, x: -174.5 + .25 + .35 }, 'over'); const round = all.path(from, to); expect(round === null || round.length > 6).toBe(true); all.open('near'); all.open('over'); expect(all.lineClear(from, to)).toBe(true);
});
