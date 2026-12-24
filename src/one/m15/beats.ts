// The beats of the fifteenth mission, Supper, in the order they are played (missions/m11-m15.md, M15), and the stretches between which he walks about freely. What each of them is, its
// own file brings; where it lies, where.ts.
export const M15 = [
  /** cut hats everywhere, and nobody cheers; a boy brings a card */
  { id: 'square', place: 'square', in: 'square' },
  /** a metre and a half wide, and a small old woman who sits on it and mends it */
  { id: 'path', place: 'path', in: 'path', step: 'ropes' },
  { id: 'sze', place: 'path', in: 'path', step: 'sze' },
  { id: 'rope', place: 'path', in: 'path' },
  /** the boards under the houses, and a saw */
  { id: 'under', place: 'under', in: 'path' },
  { id: 'anchor', place: 'anchor', in: 'path', step: 'saw' },
  /** three clicks at the door, a whole fish, and eight men with eight cups of tea */
  { id: 'supper', place: 'palace', in: 'supper', step: 'supper' },
  { id: 'table', place: 'palace', in: 'supper' },
  { id: 'chopsticks', place: 'palace', in: 'supper', step: 'chopsticks' },
  { id: 'dining-room', place: 'palace', in: 'supper' },
  { id: 'kitchen', place: 'palace', in: 'supper' },
  { id: 'ledge', place: 'ledge', in: 'supper' },
  /** one spot of orange, and one of turquoise */
  { id: 'count', place: 'rail', in: 'supper', step: 'out' },
] as const;
export type M15Beat = (typeof M15)[number]['id'];
export type Place15 = (typeof M15)[number]['place'];
export type Stretch15 = (typeof M15)[number]['in'];
