// What the districts do without: the city's water under what they cover, and the pieces that are `gone`. Done to the city's file before it
// is built, in the game (open.ts) and where the enemies' floors are felt (bake.ts), so that both know the same city.
import type { Packed } from '../../page/city-file';
import type { CityWater } from '../../page/water';
import { CARDS, inside } from './district';

const point = (x: number, y: number, z: number) => ({ x, y, z, hx: 0, hy: 0, hz: 0 });
export function undress({ city, drawn }: Packed): void {
  const land = city.land as { water?: CityWater[] }, gone = CARDS.flatMap((k) => k.gone ?? []), plain = [...gone, ...CARDS.flatMap((k) => k.unpainted ?? [])];
  land.water = land.water?.filter(({ c }) => !CARDS.some((k) => k.covers?.some((b) => inside(point(...c), b))));
  if (gone.length) city.pieces = city.pieces.filter(({ c, size }) => { const r = Math.hypot(size[0], size[2]) / 2; return !gone.some((b) => inside({ x: c[0], y: c[1], z: c[2], hx: r, hy: size[1] / 2, hz: r }, b)); });
  // (both files say how many they hold, and the city does not open if that is wrong)
  city.counts.pieces = city.pieces.length; if (!plain.length) return;
  const off = (x: number, y: number, z: number): boolean => plain.some((b) => inside(point(x, y, z), b));
  drawn.rows = drawn.rows.filter(([x, y, z]) => !off(x, y, z)); drawn.bars = drawn.bars.filter(([x, y, z, u, v, w]) => !off((x + u) / 2, (y + v) / 2, (z + w) / 2)); drawn.counts = { rows: drawn.rows.length, bars: drawn.bars.length };
}
