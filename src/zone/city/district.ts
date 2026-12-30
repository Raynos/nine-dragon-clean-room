// A district's own look on the city's floors. Two files in a folder of its own, found by folder; adding them edits nothing else:
//
//   src/districts/<id>/card.ts    export const card: Card = { id, number: 3, name, box, covers, spots };     always there: data, no kits
//   src/districts/<id>/look.ts    export const load = async (o: Asked): Promise<Looks> => ({ look, lamps, solids });    only when he comes near
//
// Everything is in the city's own metres (the start square's floor is y 250), or about `at` if the parts have a zero of their own.
// The city keeps the ground: what he walks on and bumps into is the city's, and what a district adds to it is in `ground`.
import now from '../../../pages/city/now.json';
import { bodiesOf } from './bodies';
import { cutRooms, opened, overlap, type Room as Hollow } from './cut';
import { roomsOf } from './cuts';
import type { Climb } from './climb';
import type { Cover } from './lid';
import type { Soft } from '../../move/catches';
import type * as THREE from 'three/webgpu';
import type { Extra, Game, Mark, PlaceParts } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Green } from '../../look/green/green';
import type { Extra as ScanExtra } from '../../look/scans/material';
import type { BoxCol, Veil } from '../../core/physics';
import type { Room } from '../../page/rock';
import type { Ground } from '../grounds';

export interface Box {
  min: Vec; max: Vec;
  /** When a district lines a tower from the inside, leave its numbered exterior panels in the city. */
  exterior?: { surface: number; span: number; depth: number; lineRadius: number };
}
/** One rotated shop floor, centred on the inside of its own walls. The
 * surrounding block can cross several other streets at different heights. */
export interface Interior {
  centre: readonly [number, number, number]; half: number; deep: number; high: number; cos: number; sin: number;
  /** Half the measured approach width. The street outside is the parent's
   * only on an unclaimed landing on this floor, never in place of a neighbour. */
  apron?: number; through?: boolean;
}
/** why a way is shut, for the board on its shutter (gates.ts) */ export type Why = 'collapse';
/** a way out of a district on foot: a street's end, a stair, a bridge. While `to` is not open it is closed there (edge.ts) */
export interface Way { /** the middle of its foot */ at: Vec; /** which way it leads out: (sin, cos), radians */ facing: number; /** m */ wide: number; high: number; /** m of unseen wall on top of the closed shutter, where he could climb over it: not under an open storey */ over?: number; /** the district behind it, by its folder */ to: string; /** what its board says while it is shut; left out: no way through */ why?: Why;
  /** The mission that opens it, 'm18'. Until he has finished that, the district shows it closed itself, with its own gate and its own solid
   *  (`Asked.done` in `load`); the city puts no shutter there. After it, this is a way like any other */ until?: string }
