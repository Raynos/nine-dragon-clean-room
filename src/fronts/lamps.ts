// Where a front gives light, as a plain list: open shops, open doors, the lamp over a door, lit windows. Nothing is lit here; src/look/light takes what it wants of it.
//
//   lampsOf(all, cell)     all: a CityFronts (plain.ts). The same lamps in the same order every time
//
// `at`, `colour`, `power` and `reach` are what light.ts calls a Source. `out` points from the wall into the street. `wide` and `high`: the lit opening, for a light with a size; a lamp has none.
import type { CellId } from '../core/space';
import { doorPlan } from '../look/doors/doors';
import { SELLS } from '../look/doors/fronts';
import type { V3 } from '../look/parts/shape';
import { inCity, jointOf, type Bay, type Front } from './form';
import type { CityFronts } from './plain';

export interface FrontLamp {
  /** the front's name, column and height of the bay, and what it is: the same on every visit */ id: string;
  is: 'shop' | 'open door' | 'over a door' | 'window' | 'sign box';
  at: V3; colour: V3; /** as the street kit counts it: a shop 26, a lantern 22 */ power: number; /** m */ reach: number;
  out: V3; /** the side it shines on: the street before the wall, or that and its room */ side: 'street' | 'both'; wide: number; high: number;
  /** a floor runs before it */ floor: boolean;
}
function ofBay(f: Front, b: Bay, out: V3): FrontLamp | null {
  const q = b.fill, [x, y] = jointOf(b), wide = b.hole?.wide ?? b.wide * .8, high = b.hole?.high ?? b.high * .5;
  const lamp = (is: FrontLamp['is'], up: number, z: number, colour: V3, power: number, reach: number, side: FrontLamp['side'], size = true): FrontLamp => ({ id: `${f.id} ${b.col} ${b.y.toFixed(2)} ${is}`, is, at: inCity(f, [x, y + up, z]), colour, power, reach, out, side, wide: size ? wide : 0, high: size ? high : 0, floor: !!b.walk });
  if (q.is === 'shop') return lamp('shop', high - .3, -.6, [...SELLS[q.trade].light], 26, 6.5, 'both');
  if (q.is === 'door') {
    const open = !!(q.home || q.to), light: V3 = [...doorPlan(b.seed, open).light]; if (!open && !(q.lit > 0)) return null;
    return open ? lamp('open door', high - .3, -.6, light, 20, 5, 'both') : lamp('over a door', high + .06, .35, light, 22 * q.lit, 4.5, 'street', false);
  }
  if (q.is === 'shutter') { const sign = b.hung.find((h) => h.is === 'board' && h.lit); return sign ? lamp('sign box', sign.y + sign.high / 2, .3, [...SELLS[sign.trade ?? 'tea'].colour], 9, 4, 'street', false) : null; }
  // (shop glass on a walk lights the paving before it)
  if (q.is === 'window' && b.walk && q.behind.lit > 0) return lamp('window', high / 2, .1, [...q.behind.hue], 16 * q.behind.lit, 5, 'street');
  // (what a curtain leaves of a window's light)
  if ((q.is === 'window' || q.is === 'balcony' || q.is === 'box') && q.behind.lit > 0) return lamp('window', (q.is === 'box' ? 1.4 : high / 2), q.is === 'box' ? q.out + .1 : .1, [...q.behind.hue], 6 * q.behind.lit * (1 - .6 * q.behind.curtain), 3, 'street');
  return null;
}
export const lampsOf = (all: Pick<CityFronts, 'in'>, cell: CellId): FrontLamp[] => all.in(cell).flatMap((f) => { const t = f.turn * Math.PI / 180, out: V3 = [Math.sin(t), 0, Math.cos(t)]; return f.bays.flatMap((b) => ofBay(f, b, out) ?? []); });
