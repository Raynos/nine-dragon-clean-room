// Windows of homes, for whoever draws a wall of their own: glass in the colour of its lamp and what hangs on it (balconies, cages, small roofs, coolers). Into any `Shape`, on any wall:
//
//   wallWith(s, [-w, 0, w, high], holes.map((q) => q.hole), paint); homes(s, holes, { seed, wide: 2 * w, out: .7 });
//
// Not looked at from everywhere yet. It draws no wall, no lamp and nothing solid.
import { hash2 } from '../core/rng';
import { airBox, cage, homeBalcony, leanTo } from '../look/doors/hanging';
import { NETTED, ROOMS } from '../look/parts/panes';
import { window, type Hole } from '../look/parts/parts';
import type { Shape } from '../look/parts/shape';
import { HOME_LIGHT, homeLit, quiet } from '../look/street/tones';
import { aside } from './small';

type RGB = readonly [number, number, number];
export { quiet };
/** a pane of the street kit, in its lamp's colour and no brighter than the windows across the way */
function glass(s: Shape, o: Parameters<typeof window>[1], hue: RGB): void { const from = s.panes.length; window(s, o); for (let i = from; i < s.panes.length; i++) s.panes[i] = { ...s.panes[i]!, room: s.panes[i]!.room + NETTED, colour: hue }; }

/** Windows of homes in holes of a wall that is drawn already (wallWith), each with what hangs on it: a balcony, a cage, a little roof, a cooler. Into any `Shape`, on any wall: x along it from its middle, y up, z out of it.
 *  `i`: the window's number in its house, all its dice come out of that and `seed`. `bare`: only glass and frame. `out`: m that things may stand out, 0 for nothing at all */
export function homes(s: Shape, all: readonly { hole: Hole; i: number; bare?: boolean }[], o: { seed: number; /** m, the wall's: nothing hangs past it */ wide: number; out: number; /** how many windows have a balcony, 0 to 1 */ balconies?: number; /** m: what hangs higher than that has its simple form, a fifth of the triangles */ simple?: number; /** m: nothing hangs lower than that: the upper edge of a roof over the shop */ foot?: number }): void {
  const { seed, out } = o, w = o.wide / 2, r = (k: number): number => hash2(seed + 700, k), rooms = Object.values(ROOMS), some = r(5) < .3 ? .4 : .68;
  for (const { hole: [x0, y0, x1, y1], i, bare } of all) {
    const lit = r(i + 40) < some ? homeLit(r(i + 50)) : 0, hue = HOME_LIGHT[Math.floor(r(i + 45) * HOME_LIGHT.length)]!, W = x1 - x0, H = y1 - y0, c = (x0 + x1) / 2; glass(s, { at: [x0, y0], wide: W, tall: H, lit, room: rooms[Math.floor(r(i + 60) * 4)]! }, hue); if (bare || !out) continue;
    // (a cage or a balcony, not both)
    const far = y0 > (o.simple ?? 6), k = r(i + 70), room = 2 * Math.min(w - c, c + w); const foot = o.foot ?? -1e9; if (r(i + 90) < (o.balconies ?? .2) && y0 - .9 > foot) s.at([c, y0 - .72, .01], 0, () => homeBalcony(s, { seed: seed * 31 + i, wide: Math.min(room, W + .5), out, low: true, far }));
    else if (k < .34) s.at([c, y0 - .06, 0], 0, () => cage(s, { seed: seed * 31 + i, wide: W + .1, tall: H + .1, far, small: aside(s) }));
    else if (k > .72) s.at([c, y1 + .05, 0], 0, () => leanTo(s, { seed: seed * 31 + i, wide: Math.min(room, W + .3), out: Math.min(out, .5), far }));
    if (r(i + 80) < .26 && y0 - 2.1 > foot) s.at([Math.min(w - .5, x1 + .1), y0 - .62, 0], 0, () => airBox(s, { seed: seed * 17 + i, far }));
  }
}