export interface Card {
  /** its first street is dressed and may be walked by players. Left out: only whoever builds it comes in */ open?: true;
  /** where he may be while it is open, if that is less than its `box`: the dressed street with its roofs, and not the bare one behind it */ walk?: readonly Box[];
  /** every way on foot out of `walk` */ ways?: readonly Way[];
  /** its folder */ id: string; /** the plan's: 1 for D1 */ number: number; name: string;
  /** It is only a part of that district (its folder), in a folder of its own so that a phone holds only the part he is in. It has the whole's number
   *  and name, and its box lies beside the whole's: on a map both are one place */ partOf?: string;
  /** The ground of a side story, and no district of the plan: its `number` is 0, no list of districts counts it and the map
   *  doesn't name it. Else it is a card as any other: closed until it has `open`, with its own look, floors and edges */ story?: true;
  /** and if it has a travel stop: the district (its folder) whose outline it lies in, on whose card of the big map that stop is chosen */ onMap?: string;
  /** all that it dresses. It is fetched when he is within `NEAR` of this */ box: Box;
  /** Only these interiors belong to it. Outside the sill, keep the street
   * underneath even while the rooms load or one was in them a moment ago. */
  /** Galleries separated by open air may share a loader. Only their
   * deck and landing volumes may name the street under his feet. */
  pavementOnly?: true;
  interiors?: readonly Interior[]; // same order as joins, one street entrance per interior
  /** Its own floor seen from above, corner by corner ([x, z]), where a neighbour's box lies over it: two streets side by side that part along a slanting
   *  railing have boxes that overlap. Whoever stands on it is here, however small the other box is, and where his own box ends too early (`whose`) */ floor?: readonly (readonly [x: number, z: number])[]; /** its floor lies high over other streets, and is its own only where he may `walk` */ aloft?: true;
  /** The city's plain pieces that lie wholly inside one of these are not drawn while the district is; they stay solid. Boxes and not
   *  numbers of pieces: every new city numbers them anew */ covers?: readonly Box[];
  /** now and then its power fails for a minute (open/happens.ts) */ fails?: true;
  /** city pieces that lie wholly inside one of these are not there at all, neither seen nor solid. After a change here the enemies' floors
   *  are felt anew (tools/zone/ways.mjs) */ gone?: readonly Box[];
  /** Houses whose packed lengths were measured on world axes before the turn toward their street. */ footprints?: readonly Box[];
  /** Rooms cut out of one of the city's own blocks: it stays, from near and from afar, but for this. The enemies' floors are felt anew */ carved?: readonly Box[];
  /** Houses of the city's whose ground storey the district opens: a point in the block, and the height where its body begins from now on. What stands under it is the district's */ raised?: readonly { at: { x: number; y: number; z: number }; to: number }[];
  /** Rooms it has cut into the city's rock, in city metres. The land, the enemies' floors and the hooks are files: after a change here they are made
   *  anew, and until then the rock is as solid as it was */ rooms?: readonly Room[];
  /** What is painted on the city (stalls, signs, crates) with its middle in one of these is not there at all, neither seen nor solid. Under
   *  `covers` it is not seen but still in his way */ unpainted?: readonly Box[];
  /** A painted slab with its middle in here ends so many metres sooner, at the end its own long side points to (a minus: at the other one): a roof that reached over a stair at the height of his head */ shortened?: readonly { in: Box; by: number }[];
  /** Where the lens may be without seeing anything of it, such as the deck over a hall: there it is in, but not drawn, and its people rest. Boxes that
   *  touch have to overlap by more than 2 m */ unseen?: readonly Box[];
  /** Its floor hides what is on its other side, but for these openings (lid.ts) */ lid?: Cover;
  /** A hall one can't look out of everywhere: from inside `in`, which ends well before its doors, one sees nothing of the districts `hides`. They stay away until he is out of it (held-back.ts). Counted, not guessed:
   *  each painted in one colour, and the pixels read from many places in there */ closed?: { readonly in: readonly Box[]; readonly hides: readonly string[] };
  /** Whoever is put down in one of these does not wait for it: nothing of it is in his first view, though it may be once he turns round. It comes as soon as the cover is gone, and the city's own front stands there till then */ later?: readonly Box[];
  /** Where a leap over a railing at a drop is meant, the railing inside these boxes: tests/zone/rails-hold.test.ts lets it be. Everywhere else an unseen edge holds him (`edge`) */ leaps?: readonly Box[];
  /** Where it runs on into another one without a gate between them, for the way on foot (road.ts) */ joins?: readonly { at: Vec; to: string; /** behind it no floor leads down on foot: so many m more to whatever lies lower there */ round?: number }[];
  /** Where he rides from one of its floors to another and nothing leads there on foot, a cage or a hoist: its two ends. The arrow leads him to the one on his side (../open/road.ts) */ rides?: readonly (readonly [Vec, Vec])[];
  /** When stairs pass a shaft or several boards are in series, the next landing for this pair of positions. */
  board?(from: Vec, to: Vec): Vec;
  /** its hidden climb: every district has one (climb.ts) */ climb?: Climb;
  /** Not in the city yet, as if there were no card: finished, but it waits for something. Take the line out and it is there */ waits?: true;
  /** places by name, for camps, givers, shops, finds, travel: `game.marks['<id>/<name>']` */ spots: Readonly<Record<string, Mark>>;
  /** Travel stops: a spot's name, and the name on the sign that stands there: `{ stop: 'West Market' }`. From each of them one goes to any other */ stops?: Readonly<Record<string, string>>;
  /** Once he has finished that mission, this lies over the card (`settle`): another `walk`, other `spots`, pieces that are `gone` from then on, or, with
   *  `open: undefined`, a district that is shut for him. The enemies' floors stay those of the card without it.
   *  `then`: what lies over it after later missions, in their order. The last one he has finished counts, alone: each is written whole, as it differs from the card itself */ after?: Later & { then?: readonly Later[] };
  /** The missions in which something of it breaks or moves, each with what is over before it: until they are done its shapes come loose where they have to (`breaks`, shapes.ts) */ fought?: readonly { mission: string; after?: string }[];
}
export interface Later { readonly mission: string; readonly card: Partial<Omit<Card, 'id' | 'after'>> }
/** all that a card is after its missions, in their order */
export const laters = ({ after }: Pick<Card, 'after'>): readonly Later[] => (after ? [after, ...(after.then ?? [])] : []);
export interface Asked { readonly phone: boolean;
  /** has he finished that mission? It cannot change while he is in the city: a mission is another place, and the city opens anew after it.
   *  A look that asks needs an `end`, or it is kept as it was. Left out (tests): no */ done?(mission: string): boolean;
  /** where he is about to be put down, if that is why it is asked for: what nobody sees from there may come a little later. Left out: he comes on foot */ readonly at?: Vec }
