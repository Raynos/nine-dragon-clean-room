// A house front as a list: what every wall of the city says about itself, so that one kit can draw it, near and far, without handwork.
//
//   A front has bays. A bay is a piece of wall one window wide and one storey high (a shop's may be wider), and says what FILLS it and what HANGS on it.
//
// Whoever builds a part writes one function for it and signs it in; it never asks which house or which street it is in:
//
//   fills('shop', (b, fill, bay, here) => { …; return { solids, stands }; });      // a part that goes into the wall's hole
//   hangs('awning', (b, it, bay, here) => { … });                                  // a part that is fixed to the wall
//
// The joint, the same for all of them:
//   - metres. The origin is the lower middle of the hole (of the bay, if it has none), ON the wall's face. +x to the right as one sees it from the street, +y up, +z out into the street
//   - the front cuts the hole and draws the wall round it, 0.3 m thick. What fills the hole draws all that is in it, from z = 0 back to -here.deep: frame, glass, and the room
//   - nothing goes past `here.out` before the wall, nor past the bay's own sides, or the neighbours' things stand in it
//   - all chance comes out of `seed`: the same bay looks the same on every visit, and from afar as from near
//   - `here.level` says for how near it is wanted: 0 one may stand right before it, 1 seen from 12 to 60 m, 2 farther. At 2 the front's own shader draws it, and no part is asked
import type { Solid } from '../core/place';
import type { Block } from '../look/kit/block';
import type { Trade } from '../look/doors/fronts';
import type { Paint, V3 } from '../look/parts/shape';

/** what a home's room is (behind glass it is reckoned in the shader; `rooms` builds it where one can go in) */
export type Home = 'living' | 'kitchen' | 'bedroom' | 'workshop' | 'corridor' | 'mahjong';
/** a room behind glass: its light (0: nobody is at home, up to 1), the light's colour, how far its curtain is drawn (0 to 1), and whether somebody stands in it */
export interface Behind { home: Home; lit: number; hue: readonly [number, number, number]; curtain: number; somebody?: true; /** its lamp's place in LAMPS (middle.ts) and its cloth's number, where a die of its own says them and not `hue` and the bay's seed (rock.ts) */ own?: { lamp: number; cloth: number } }

/** What fills a bay, and who draws it */
export type Fill =
  /** (fronts) bare wall */ | { is: 'wall' }
  /** (fronts) a window: small and barred, wide with three panes, or with painted shutters */ | { is: 'window'; kind: 'barred' | 'wide' | 'shutters'; behind: Behind }
  /** (fronts) a door onto a slab with a rail of bars or a painted parapet. People may stand on it */ | { is: 'balcony'; rail: 'bars' | 'wall' | 'cage'; behind: Behind }
  /** (fronts) a room that a tenant pushed out over the street, `out` metres, with windows of its own */ | { is: 'box'; out: number; tin: boolean; behind: Behind }
  /** (surfaces) a roller shutter, down, or `up` so far (0 to 1) */ | { is: 'shutter'; up?: number }
  /** (rooms) an open shop: a real room, one walks in or buys at the counter */ | { is: 'shop'; trade: Trade; enter: boolean }
  /** (rooms: what is behind it; surfaces: the leaf) a house door. `home`: it stands open, and behind it is this room, which one can go into. `to`: the place it leads to. Without either it is shut */ | { is: 'door'; to?: string; home?: Home; lit: number }
  /** nothing at all: whoever has the front fills this one by hand */ | { is: 'own'; id: string };
export type FillName = Fill['is'];

/** What hangs on a bay: x and y from the bay's lower middle, m. A bay may have several */
export interface Hung {
  /** The lettering lights itself under the slab. No lamp arm over the edge. */
  selfLit?: true;
  /** (things) awning, sign, board, washing, plant, lamp; (fronts) cage, hood, airbox, pipe */
  is: 'awning' | 'sign' | 'board' | 'washing' | 'plant' | 'lamp' | 'cage' | 'hood' | 'airbox' | 'pipe';
  x: number; y: number; /** m: along the wall, up, and out of it */ wide: number; high: number; out: number; seed: number;
  /** for a sign: a word out of src/look/signs.ts, or what the shop below sells */ word?: string; trade?: Trade; /** its colour, if the house has one */ hue?: readonly [number, number, number]; /** it gives light */ lit?: boolean;
}

export interface Bay {
  /** its place in the front: which one from the left, and which storey (0: at the foot) */ col: number; row: number;
  /** its left and its lower edge, from the front's lower left corner, and its size (m) */ x: number; y: number; wide: number; high: number;
  /** the hole in the wall, from the bay's own lower left corner. None: the wall is whole there */ hole?: { x: number; y: number; wide: number; high: number };
  fill: Fill; hung: readonly Hung[]; seed: number;
  /** Lowest opaque backing available for the balcony shadow over a doorway. */
  shadeFrom?: number;
  /** Clearance for the distant model’s shop counter beside a walk-in. */
  insetCounter?: true;
  /** Another house shelters the entrance where a projecting hood would go. */
  sheltered?: true;
  /** A shared partition leaves less depth for the painted recess behind this pane. */
  reveal?: number;
  /** The opposite apartment precludes the kit's 3.6 m hallway. */
  shortHall?: true;
  /** a floor runs before it, at its foot, that one can walk on: only there are shops and doors */ walk?: true;
  /** m: so far back may its room go (a neighbour's room begins there). Left out: as deep as the house */ deep?: number;
  /** for the plain city's own picture of it (pages/city/facade.ts): which window along the wall it is there, whether they are counted from the left, the wall's kind, and the number of the house in the row, 0 to 1, that gives it its colour */ dice?: { no: number; forward: boolean; as: number; house: number };
}
export interface Front {
  id: string; /** its lower left corner as one sees it from the street, city metres, and the turn that brings +z out into the street (degrees, 0 looks along +z) */ at: V3; turn: number;
  wide: number; high: number; /** how far the house goes back: so deep may a room be */ deep: number; seed: number;
  /** what the wall is made of. Left out: what the seed says */ wall?: Paint;
  /** one can walk up to it somewhere: see `walk` of its bays */ street: boolean;
  /** m before its wall that must stay free up to 2.3 m over the street (nothing stands or hangs there), and above that how far things may reach out */ free: number; reach: number;
  /** its wall is drawn by somebody else and has no holes: only what fills and hangs is ours, in frames that stand so far out of it (m; feet.ts) */ before?: number; /** it is a window or a door in bare rock, and this is its die (rock.ts) */ rock?: { own: number; /** m the rock stands out round it */ lip: number; /** there is little rock round it */ tight: boolean; door?: true; lamp?: -1 | 0 | 1 };
  bays: readonly Bay[];
}

