// The plan of the city: what there is, and what each thing rests on. Nobody writes a height, except for a street on the ground.
// Every other height is worked out from what the thing stands on (compile.ts), so a thing that rests on nothing cannot be built.
// Metres: x east, z south, y up from 0 to 500. Screens show -250 to 250 (height.ts).
import type { Earth } from '../fall/materials';

/** 'ground' | 'roof:<building>' | 'floor:<building>@<storey>' | 'pier:<span>' */
export type Rest = string;
type Box = [x0: number, z0: number, x1: number, z1: number];

/** a hole: bays i0 to i1 and k0 to k1, storeys `from` up to but not `to` */
export interface Void { bays: [i0: number, k0: number, i1: number, k1: number]; from: number; to: number; why: string }
export interface Building {
  id: string; foot: Box; /** degrees about the middle of its foot */ turn?: number; on: Rest;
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
  wide: number; mat: string; /** how thick the deck is (1 m) */ deep?: number; piers?: Piers;
}
export interface Lift { id: string; in: string; bay: [number, number]; stops: string[] }
/** the ground at a place, from the top down. The last goes on for ever */
export type Layers = { is: Earth; deep: number }[];
export interface Plan {
  ground: (x: number, z: number) => number; /** left out: sound rock everywhere */ earth?: (x: number, z: number) => Layers;
  buildings: Building[]; streets: Street[]; spans: Span[]; lifts: Lift[];
}
/** each district is its own file; this joins them on one ground */
export const join = (ground: Plan['ground'], parts: Partial<Omit<Plan, 'ground'>>[], earth?: Plan['earth']): Plan => ({ ground, earth, buildings: parts.flatMap((p) => p.buildings ?? []), streets: parts.flatMap((p) => p.streets ?? []), spans: parts.flatMap((p) => p.spans ?? []), lifts: parts.flatMap((p) => p.lifts ?? []) });
