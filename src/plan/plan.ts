// The plan of the city: what there is, and what each thing rests on. Nobody writes a height, except for a street on the ground.
// Every other height is worked out from what the thing stands on (compile.ts), so a thing that rests on nothing cannot be built.
// Metres: x east, z south, y up from 0 to 500. Screens show -250 to 250 (height.ts).
import type { Earth } from '../fall/materials';

/** 'ground' | 'roof:<building>' | 'floor:<building>@<storey>' | 'pier:<span>' | 'arch:<arch>' (the ground past its feet) */
export type Rest = string;
type Box = [x0: number, z0: number, x1: number, z1: number];
type At = [x: number, z: number];
/** a round building with a well in it. Bays go round (i, from east by north) and outward (k, 0 at the well) */
export interface Ring { mid: At; in: number; out: number; /** bays round it */ around: number }

/** a hole: bays i0 to i1 and k0 to k1, storeys `from` up to but not `to` */
export interface Void { bays: [i0: number, k0: number, i1: number, k1: number]; from: number; to: number; why: string }
export interface Building {
  id: string; /** one of the two */ foot?: Box; ring?: Ring; /** degrees about the middle of its foot */ turn?: number; on: Rest;
  /** give storeys, or the street its roof meets; never a height */ storeys?: number; meets?: string;
  mat: string; /** about how wide a bay and how high a storey is (5 and 3.5 m) */ bay?: number; storey?: number;
  voids?: Void[]; doors?: { street: string }[];
  /** a weak building for the story: 1.2 falls when it loses a corner. Left out: 2 */ spare?: number;
  /** metres its foot is let into rock. A needle needs it, and only rock will do */ sunk?: number;
}
/** `line`: x, z and, on the ground only, y. Below the ground it is a tunnel's mouth. `on`: what carries it all along */
export interface Street { id: string; line: [x: number, z: number, y?: number][]; wide: number; on: Rest | `span:${string}` }
export interface Piers { /** metres from one to the next, or just where (metres from `from`) */ every?: number; at?: number[]; on: Rest; /** along the deck, and across it */ wide?: number; across?: number; mat?: string }
export interface Span {
  id: string; /** '<building>@<storey>', '<building>@roof' or 'street:<a street on the ground>' */ from: string; to: string;
  /** from inside, or up against, the one to the other. It is cut off at their walls */ line: [[x: number, z: number], [x: number, z: number]];
  wide: number; mat: string; /** how thick the deck is (1 m) */ deep?: number; piers?: Piers | Piers[];
}
/** it rises from rock to rock under a span, whose posts stand on it. Its feet are where the rock is; its crown follows the deck */
export interface Arch { id: string; under: string; feet: [At, At]; /** metres of air between its crown and the deck (0.5) */ clear?: number; wide: number; deep: number; /** how much of that width is rib: 1 is all of it */ solid?: number; mat: string }
/** legs that lean in under a span and push against each other through it. `head`: metres along the span's line */
export interface Rakers { id: string; under: string; on: Rest; wide: number; mat: string; legs: { foot: At; head: number }[] }
/** a hall cut in the rock. Its floor is a height somebody writes, as with a street on the ground */
export interface Hall {
  id: string; foot?: Box; round?: { mid: At; r: number }; floor: number; high: number; /** about how wide one block of its roof is (8 m) */ bay?: number;
  /** one under the middle of every block, or of every `every`th each way */ piers?: { wide: number; mat: string; every?: number };
  /** where it may break out of a cliff */ mouths?: At[];
}
export interface Lift { id: string; in: string; bay: [number, number]; stops: string[] }
/** the ground at a place, from the top down. The last goes on for ever */
export type Layers = { is: Earth; deep: number }[];
export interface Plan {
  ground: (x: number, z: number) => number; /** left out: sound rock everywhere */ earth?: (x: number, z: number) => Layers;
  buildings: Building[]; streets: Street[]; spans: Span[]; lifts: Lift[];
  arches?: Arch[]; rakers?: Rakers[]; halls?: Hall[];
}
type Parts = Omit<Plan, 'ground' | 'earth'>;
/** each district is its own file; this joins them on one ground */
export function join(ground: Plan['ground'], parts: Partial<Parts>[], earth?: Plan['earth']): Plan {
  const all = <K extends keyof Parts>(k: K): NonNullable<Parts[K]> => parts.flatMap((p) => (p[k] ?? []) as unknown[]) as NonNullable<Parts[K]>;
  return { ground, earth, buildings: all('buildings'), streets: all('streets'), spans: all('spans'), lifts: all('lifts'), arches: all('arches'), rakers: all('rakers'), halls: all('halls') };
}
/** a street round a ring, as a line of points */
export const circle = (mid: At, r: number, n = 64): At[] => Array.from({ length: n + 1 }, (_, i) => [mid[0] + r * Math.cos(2 * Math.PI * i / n), mid[1] - r * Math.sin(2 * Math.PI * i / n)]);
