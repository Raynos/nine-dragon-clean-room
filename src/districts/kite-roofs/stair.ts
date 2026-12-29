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

/** He can ride down the sloping side rail in a dodge, high enough to clear
 * the low rail ahead. Tie the backs of the turns together one bar higher.
 * There isn't one on the final landing, where he goes out to the bridge. */
export const crossbars = Array.from({ length: FLIGHTS - 1 }, (_, i) => {
  const [x, y, z] = landingOf(i), back = z + (i % 2 ? .69 : -.69);
  return { x0: x - 1.34, x1: x + 1.34, y0: y + 1.78, y1: y + 1.94, z0: back - .06, z1: back + .06 };
});

export function stair(s: Shape, o: { wood: Paint; red: Paint; iron: Paint }): void {
  const { wood, red, iron } = o, half = WIDE / 2, top = landingOf(FLIGHTS - 1)[1];
  for (const { x0, x1, y0, y1, z0, z1 } of crossbars) {
    s.box([x0, y0, z0], [x1, y1, z1], red, { bevel: .012 });
    for (const x of [x0 + .04, x1 - .04]) {
      const z = (z0 + z1) / 2;
      s.tube([[x, y0 - .69, z], [x, y0 + .02, z]], .04, iron, 6);
      s.box([x - .044, y0 - .014, z0 - .006], [x + .044, y0 + .055, z1 + .006], iron);
    }
  }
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
/** The end of the stair up the cliff: two flights and three landings, on the city's own again */
export const CLIFF = [{ x: 165.453, first: [389.778, -131.151], last: [392.159, -127.371] }, { x: 167.029, first: [392.499, -127.371], last: [394.88, -131.151] }] as const;
export function climb(s: Shape, { wood, red, iron }: { wood: Paint; red: Paint; iron: Paint }): void {
  const half = 1.15 / 2, floor = (x0: number, x1: number, top: number, z: number): void => { s.box([x0, top - .1, z - .75], [x1, top, z + .75], wood, { bevel: .015 }); s.box([x0 + .03, top - .33, z - .72], [x1 - .03, top - .1, z + .72], red, { bevel: .02 }); };
  floor(164.83, 169.53, 389.61, -132.036); floor(164.83, 171.13, 392.33, -126.486); floor(165.15, 171.25, 395.055, -132.036);
  for (const { x, first, last } of CLIFF) {
    const way = Math.sign(last[1] - first[1]); for (let n = 0; n < STEPS; n++) { const k = n / (STEPS - 1), y = first[0] + (last[0] - first[0]) * k, z = first[1] + (last[1] - first[1]) * k; s.box([x - half, y - .05, z - .15], [x + half, y, z + .15], wood, { bevel: .012 }); }
    for (const e of [-1, 1]) { const q = x + e * (half - .03); s.tube([[q, first[0] - .16, first[1] - way * .2], [q, last[0] - .02, last[1] + way * .25]], .07, red, 6, true); rail(s, [[q, first[0], first[1]], [q, last[0], last[1]]], { high: 1, every: 1.4, paint: iron }); }
  }
  rail(s, [[169.4, 392.33, -127.15], [171, 392.33, -127.15]], { high: 1.05, every: .8, paint: iron }); rail(s, [[165.2, 392.33, -125.8], [171, 392.33, -125.8]], { high: 1.05, every: 1.4, paint: iron }); rail(s, [[164.9, 392.33, -127.1], [164.9, 392.33, -125.8]], { high: 1.05, every: 1.2, paint: iron });
  rail(s, [[166.2, 395.06, -131.35], [165.25, 395.06, -131.35], [165.25, 395.06, -132.72], [169, 395.06, -132.72]], { high: 1.05, every: 1.3, paint: iron }); rail(s, [[167.75, 395.06, -131.35], [169, 395.06, -131.35]], { high: 1.05, every: 1.2, paint: iron });
}
