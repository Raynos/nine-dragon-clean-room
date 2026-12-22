// What the districts do without: the city's water under what they cover, and the pieces that are `gone`. Done to the city's file before it
// is built, in the game (open.ts) and where the enemies' floors are felt (bake.ts), so that both know the same city.
import type { Packed } from '../../page/city-file';
import type { CityWater } from '../../page/water';
import { CARDS, inside } from './district';

const point = (x: number, y: number, z: number) => ({ x, y, z, hx: 0, hy: 0, hz: 0 });
export function undress({ city }: Packed): void {
  const land = city.land as { water?: CityWater[] }, gone = CARDS.flatMap((k) => k.gone ?? []);
  land.water = land.water?.filter(({ c }) => !CARDS.some((k) => k.covers?.some((b) => inside(point(...c), b))));
  if (gone.length) city.pieces = city.pieces.filter(({ c, size }) => { const r = Math.hypot(size[0], size[2]) / 2; return !gone.some((b) => inside({ x: c[0], y: c[1], z: c[2], hx: r, hy: size[1] / 2, hz: r }, b)); });
}