export interface Hands { carry(lamp: number, x: number, y: number, z: number): void; /** where it was carried last */ putDown(lamp: number): void; level(lamp: number, much: number, grids?: boolean): void }
/** what a mission's place is made of (pages/one/types.ts), as streetLook and nightMarket give it */
export interface Looks extends Pick<PlaceParts, 'look' | 'things' | 'solids' | 'lamps'> {
  /** `lens`: what only the lens keeps out of, or it stands inside awnings and roofs. streetLook puts it there; a street drawn otherwise asks overWay (src/look/street/over-way.ts) */ look?: PlaceParts['look'] & { /** small goods of the open rooms, gone 20 m off (rooms/open/near.ts) */ near?: import('../../look/parts/shape').Shape; lens?: readonly Veil[]; /** great sheets of canvas over one place (src/look/green/canvas.ts): the awnings' stuff, but one mesh that is never cut and throws no shadow */ sails?: Green; /** its `wet` ground stays damp under any roof and in any weather (Extra, src/look/scans/material.ts) */ damp?: ScanExtra['damp'] };
  /** where its zero lies in the city; left out: 0, 0, 0 */ at?: Vec;
  /** Where people have a candle at hand, on what it stands on; only for a district whose power `fails` (look/things/candles.ts) */ candles?: readonly (readonly [number, number, number])[];
  /** solid things of its own, such as stalls; `softs`: nets that take any fall, awnings that break one (src/move/catches.ts) */ ground?: Pick<PlaceParts['ground'], 'solids'> & { softs?: readonly Soft[] };
  /** Something of it shall look another way (`game.show`): false if it has nothing of that name */ shows?(name: string, how: string): boolean;
  /** Once a picture while he is near. Covered frames warm up the renderer before he can see the district. */
  draw?(dt: number, eye: THREE.Vector3, covered?: boolean): void;
  /** Lamps that change as they burn (melt, sparks), asked once a picture: `tint(lamp, r, g, b)` with the lamp's place in its own `lamps`, and linear colour times
   *  power. List each with its usual one: which are the nearest, and the wide light, keep to that */ burns?(tint: (lamp: number, r: number, g: number, b: number) => void): void;
  /** Once a picture as well, for lamps that somebody carries, lights or puts out; `lamp` is its place in `lamps`. `carry` says where one is now, in the city's metres: it is
   *  then in no baked light, and near the lens it throws real shade. `level`: how much of its power it has; with `grids`, said once when that stays, it lights from afar too */
  carries?(hands: Hands): void;
  /** Its camps, jobs, rares, finds and spots, in the city's metres, with the same `id` as where it is a free place of its own: then it is
   *  the same place in his save. It plays while he is in the district's box (Open.enters) */
  zone?: Ground;
  /** Its people, and whatever else lives: made when he comes near, stopped when he goes. In the city's metres, `at` doesn't move them */
  begin?(game: Game): Extra | Promise<Extra>;
  /** He went away, or left the city: frees what `load` made, above all the pictures painted for it. Then `load` is asked again when he comes
   *  back. The rest is given back without it */ end?(): void;
}
/** m from a district's box: nearer than NEAR it comes, further than FAR it goes */
export const NEAR = 90, FAR = 130, /** m: so near, a second district is waited for as well before he is seen */ FIRST = 25;
export const inside = (b: { x: number; y: number; z: number; hx: number; hy: number; hz: number }, { min, max }: Box): boolean => b.x - b.hx >= min.x && b.x + b.hx <= max.x && b.y - b.hy >= min.y && b.y + b.hy <= max.y && b.z - b.hz >= min.z && b.z + b.hz <= max.z;
/** A piece as wide, high and deep as it stands: a wall 9 m long that is turned by a quarter reaches 4.5 m the other way */
export function spread({ x, y, z, hx, hy, hz, rot, yaw = 0 }: Piece): { x: number; y: number; z: number; hx: number; hy: number; hz: number } {
  const n = Math.abs, of = (a: number, b: number, c: number): number => n(a) * hx + n(b) * hy + n(c) * hz, { x: i, y: j, z: k, w } = rot ?? { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
  return { x, y, z, hx: of(1 - 2 * (j * j + k * k), 2 * (i * j - k * w), 2 * (i * k + j * w)), hy: of(2 * (i * j + k * w), 1 - 2 * (i * i + k * k), 2 * (j * k - i * w)), hz: of(2 * (i * k - j * w), 2 * (j * k + i * w), 1 - 2 * (i * i + j * j)) };
}
interface Piece { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: { x: number; y: number; z: number; w: number }; yaw?: number }
export const away = (p: Vec, { min, max }: Box): number => { const x = Math.max(min.x - p.x, 0, p.x - max.x), y = Math.max(min.y - p.y, 0, p.y - max.y), z = Math.max(min.z - p.z, 0, p.z - max.z); return Math.sqrt(x * x + y * y + z * z); /* (Math.hypot takes several times as long, and this is asked of every district for every picture) */ };

/** Is it drawn, with the lens there? What is drawn goes only once the lens is 1 m deep in what hides it, so that it does not flicker at an edge */
export const seen = ({ unseen = [] }: Pick<Card, 'unseen'>, { x, y, z }: Vec, was: boolean): boolean => !unseen.some(({ min, max }) => Math.min(x - min.x, max.x - x, y - min.y, max.y - y, z - min.z, max.z - z) > (was ? 1 : 0));
const comesLater = (c: Pick<Card, 'later'>, { x, y, z }: Vec): boolean => (c.later ?? []).some(({ min, max }) => x > min.x && x < max.x && y > min.y && y < max.y && z > min.z && z < max.z);
/** Nothing of it is seen by whoever is put there, wherever the lens goes round him: 5 m each way, a little over his head. Or its card says that it may come after him (`later`) */
export const hidden = (c: Pick<Card, 'unseen' | 'later'>, { x, y, z }: Vec): boolean => comesLater(c, { x, y, z }) || [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]].every(([a, b]) => !seen(c, { x: x + a!, y: y + 2, z: z + b! }, false));

