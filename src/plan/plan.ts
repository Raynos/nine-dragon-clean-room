// The plan of the city: what there is, and what each thing rests on. Nobody writes a height, except for a street on the ground.
// Every other height is worked out from what the thing stands on (compile.ts), so a thing that rests on nothing cannot be built.
// Metres: x east, z south, y up from 0 to 500. Screens show -250 to 250 (height.ts).
//
// What is refused most, and what to write instead (each refusal says it too):
//   a thin tower or slab: a typhoon tips 60 x 10 m over at 20 storeys, and 15 x 15 m at 30. On rock write `sunk`, the metres its foot is
//     let in: the refusal says how many. It holds rock only. Or make it wider
//   tall legs under a bridge: a typhoon tips each pair by itself. A deck holds their heads only when it is short for its width (concrete 20
//     times, steel 30). Set the legs wider apart or make them thicker
//   a house on soil or fill near a slope: at the top of a 40 degree bank soil carries a fifteenth of what it carries on the flat. Set it
//     back three times its own width, hold the bank with a wall, or stand it on rock
//   timber is bolted down by itself, and small stalls stand. More than two storeys of it, or a long side to the wind, still go over
import type { Earth } from '../fall/materials';

/** 'ground' | 'roof:<building>' | 'floor:<building>@<storey>' | 'span:<span>' | 'shelf:<shelf>' | 'hall:<hall>' (its floor) | 'pier:<span>' | 'arch:<arch>' (the ground past its feet).
 *  A house over a street stands on two: 'roof:west gate + roof:east gate', as high as each other */
export type Rest = string;
type Box = [x0: number, z0: number, x1: number, z1: number];
type At = [x: number, z: number];
/** a round building with a well in it. Bays go round (i, from east by north) and outward (k, 0 at the well) */
export interface Ring { mid: At; in: number; out: number; /** bays round it */ around: number; /** metres its floors climb in one turn, in whole storeys: one street winds up inside it */ climb?: number }

/** a hole: bays i0 to i1 and k0 to k1, storeys `from` up to but not `to` */
export interface Void { bays: [i0: number, k0: number, i1: number, k1: number]; from: number; to: number; why: string }
export interface Building {
  id: string; /** one of the two */ foot?: Box; ring?: Ring; /** degrees about the middle of its foot */ turn?: number; on: Rest;
  /** give storeys, or the street its roof meets; never a height */ storeys?: number; meets?: string;
  mat: string; /** about how wide a bay and how high a storey is (5 and 3.5 m) */ bay?: number; storey?: number;
  voids?: Void[]; doors?: { street: string }[];
  /** how many times its load it is built for. Left out: 2, and that is the least, except in the building that comes apart in the story: 1.2 falls
   *  when it loses a corner. That one says so in `story`, and nothing else may */ spare?: number; /** what happens to it */ story?: string;
  /** metres its foot is let into rock. A needle needs it, and only rock will do */ sunk?: number;
}
/** `line`: x, z and, on the ground only, y. Below the ground it is a tunnel's mouth. `on`: what carries it all along */
export interface Street { id: string; line: [x: number, z: number, y?: number][]; wide: number; on: Rest }
export interface Piers { /** metres from one to the next, or just where (metres from `from`) */ every?: number; at?: number[]; on: Rest; /** along the deck, and across it */ wide?: number; across?: number; mat?: string;
  /** not one solid block but legs this thick at its corners (two when it is as thin as they are), with beams between them every so many metres */ legs?: { thick: number; every: number } }
export interface Span {
  id: string; /** '<building>@<storey>', '<building>@roof', 'shelf:<shelf>', 'street:<a street on the ground>', 'span:<another, laid before it>', or 'pier@<height>': it ends
   *  on a pier of its own there. A road that bends is such lengths, one from the end of the other */ from: string; to: string;
  /** from inside, or up against, the one to the other. It is cut off at their walls */ line: [[x: number, z: number], [x: number, z: number]];
  wide: number; mat: string; /** how thick the deck is (1 m) */ deep?: number; piers?: Piers | Piers[];
  /** it is drawn as a flat arch from pier to pier: so much deeper at the piers, and how wide that is (seven tenths of the deck). It weighs, and carries nothing */ haunch?: { rise: number; wide?: number };
}
/** it rises from rock to rock under a span, whose posts stand on it. Its feet are where the rock is; its crown follows the deck */
/** where an arch springs from: the ground there, a height cut in a cliff's face, or a floor of a building, which takes its push */
export type Spring = At | [x: number, z: number, y: number] | { at: At; on: Rest };
export interface Arch { id: string; under: string; feet: [Spring, Spring]; /** metres of air between its crown and the deck (0.5) */ clear?: number; wide: number; deep: number; /** how much of that width is rib: 1 is all of it */ solid?: number; mat: string }
/** legs that lean in under a span and push against each other through it. `head`: metres along the span's line */
export interface Rakers { id: string; under: string; on: Rest; wide: number; mat: string; legs: { foot: At; head: number }[] }
/** a hall cut in the rock. Its floor is a height somebody writes, as with a street on the ground */
export interface Hall {
  id: string; foot?: Box; round?: { mid: At; r: number }; floor: number; high: number; /** about how wide one block of its roof is (8 m) */ bay?: number;
  /** one under the middle of every block, or of every `every`th each way */ piers?: { wide: number; mat: string; every?: number };
  /** concrete arches across it, one under each row of blocks, instead of piers */ ribs?: { wide: number; deep: number; mat: string };
  /** where it may break out of a cliff */ mouths?: At[];
}
/**
 * A street or a house's floor let into a cliff, or into the side of a building. Each length of it has its own beam and its own
 * strut, so one that goes takes nobody along. `line`: along the face. The rock side is found by itself.
 */
