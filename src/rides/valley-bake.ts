// Only for tools/look/bake-valley.mjs and its test: the valley's houses and the town on its slopes, dressed with the tower kit and packed for the graphics chip. No page loads this.
import { Shape } from '../look/parts/shape';
import { clothe, type P3, type Piece } from '../look/towers/clothe';
import { pack, type Packed } from '../look/towers/mesh';
import { downhill, LINE, powered } from './line';
import { CAR } from './train';
import { cliffs, valleyBlocks } from './train-valley';
import { across } from './scenery';
import { town } from './valley-town';
import real from './valley-real.json';

/** the points his eye goes past */
export const PAST: readonly P3[] = Array.from({ length: 28 }, (_, i) => [LINE.flats + 2 + i * 11.2, LINE.high + 3, 0] as const);
export function bake() {
  const own = valleyBlocks().filter((b) => !b.slope) as Piece[], y = LINE.high - CAR.rails, slopes = town(real.ground, own, cliffs(new Shape(), { west: y, east: y })), houses = [...own, ...slopes];
  const all = [...houses, ...clothe(houses, PAST, { near: 40, reach: 125, clear: 7.5, under: 5, over: 12, down: 130, up: 95, long: 6, seed: 'valley' })];
  // (what stands across the way with no power is there only when the power is on)
  const on = powered(3), off = downhill(), fits = all.filter((b) => across(on, b as never) === null), low = new Set(fits.filter((b) => across(off, b as never) !== null));
  const packs: Packed[] = [], sort = (list: Piece[]) => { const p = pack(list, PAST); packs.push(...p); return p.map(({ n, span, wide, round }) => ({ n, span, wide, round })); };
  const list = { both: sort(fits.filter((b) => !low.has(b))), power: sort([...low]) }, bytes = new Uint8Array(packs.reduce((n, p) => n + p.bytes.byteLength, 0)); let at = 0; for (const p of packs) { bytes.set(new Uint8Array(p.bytes), at); at += p.bytes.byteLength; }
  return { bytes, list, blocks: fits, slopes: slopes.length };
}