const cards = import.meta.glob<Card>('../../districts/*/card.ts', { eager: true, import: 'card' }), looks = import.meta.glob<(o: Asked) => Promise<Looks>>('../../districts/*/look.ts', { import: 'load' });
/** `?fence=0`, on a development server only: no district counts as open, nor after a mission (`after`). Then there is no border (edge.ts), for whoever builds */
export const FENCE = !(import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).get('fence') === '0');
/** every card, those that wait too: the floors of the enemies and the hook points are felt for all of them, before their district is let in */
export const EVERY: readonly Card[] = Object.values(cards);
const shutOff = <T extends Later>(l: T): T => ({ ...l, card: { ...l.card, open: undefined } });
export const CARDS: readonly Card[] = Object.values(cards).filter((c) => !c.waits).map((c) => (FENCE ? c : { ...c, open: undefined, ...(c.after && { after: { ...shutOff(c.after), ...(c.after.then && { then: c.after.then.map(shutOff) }) } }) }));
/** only its code is fetched, nothing made of it */
export const codeOf = async (id: string): Promise<void> => { await looks[`../../districts/${id}/look.ts`]?.(); };
/** m he may be out of a box and still be there, so that nothing flickers at an edge */
const KEEPS = 3;
const size = ({ min, max }: Box): number => (max.x - min.x) * (max.y - min.y) * (max.z - min.z);
/** The district he is in, for its name and for all that goes on in it: of the boxes round him an open district's before one's that is still shut
 *  (its box may lie across an open street), then the one whose own `floor` he stands on, then those that name no floor, and then the smallest. `was`: the id of the one he was in a moment ago. Over and under him nothing is kept:
 *  the square's deck is the roof of the market's hall, and there he is on the square */
