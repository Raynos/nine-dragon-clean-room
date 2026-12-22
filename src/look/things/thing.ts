// What one piece of shared furniture is: a kind that room sheets name (src/plan/rooms/things.ts gives its size), and one look of
// that kind. A kind has several looks, so two homes with a bed each do not have the same bed.
import type { Shape } from '../parts/shape';
import type { Dice } from './make';

/** whose it could be: who has nothing, who has kept everything, who works here, who has money, and the company */
export type Taste = 'poor' | 'old' | 'trade' | 'neat' | 'company';
/** what a player may do with it, and what its look must therefore show. stand: a flat top that bears him. hide: solid, and he fits
 *  behind it. hang: a bar or lip his hands go round. none: goods, thin things and cloth */
export type Use = 'stand' | 'hide' | 'hang' | 'none';
/** where small things may lie on it: x0, z0, x1, z1 and the height */
export type Top = readonly [x0: number, z0: number, x1: number, z1: number, y: number];
export interface Look {
  /** the word in a room sheet */ kind: string;
  /** its own name, for people */ name: string;
  taste: readonly Taste[]; use: Use; tops?: readonly Top[];
  /** its own size, for what no room sheet names: `top` (stands on something), `wall` (its back at -deep / 2 against a wall), `out` (stands in the street) */ size?: readonly [number, number, number]; /** for `wall`: how high its foot hangs */ up?: number;
  /** draws it round the middle of its footprint, its feet at y = 0, its front to +z, inside the size it is given */
  draw(s: Shape, r: Dice, size: readonly [wide: number, deep: number, high: number]): void;
}
export const look = (kind: string, name: string, taste: string, use: Use, draw: Look['draw'], ...tops: Top[]): Look => ({ kind, name, taste: taste.split(' ') as Taste[], use, draw, tops });
