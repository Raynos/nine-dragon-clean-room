// What the decks of the page's grounds are made of, where it is not concrete. The air check knows shapes and no materials, and takes
// a deck nobody speaks for as concrete with bars. Whoever owns a ground names the stuff here, by the box the deck's middle lies in
// (metres, as in the game), and says why it may be that. Do not name a stronger stuff only to quiet the list: a mended deck is better.
import type { Made } from './shapes.ts';

export interface Named { from: [number, number, number]; to: [number, number, number]; of: Made; why: string }
export const MADE: Record<string, Named[]> = {};

export const madeOf = (ground: string, said = MADE) => (_: number, at: readonly [number, number, number]): Made | undefined =>
  said[ground]?.find(({ from, to }) => at.every((v, k) => v >= from[k] && v <= to[k]))?.of;
