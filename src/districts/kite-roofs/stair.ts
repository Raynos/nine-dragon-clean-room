// The folding stair from the street up to the red bridge: six flights, a landing after each, in four posts. The steps lie exactly on the city's own,
// which stay what he walks on (its pieces are only no longer drawn: `covers` on the card).
import { rail } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';

export const FLIGHTS = 6, STEPS = 15;
const DEEP = .27, WIDE = 1.35, FIRST = 395.251, RISE = (397.72 - 395.251) / (STEPS - 1), STOREY = RISE * (STEPS + 1), NORTH = -132.584, SOUTH = -128.804, WEST = 170.68, EAST = 172.12, MIDDLE = 171.4;
/** the top of a step: flight and step from 0. The even flights go up to the north on the west side, the others back on the east side */
export function stepOf(flight: number, n: number): V3 { const even = flight % 2 === 0, z = n * DEEP; return [even ? WEST : EAST, FIRST + flight * STOREY + n * RISE, even ? SOUTH - z : NORTH + z]; }
/** the middle of the landing after a flight, on top */
export const landingOf = (flight: number): V3 => [MIDDLE, FIRST + flight * STOREY + STEPS * RISE, flight % 2 ? -127.92 : -133.47];

export function stair(s: Shape, o: { wood: Paint; red: Paint; iron: Paint }): void {
  const { wood, red, iron } = o, half = WIDE / 2, top = landingOf(FLIGHTS - 1)[1];
  for (const [z, up] of [[-133.47, top - 1.7], [-127.92, top + 1.1]] as const) for (const x of [169.83, 172.97]) { s.box([x - .13, 395, z - .13], [x + .13, up, z + .13], red, { bevel: .02 }); s.box([x - .2, 395, z - .2], [x + .2, 395.35, z + .2], { scan: 'concrete-cast', tint: [1.2, 1.15, 1.05], wet: .3, grime: .6 }, { bevel: .03, skip: 'y' }); }
  for (let f = 0; f < FLIGHTS; f++) {
    const a = stepOf(f, 0), b = stepOf(f, STEPS - 1), way = Math.sign(b[2] - a[2]), x = a[0], [, y, z] = landingOf(f);
    for (let n = 0; n < STEPS; n++) { const [, h, m] = stepOf(f, n); s.box([x - half, h - .05, m - DEEP / 2 - .015], [x + half, h, m + DEEP / 2 + .015], wood, { bevel: .012 }); }
    // the two beams the steps lie on, and a rail over each
    for (const e of [-1, 1]) {
      const q = x + e * (half - .03), low: V3 = [q, a[1] - .16, a[2] - way * .2], high: V3 = [q, b[1] - .02, b[2] + way * .25]; s.tube([low, high], .075, red, 6, true);
      rail(s, [[q, a[1], a[2]], [q, b[1], b[2]]], { high: 1, every: 1.4, paint: iron });
    }
    s.box([MIDDLE - 1.4, y - .12, z - .75], [MIDDLE + 1.4, y, z + .75], wood, { bevel: .015 }); s.box([MIDDLE - 1.45, y - .28, z - .78], [MIDDLE + 1.45, y - .12, z + .78], red, { bevel: .02 });
    // round the landing, but not where one comes and goes; the last one leads on to the bridge
    const out = z + way * .69, back = z - way * .69, w = MIDDLE - 1.34, e = MIDDLE + 1.34;
    if (f < FLIGHTS - 1) rail(s, [[w, y, back], [w, y, out], [e, y, out], [e, y, back]], { high: 1.1, every: 1.3, paint: iron });
    else { rail(s, [[MIDDLE - .1, y, back], [w, y, back], [w, y, out], [170.5, y, out], [170.62, y, -125.6]], { high: 1.1, every: 1.2, paint: iron }); rail(s, [[e, y, back], [e, y, out], [172.3, y, out], [172.18, y, -125.6]], { high: 1.1, every: 1.2, paint: iron }); s.box([170.55, y - .16, -127.32], [172.25, y + .02, -125.52], wood, { bevel: .015 }); }
    // a paper lamp under every second landing, over the steps of the next flight
    if (f % 2 === 0) { s.tube([[MIDDLE, y - .28, z], [MIDDLE, y - .5, z]], .012, iron, 4); s.box([MIDDLE - .14, y - .86, z - .14], [MIDDLE + .14, y - .5, z + .14], { scan: 'plain', tint: [1, .7, .4], glow: .5 }, { bevel: .06 }); s.lamp({ at: [MIDDLE, y - .95, z], colour: [1, .7, .42], power: 20, reach: 7, kind: 'lamp' }); }
  }
}
