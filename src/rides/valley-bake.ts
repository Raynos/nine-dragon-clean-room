// Only for tools/look/bake-valley.mjs and its test: the valley's houses and the town on its slopes, dressed with the tower kit and packed for the graphics chip. No page loads this.
// Two lists, for a light in every fifth window everywhere looks strewn: whole houses are awake and whole houses asleep, quarter by quarter.
import { vnoise } from '../core/rng';
import { Shape } from '../look/parts/shape';
import { clothe, HOMES, type P3, type Piece } from '../look/towers/clothe';
import { pack } from '../look/towers/mesh';
import { joined } from '../look/towers/shipped';
import { downhill, LINE, powered } from './line';
import { across } from './scenery';
import { CAR } from './train';
import { cliffs, valleyBlocks } from './train-valley';
import real from './valley-real.json';
import { town } from './valley-town';

/** the points his eye goes past */
export const PAST: readonly P3[] = Array.from({ length: 28 }, (_, i) => [LINE.flats + 2 + i * 11.2, LINE.high + 3, 0] as const);
/** The model's round towers and tall piers are bare slabs of concrete; people live in all of it. (Not the railway's own piers, nor steel) */
function lived(b: Piece): Piece {
  const wide = Math.max(b.hx, b.hz), [red, green] = b.hue ?? [0, 0]; if (b.kind !== 0 || b.hy < 3.5 || wide < 1.3 || wide > 16 || Math.abs(b.z) < 9 || red > green * 1.45) return b;
  return { ...b, kind: HOMES, hx: Math.max(b.hx, 1.65), hz: Math.max(b.hz, 1.65) };
}
/** is somebody up? By house (what is built on to one has its turn to the last digit) and by quarter */
function awake(b: Piece): boolean { const own = Math.abs(Math.sin((b.yaw ?? 0) * 9176.3 + Math.round(b.x / 22) * 12.9 + Math.round(b.z / 22) * 78.2) * 43758.5) % 1; return vnoise(b.x * 0.03 + 5, b.z * 0.03 + b.y * 0.035) * 0.75 + own * 0.45 > 0.56; }
export function bake() {
  const own = valleyBlocks().filter((b) => !b.slope).map((b) => lived(b as Piece)), y = LINE.high - CAR.rails, houses = [...own, ...town(real.ground, own, cliffs(new Shape(), { west: y, east: y }))];
  const all = [...houses, ...clothe(houses, PAST, { near: 40, reach: 125, clear: 7.5, under: 5, over: 12, down: 130, up: 95, long: 6, seed: 'valley' })];
  // (what stands across the way with no power is there only when the power is on)
  const on = powered(3), off = downhill(), fits = all.filter((b) => across(on, b as never) === null), low = new Set(fits.filter((b) => across(off, b as never) !== null)), both = fits.filter((b) => !low.has(b));
  return { ...joined({ awake: pack(both.filter(awake), PAST), asleep: pack(both.filter((b) => !awake(b)), PAST), power: pack([...low], PAST) }), blocks: fits };
}