/** what a part is told about where it is wanted */
export interface Here { level: 0 | 1; /** m it may go back behind the wall, and out before it at its height */ deep: number; out: number; /** m from the foot of the front to the bay's */ up: number; /** the bay's `walk` */ street: boolean; phone: boolean; wall: Paint; /** it sits in a seat that has its sill already (rock.ts) */ seat?: true }
/** A place for a person that a part has made: for the lane "people". x, y, z as the joint; turn in degrees from the joint's +z */
export interface Stand { at: V3; turn: number; does: 'keeps' | 'buys' | 'sits' | 'leans' | 'looks' | 'cooks' | 'hangs-washing' | 'smokes' }
/** what a part hands back besides its drawing. Its lamps are said on the block itself (`b.walls.lamp`), where light finds them */
export interface Gives { /** what one bumps into, as the joint has it. Only behind the wall's face: a part never narrows a street */ solids?: readonly Solid[]; stands?: readonly Stand[] }

export type Filler<K extends FillName = FillName> = (b: Block, fill: Extract<Fill, { is: K }>, bay: Bay, here: Here) => Gives | void;
export type Hanger = (b: Block, it: Hung, bay: Bay, here: Here) => Gives | void;
const FILLERS = new Map<FillName, Filler<never>>(), HANGERS = new Map<Hung['is'], Hanger>();
/** Signs a part in. The last one to do so is asked, so a better one simply takes the place of a plain one */
export function fills<K extends FillName>(is: K, by: Filler<K>): void { FILLERS.set(is, by as unknown as Filler<never>); }
export function hangs(is: Hung['is'], by: Hanger): void { HANGERS.set(is, by); }
export const fillerOf = (is: FillName): Filler | undefined => FILLERS.get(is) as unknown as Filler | undefined;
export const hangerOf = (is: Hung['is']): Hanger | undefined => HANGERS.get(is);

/** m: how thick a front's wall is; how high the free way before it is */
export const THICK = 0.3, HEAD = 2.3;
/** the joint of a bay in the front's own metres: the lower middle of its hole, or of itself */
export const jointOf = (b: Bay): V3 => (b.hole ? [b.x + b.hole.x + b.hole.wide / 2, b.y + b.hole.y, 0] : [b.x + b.wide / 2, b.y, 0]);
/** a point of the front (x along it, y up, z out of it) in the city */
export function inCity(f: Pick<Front, 'at' | 'turn'>, [x, y, z]: V3): V3 { const t = f.turn * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return [f.at[0] + x * c + z * s, f.at[1] + y, f.at[2] - x * s + z * c]; }

/** Everything about a front that no part could mend, each in one sentence. Empty: it can be drawn */
export function faults(f: Front): string[] {
  const out: string[] = [], E = 1e-3, name = (b: Bay): string => `${f.id}, bay ${b.col} of storey ${b.row}`; if (!(f.wide > 0 && f.high > 0)) return [`${f.id}: it has no size`];
  f.bays.forEach((b, i) => {
    if (b.x < -E || b.y < -E || b.x + b.wide > f.wide + E || b.y + b.high > f.high + E) out.push(`${name(b)}: it reaches past the front`);
    if (b.hole && (b.hole.x < -E || b.hole.y < -E || b.hole.x + b.hole.wide > b.wide + E || b.hole.y + b.hole.high > b.high + E)) out.push(`${name(b)}: its hole is larger than itself`);
    if (!b.hole && b.fill.is !== 'wall' && b.fill.is !== 'box' && b.fill.is !== 'own') out.push(`${name(b)}: a ${b.fill.is} needs a hole`);
    if ((b.fill.is === 'shop' || b.fill.is === 'door') && !b.walk) out.push(`${name(b)}: a ${b.fill.is} without a floor before it`);
    for (const h of b.hung) { if (h.out > f.reach + E) out.push(`${name(b)}: its ${h.is} stands out ${h.out.toFixed(2)} m, ${f.reach} are allowed`); if (b.walk && f.free > 0 && h.y < HEAD && h.out > 0.15) out.push(`${name(b)}: its ${h.is} hangs in the free way`); }
    for (let k = i + 1; k < f.bays.length; k++) { const q = f.bays[k]!; if (b.x < q.x + q.wide - E && q.x < b.x + b.wide - E && b.y < q.y + q.high - E && q.y < b.y + b.high - E) out.push(`${name(b)}: it lies over bay ${q.col} of storey ${q.row}`); }
  });
  return out;
}
