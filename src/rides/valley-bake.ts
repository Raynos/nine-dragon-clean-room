// Only for tools/look/bake-valley.mjs and its test: the valley's houses and the town on its slopes, dressed with the tower kit and packed for the graphics chip. No page loads this.
// Two lists, for a light in every fifth window everywhere looks strewn: whole houses are awake and whole houses asleep, quarter by quarter.
import { Shape } from '../look/parts/shape';
import { clothe, HOMES, type P3, type Piece, PLAIN } from '../look/towers/clothe';
import { pack } from '../look/towers/mesh';
import { awake, shaded } from '../look/towers/shade';
import { joined } from '../look/towers/shipped';
import { downhill, LINE, powered } from './line';
import { across, SUN } from './scenery';
import { CAR } from './train';
import { cliffs, valleyBlocks } from './train-valley';
import real from './valley-real.json';
import { lifeOnDecks, town } from './valley-town';

/** the points his eye goes past */
export const PAST: readonly P3[] = Array.from({ length: 28 }, (_, i) => [LINE.flats + 2 + i * 11.2, LINE.high + 3, 0] as const);
/** The model's round towers and tall piers are bare slabs of concrete; people live in all of it. (Not the railway's own piers, nor steel) */
function lived(b: Piece): Piece {
  const wide = Math.max(b.hx, b.hz), [red, green] = b.hue ?? [0, 0]; if (b.kind !== PLAIN || b.hy < 3.5 || wide < 1.3 || wide > 16 || Math.abs(b.z) < 9 || red > green * 1.45) return b;
  return { ...b, kind: HOMES, hx: Math.max(b.hx, 1.65), hz: Math.max(b.hz, 1.65) };
}
/** a deck somebody could walk on, near enough to be looked at */
const deck = (b: Piece): boolean => { const long = Math.max(b.hx, b.hz); return b.kind === PLAIN && b.hy < 1 && Math.min(b.hx, b.hz) > 0.9 && long > 4 && long < 40 && Math.abs(b.z) < 85 && b.y > 150; };
const { step, n, x0, z0, heights } = real.ground, rock = (x: number, y: number, z: number): boolean => { const i = Math.round((x - x0) / step), j = Math.round((z - z0) / step); return i >= 0 && j >= 0 && i < n && j < n && heights[j * n + i] > y; };
/** so many boxes in one draw: some four of each list, and half of them behind him */
const GROUP = 10000;
export function bake() {
  const own = valleyBlocks().filter((b) => !b.slope).map((b) => lived(b as Piece)), y = LINE.high - CAR.rails, houses = [...own, ...lifeOnDecks(own.filter(deck)), ...town(real.ground, own, cliffs(new Shape(), { west: y, east: y }))];
  const all = [...houses, ...clothe(houses, PAST, { near: 40, reach: 125, clear: 7.5, under: 5, over: 12, down: 130, up: 95, long: 6, seed: 'valley' })];
  // (what stands across the way with no power is there only when the power is on)
  const on = powered(3), off = downhill(), fits = shaded(all.filter((b) => across(on, b as never) === null), houses, { sun: [SUN.x, SUN.y, SUN.z], rock }), low = new Set(fits.filter((b) => across(off, b as never) !== null)), both = fits.filter((b) => !low.has(b));
  return { ...joined({ awake: pack(both.filter(awake), PAST, [], GROUP), asleep: pack(both.filter((b) => !awake(b)), PAST, [], GROUP), power: pack([...low], PAST) }), blocks: fits };
}