/** he stands over it: a line from him towards +x crosses its edge an odd number of times */
const onFloor = ({ x, z }: Vec, { floor }: Card): boolean => !!floor && floor.reduce((odd, [ax, az], i) => { const [bx, bz] = floor[(i + 1) % floor.length]!; return (az > z) !== (bz > z) && x < ax + (z - az) / (bz - az) * (bx - ax) ? !odd : odd; }, false);
/** how much of a say its box has there: on its own floor before all others, and beside the floor it names after those that name none (a bank's box lay over the yard behind it) */
const claims = (p: Vec, c: Card): number => (!c.floor ? 1 : onFloor(p, c) && /* (at his height, too: the great wheel's planks lie 60 m over the village's first row, and whoever stood there was taken for somebody in its basket) */ (!c.aloft || c.walk?.some((b) => away(p, b) < 1)) ? 2 : 0);
export const atRoom = (p: Vec, rooms: readonly Interior[]): 'street' | Interior | null => {
  let apron = false;
  for (const r of rooms) {
    const [x, y, z] = r.centre;
    if (p.y < y || p.y >= y + r.high) continue;
    const dx = p.x - x, dz = p.z - z;
    const side = Math.abs(dx * r.cos - dz * r.sin), out = dx * r.sin + dz * r.cos;
    if (side <= r.half && Math.abs(out) <= r.deep) return r;
    if (r.apron && side <= r.apron && p.y < y + .42 && (out > 0 || r.through) && Math.abs(out) > r.deep && Math.abs(out) <= r.deep + 1.5)
      apron = true;
  }
  return apron ? 'street' : null;
};
export function whose(p: Vec, was: string | null, all: readonly Card[] = CARDS): Card | null {
  // A single pass preserves the card order on a tie. Only try the individual
  // rooms when inside the block. This also runs for each point of a route.
  let found: Card | null = null, rank = -1, volume = Infinity, unclaimed: Card | undefined;
  for (const c of all) {
    const { min, max } = c.box;
    if (p.y < min.y || p.y > max.y) continue;
    const here = p.x >= min.x && p.x <= max.x && p.z >= min.z && p.z <= max.z;
    if (c.interiors) {
      if (!here) continue;
      const on = atRoom(p, c.interiors);
      if (on === 'street' && (!unclaimed || c.open)) unclaimed = c;
      if (!on || on === 'street') continue;
    } else if (c.pavementOnly) {
      if (!here || !c.walk?.some(({ min: a, max: b }) => p.x >= a.x && p.x <= b.x && p.y >= a.y &&
        p.y <= b.y && p.z >= a.z && p.z <= b.z)) continue;
    } else if (!here && !(c.id === was && away(p, c.box) <= KEEPS) && !onFloor(p, c)) continue;
    const n = (c.open ? 4 : 0) + (c.interiors ? 3 : claims(p, c));
    if (n < rank || (n === rank && size(c.box) >= volume)) continue;
    found = c; rank = n; volume = size(c.box);
  }
  if (!found && unclaimed?.partOf) return all.find(q => q.id === unclaimed!.partOf && (!unclaimed!.open || q.open)) ?? null;
  return found;
}
/** The district to name for a place, also between two of them: the nearest at his height (the market's hall lies 1 m under the way to the square) */
export const nearest = (p: Vec, all: readonly Card[] = CARDS): Card | null => {
  const off = (c: Card): number => away(p, c.box) + (p.y < c.box.min.y || p.y > c.box.max.y ? 1000 : 0);
  return whose(p, null, all) ?? all.filter((c) => c.open && !c.interiors).sort((a, b) => off(a) - off(b))[0] ?? null;
};
const kept = new Map<string, Looks>();
/** looks begun before their city stood; each is handed on once */
const begun = new Map<string, Promise<Looks>>();
/** all that is begun now has come, or never will */
export const begunAll = (): Promise<unknown> => Promise.allSettled([...begun.values()]);
/** whom he waits for when he is put to a spot: the district he stands in, or else the nearest, and then whatever stands right beside it and can be seen from there (dress.ts) */
export function awaited(at: Vec): Card[] {
  const open = CARDS.filter((c) => c.open), far = (c: Card): number => away(at, c.box), near = (a: Card, b: Card): number => far(a) - far(b), own = whose(at, null) ?? CARDS.filter((c) => far(c) < NEAR).sort(near)[0];
  return [...(own ? [own] : []), ...open.filter((c) => c !== own && far(c) < FIRST && !hidden(c, at)).sort(near)];
}
/** Their looks, while the city's file is still on its way: they are what he waits for longest. All at once: they are put in one after the other, and each asked for its files only when the one before stood, four times
 *  the way to the server and back (24 December 2026). Once the cards are settled */