export interface Shelf {
  id: string; line: [At, At]; /** in rock: its height. On a building's floor that says it */ y?: number; on?: Rest; /** metres past the face, and into the rock */ out: number; in?: number;
  /** about how long one length is (5 m) */ bay?: number; mat: string; /** held from below by struts, or from above by ropes */ held: 'strut' | 'rope'; /** how far below, or above, those are let in (m), and how thick they are */ off: number; thick: number;
}
/** what holds back earth, a bad cliff or a lake. How high it is, the ground says; only a dam says so itself */
export interface Wall { id: string; line: At[]; thick: number; mat: string; /** steel bolts through it into the rock behind, this long */ bolts?: number; holds?: 'water'; high?: number }
/** a mast, or three legs that meet at its top. `head`: tonnes on it. `side`: m² of it that the wind catches */
export interface Mast { id: string; at: At; on: Rest; high: number; wide: number; mat: string; /** how far out its legs stand */ legs?: number; sunk?: number; head?: number; side?: number }
/** ropes from one place to another. Ends: '<building>@<storey>', 'mast:<mast>', or a place in rock. `load`: tonnes that ride on it */
export interface Cable { id: string; from: string | [x: number, z: number, y: number]; to: string | [x: number, z: number, y: number]; ropes: number; thick: number; /** how deep it hangs in the middle (a 20th of its length) */ sag?: number; load?: number }
/** a lamp, a sign, a bell: hung by ropes or chains under a floor, a deck or a hall's roof */
export interface Hung { id: string; under: Rest | `hall:${string}`; at: At; /** metres of rope */ drop: number; size: [wide: number, high: number, deep: number]; weight: number; ropes: number }
/** a room that grew downward: hung tight under a deck, a shelf, or a floor of a building ('floor:<building>@<storey>': under that storey, 0 the lowest) */
export interface Pod { id: string; under: Rest; at: At; /** degrees */ turn?: number; wide: number; deep: number; high: number; mat: string }
export interface Lift { id: string; in: string; bay: [number, number]; stops: string[] }
/** the ground at a place, from the top down. The last goes on for ever */
export type Layers = { is: Earth; deep: number }[];
export interface Plan {
  ground: (x: number, z: number) => number; /** left out: sound rock everywhere */ earth?: (x: number, z: number) => Layers;
  buildings: Building[]; streets: Street[]; spans: Span[]; lifts: Lift[];
  arches?: Arch[]; rakers?: Rakers[]; halls?: Hall[];
  shelves?: Shelf[]; walls?: Wall[]; masts?: Mast[]; cables?: Cable[]; hung?: Hung[]; pods?: Pod[];
}
type Parts = Omit<Plan, 'ground' | 'earth'>;
/** each district is its own file; this joins them on one ground */
export function join(ground: Plan['ground'], parts: Partial<Parts>[], earth?: Plan['earth']): Plan {
  const all = <K extends keyof Parts>(k: K): NonNullable<Parts[K]> => parts.flatMap((p) => (p[k] ?? []) as unknown[]) as NonNullable<Parts[K]>;
  return { ground, earth, buildings: all('buildings'), streets: all('streets'), spans: all('spans'), lifts: all('lifts'), arches: all('arches'), rakers: all('rakers'), halls: all('halls'), shelves: all('shelves'), walls: all('walls'), masts: all('masts'), cables: all('cables'), hung: all('hung'), pods: all('pods') };
}
/** a street round a ring, as a line of points */
export const circle = (mid: At, r: number, n = 64): At[] => Array.from({ length: n + 1 }, (_, i) => [mid[0] + r * Math.cos(2 * Math.PI * i / n), mid[1] - r * Math.sin(2 * Math.PI * i / n)]);