export function begins(at: Vec, o: Asked): void {
  for (const { id } of awaited(at)) { if (kept.has(id) || begun.has(id)) continue; const look = looksOf(id, { ...o, at }); look.catch(() => {}); /* (whoever asks for it hears of it) */ begun.set(id, look); }
}
/** the nearest of those that come after him (`later`), once all he waits for is on the page and the line has nothing to do: at 20 Mbit it stood 3 s sooner */
export function beginsNext(at: Vec, o: Asked): void {
  const c = CARDS.filter((x) => x.open && comesLater(x, at)).sort((a, b) => away(at, a.box) - away(at, b.box))[0]; if (!c || kept.has(c.id) || begun.has(c.id)) return; const look = looksOf(c.id, o); look.catch(() => {}); begun.set(c.id, look);
}
/** the solids without what lies in these rooms; `at`: where their own zero is in the city */
const open = <T extends BoxCol>(solids: readonly T[], rooms: readonly Hollow[], at: Vec = { x: 0, y: 0, z: 0 }): T[] => {
  if (!rooms.length) return [...solids]; const all = solids.map((b) => ({ ...b })); cutRooms(all, rooms.map((r) => ({ ...r, box: { ...r.box, x: r.box.x - at.x, y: r.box.y - at.y, z: r.box.z - at.z } }))); return opened(all);
};
/** Rooms go through what a district has set in itself as well, for whoever bumps into it and for its light. What stands in a room says so (`inside`), and stays */
export function withRooms<L extends Pick<Looks, 'ground' | 'solids' | 'at'> & { look?: { lens?: readonly BoxCol[] } }>(look: L, rooms: readonly Hollow[]): L {
  if (!rooms.length) return look; type Mine = BoxCol & { inside?: true; /** as the light has it, for a box without `rot` */ yaw?: number };
  const cut = <T extends Mine>(l: readonly T[]): T[] => [...open(l.filter((b) => !b.inside).map((b) => (b.yaw && !b.rot ? { ...b, yaw: undefined, rot: { x: 0, y: Math.sin(b.yaw / 2), z: 0, w: Math.cos(b.yaw / 2) } } : b)), rooms, look.at), ...l.filter((b) => b.inside)];
  /* (and through what only the lens keeps out of: he stood inside such a box, and was never in the picture. What can't be cut there goes as a whole) */
  const o = look.at ?? { x: 0, y: 0, z: 0 }, inner = rooms.map(({ box: b }) => ({ ...b, x: b.x - o.x, y: b.y - o.y, z: b.z - o.z, hx: b.hx - 0.1, hy: b.hy - 0.1, hz: b.hz - 0.1 })), lens = look.look?.lens?.length ? cut(look.look.lens).filter((b) => !inner.some((r) => overlap(r, b))) : null;
  return { ...look, ...(lens && { look: { ...look.look, lens } }), solids: cut(look.solids), ...(look.ground && { ground: { ...look.ground, solids: cut(look.ground.solids) } }) };
}
export const looksOf = async (id: string, o: Asked): Promise<Looks> => {
  const early = begun.get(id); if (early) { begun.delete(id); return early; }
  const was = kept.get(id), get = looks[`../../districts/${id}/look.ts`]; if (was) return was; if (!get) throw new Error(`src/districts/${id} has no look.ts`);
  const [is, bodies, rooms] = await Promise.all([get().then((f) => f(o)), get().then(() => bodiesOf(id)), roomsOf(now.city)]), { x, y, z } = is.at ?? { x: 0, y: 0, z: 0 }, look = withRooms(is, rooms.filter((r) => r.group === id));
  /* (what it draws and gave no body: bodies.ts) */ const made: Looks = bodies.length ? { ...look, ground: { ...look.ground, solids: [...look.ground?.solids ?? [], ...open(bodies.map((b) => ({ ...b, x: b.x - x, y: b.y - y, z: b.z - z })), rooms.filter((r) => r.group === id), look.at)] } } : look; if (!made.end) kept.set(id, made); return made;
};
/** the districts whose looks are here, though they may not stand */
export const looksNow = (): string[] => [...kept.keys()];
/** he is far from it: whoever comes back has it loaded again. */
export const forgetsLook = (id: string): void => { kept.delete(id); };
/** every spot of every district, by '<id>/<name>' */
export const SPOTS: Readonly<Record<string, Mark>> = {};
const was = new Map<Card, Card>(), hears: (() => void)[] = [];
/** `f` now, and again each time the cards have changed: for whoever works something out of all of them */
export const settles = (f: () => void): void => { hears.push(f); f(); };
settles(() => { const all = SPOTS as Record<string, Mark>; for (const k of Object.keys(all)) delete all[k]; for (const c of CARDS) for (const [k, m] of Object.entries(c.spots)) all[`${c.id}/${k}`] = m; });
let known: readonly string[] = [];
/** the missions behind the cards as they are now: with these, `settle` makes the same ones somewhere else, such as in a worker (shapes.ts) */
export const settledBy = (): readonly string[] => known;
let fought: ReadonlySet<string> = new Set();
/** is one of the missions that are fought in that district still before him? Until `settle` was called: no */
export const foughtIn = (id: string): boolean => fought.has(id);
/** The cards as they are for whoever has finished these missions (`after`). Asked as soon as his save is known and whenever a place opens; twice does no
 *  harm, and with another save it goes back */
export function settle(done: (mission: string) => boolean, cards: readonly Card[] = CARDS): void {
  known = [...new Set(cards.flatMap((c) => laters(c).filter((l) => done(l.mission)).map((l) => l.mission)))].sort();
  fought = new Set(cards.filter((c) => c.fought?.some((f) => !done(f.mission) && (!f.after || done(f.after)))).map((c) => c.id));
  for (const c of cards) {
    const all = laters(c); if (!all.length) continue; const first = was.get(c) ?? { ...c }, now: Partial<Card> = all.filter((l) => done(l.mission)).at(-1)?.card ?? {}; was.set(c, first);
    // (whatever one of its missions changes is as the last of them has it, and else as the card itself does: nothing of an earlier one stays)
    Object.assign(c, Object.fromEntries([...new Set(all.flatMap((l) => Object.keys(l.card)))].map((k) => [k, (k in now ? now : first)[k as keyof Card]])));
  }
  for (const f of hears) f();
}
