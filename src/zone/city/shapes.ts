// The shapes of a district, drawn in a worker while he is still somewhere else. At the square that is 1.7 s of reckoning that would stand in the way of
// the picture, and as a finished file it would be 12 MB. So a district's look comes in two files:
//
//   src/districts/<id>/shapes.ts   export const shapes: Shapes = ({ phone }) => { const { things: _, ...s } = streetShapes(PLAN, …); …; return { ...s, ground: { solids } }; }
//                                  all that draws and reckons: streetShapes, paving, solids. No pictures, no `document`, no functions in what it returns
//   src/districts/<id>/look.ts     const s = await shapesOf(card.id, { phone }); return { ...s, things: [...streetThings(PLAN, s.prints), …], zone }
//                                  the three.js things, the pictures, the zone, and what moves
//
// The same function runs in both: in the worker if there is one, else here. What comes back is only to be looked at: nobody can draw on it any more.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { finely, parted, storeys, tilesOf } from '../../draw/tiles';
import { lasting } from '../../look/far/hand-over';
import { drawn, plain, type Plain } from '../../look/far/cells';
import type { Parted } from '../../look/market/states';
import type { Shape } from '../../look/parts/shape';
import type { StreetPrint } from '../../look/street/signs';
import { RANKS } from '../../core/hands';
import { SureWorker } from '../../core/sure-worker';
import { comes } from '../comes';
import now from '../../../pages/city/now.json';
import { didNotCome } from './again';
import { NEAR, SQUARE } from '../rooms/open/near';
import { beforeDoors } from './before-doors';
import { roomsOf } from './cuts';
import { CARDS, FENCE, foughtIn, settle, settledBy, type Looks } from './district';
import type { RoofRow } from './roofs';

export interface Drawn extends Pick<Looks, 'solids' | 'lamps'> { look: Omit<NonNullable<Looks['look']>, 'movers'>; /** where its zero lies in the city, if not at 0, 0, 0: the same as its look's (district.ts, Looks.at). The walking floors are felt from here (bake.ts) */ at?: Vec; ground: { solids: Solid[] }; /** the street's painted signs, for streetThings */ prints: StreetPrint[];
  /** What can move or change while he is there, each by its name: it is not cut into tiles, and stays the look's own */ loose?: { name: string; shape: Pick<Shape, 'triangles' | 'panes' | 'boards' | 'bills'> & { build(): THREE.BufferGeometry } }[];
  /** goods and cloth of which parts come and go (Kept.of) */ kept?: Record<string, Parted>; /** how all that stands */ standing?: [name: string, look: string][]; /** open rooms (cuts.ts) whose district tells the lens itself what hangs before their doors: nobody reads it out of the drawing (before-doors.ts) */ veiled?: readonly string[]; /** the heights its open rooms stand on, in its own metres: their goods are cut by these (`near`) */ floors?: readonly number[] }
/** `breaks`: a mission is fought there that he has before him (`fought` on its card), so what it changes has to come loose */
export interface For { readonly phone: boolean; readonly breaks?: boolean }
export type Shapes = (o: For) => Drawn;

/** m, the tiles in which a shape is drawn: its walls, and all the rest. `whole`: sails, a few great sheets over one place. They are never cut, however many triangles they have */
export const TILE = { walls: 32, rest: 80, whole: Infinity, near: SQUARE };
/** what has more triangles than this in one of them is cut finer, m */
const DENSE = { most: 25_000, fine: 24 };
// The long spans on the largest sections can give a shop's fittings a bounding box the size of the block.
const BLOCK = { ...DENSE, span: 6, packed: { most: 100_000, fine: 16 } };
type Kind = 'shapes' | 'green' | 'cloth' | 'awnings' | 'sails' | 'goods' | 'near' | 'rock' | 'wet';
const REST = ['green', 'cloth', 'awnings', 'sails', 'goods', 'near', 'rock', 'wet'] as const, sizeOf = (kind: Kind): number => (kind === 'shapes' ? TILE.walls : kind === 'sails' ? TILE.whole : TILE.rest);
interface Cut extends Pick<Shape, 'triangles' | 'panes' | 'boards' | 'bills'> { kind: Kind; name: string; tiles: Plain[] }
export interface Packed { cut: Cut[]; rest: Omit<Drawn, 'look' | 'prints' | 'loose' | 'kept'>; lens: NonNullable<Looks['look']>['lens']; prints: { name: StreetPrint['name']; at: number[] }[]; loose: Loose[]; kept: { name: string; g: Plain; parts: Parted['parts']; rows?: Parted['rows'] }[] }
interface Loose extends Pick<Shape, 'triangles' | 'panes' | 'boards' | 'bills'> { name: string; g: Plain }

/** as much of a Shape as is needed to put it into the picture */
class Ready { constructor(readonly tiles: THREE.BufferGeometry[], readonly triangles: number, readonly panes: Shape['panes'], readonly boards: Shape['boards'], readonly bills: Shape['bills']) {}
  build(): never { throw new Error('this shape is cut already (src/zone/city/shapes.ts): draw on it in the district\'s shapes.ts'); } }
const tiled = (g: THREE.BufferGeometry, size: number): THREE.BufferGeometry[] => (size === TILE.whole ? [g] : finely(g, size, size === TILE.walls && g.index && g.index.count / 3 > BLOCK.packed.most ? BLOCK : DENSE));
/** a shape in tiles, whoever cut it */
export const cut = (s: { build(): THREE.BufferGeometry }, size: number): THREE.BufferGeometry[] => (s instanceof Ready ? s.tiles : tiled(s.build(), size));
/** The same for a look that stays: what was drawn on the page is let go once it is cut. Its lists of numbers are four times as large as its tiles, and nobody draws on it any more */
export function cutIn(all: object, name: string, size: number): THREE.BufferGeometry[] { const of = all as Record<string, Shape>, s = of[name]!; if (!(s instanceof Ready)) of[name] = new Ready(cut(s, size), s.triangles, s.panes, s.boards, s.bills) as unknown as Shape; return name === 'wet' ? over(cut(of[name]!, size)) : cut(of[name]!, size); }
/** Damp ground lies 3 mm over where it is drawn: nearly everywhere a dry floor runs on under it at the same height, and the two fought for every pixel */
const over = (tiles: THREE.BufferGeometry[]): THREE.BufferGeometry[] => { for (const g of tiles) if (!g.userData.over) { g.translate(0, .003, 0); g.userData.over = true; } return tiles; };

/** the small goods of the open rooms: by storeys, and then into small squares */
export const smalls = (g: THREE.BufferGeometry, floors: readonly number[] = []): THREE.BufferGeometry[] => storeys(g, floors.map((y) => y - .5)).flatMap((q) => tilesOf(q, TILE.near));
/** What is large among them (tables, shelves) stays at any distance, and so did a draw for every square it stood in, 38 in one picture: it goes with the walls */
export function apart(look: Drawn['look']): { walls: THREE.BufferGeometry; name: string; small: THREE.BufferGeometry } | null {
  const [name, first] = Object.entries(look.shapes)[0] ?? []; if (!look.near?.triangles || !first?.triangles) return null; const near = look.near.build(), { stay, go } = lasting(near, NEAR); if (!stay.length || !go.length) return null;
  const [large, small] = parted(near, [stay, go]) as [THREE.BufferGeometry, THREE.BufferGeometry], walls = mergeGeometries([first.build(), large]); return walls ? { walls, name: name!, small } : null;
}
/** what the worker sends: arrays only. One shape after the other, and what is packed is let go before the next is: `look` has none of them left afterwards */
export function pack({ look, prints, loose = [], kept = {}, ...rest }: Drawn): Packed {
  const two = apart(look), made = (kind: Kind, name: string, s: Shape): THREE.BufferGeometry => (two && kind === 'near' ? two.small : two && kind === 'shapes' && name === two.name ? two.walls : s.build());
  const one = (kind: Kind, name: string, s: Shape): Cut => ({ kind, name, triangles: two && (kind === 'near' || (kind === 'shapes' && name === two.name)) ? made(kind, name, s).index!.count / 3 : s.triangles, panes: s.panes, boards: s.boards, bills: s.bills, tiles: s.triangles ? (kind === 'near' ? smalls(made(kind, name, s), rest.floors) : tiled(made(kind, name, s), sizeOf(kind))).map(plain) : [] });
  const takes = (from: object, name: string): Shape => { const all = from as Record<string, Shape>, s = all[name]!; delete all[name]; return s; };
  return { cut: [...Object.keys(look.shapes).map((name) => one('shapes', name, takes(look.shapes, name))), ...REST.flatMap((k) => (look[k] ? [one(k, k, takes(look, k))] : []))], rest, lens: look.lens, prints: prints.map(({ name, at }) => ({ name, at: at.toArray() })),
    loose: loose.map(({ name, shape: s }) => ({ name, triangles: s.triangles, panes: s.panes, boards: s.boards, bills: s.bills, g: plain(s.build()) })), kept: Object.entries(kept).map(([name, { g, ...parts }]) => ({ name, g: plain(g), ...parts })) };
}
/** the buffers in it, which change hands instead of being copied */
export const buffers = (p: Packed): ArrayBuffer[] => [...new Set([...p.cut.flatMap((c) => c.tiles), ...p.loose.map((q) => q.g), ...p.kept.map((q) => q.g)].flatMap((t) => [t.index.buffer, ...t.attrs.map((a) => a.array.buffer)]))] as ArrayBuffer[];
export function unpack({ cut: all, rest, lens, prints, loose, kept }: Packed): Drawn {
  const made = all.map((c) => [c, new Ready(c.tiles.map(drawn), c.triangles, c.panes, c.boards, c.bills) as unknown as Shape] as const), of = (k: Kind): [string, Shape][] => made.filter(([c]) => c.kind === k).map(([c, s]) => [c.name, s]);
  return { ...rest, look: { shapes: Object.fromEntries(of('shapes')), ...Object.fromEntries(REST.flatMap(of)), lens }, prints: prints.map(({ name, at }) => ({ name, at: new THREE.Matrix4().fromArray(at) })),
    ...(loose.length && { loose: loose.map(({ name, g, ...s }) => ({ name, shape: { ...s, build: () => drawn(g) } })) }), ...(kept.length && { kept: Object.fromEntries(kept.map(({ name, g, ...parts }) => [name, { g: drawn(g), ...parts }])) }) };
}

const here = import.meta.glob<Shapes>('../../districts/*/shapes.ts', { import: 'shapes' }), path = (id: string): string => `../../districts/${id}/shapes.ts`;
export const hasShapes = (id: string): boolean => path(id) in here;
/** `done`, `fence`: a worker has cards of its own, and knows neither his save nor the page's address */
export interface Wish extends For { id: string; n: number; done: readonly string[]; fence: boolean }
/** in the worker, before it draws: the same cards as on the page. A district may ask whether its neighbour is open */
export function asThere({ done, fence }: Pick<Wish, 'done' | 'fence'>): void { settle((m) => done.includes(m)); if (!fence) for (const c of CARDS) Object.assign(c, { open: undefined }); }
/** things on roofs as they look from near by, or the clothes on their lines (roof-shapes.ts) */
export interface RoofWish { n: number; roofs: readonly RoofRow[]; what: 'things' | 'clothes' }
export interface Answer { n: number; made?: Packed; roofs?: Plain; wrong?: string }

interface Waits { yes(a: Answer): void; no(e: Error): void }
/** one worker, and who waits for it */ interface Hand { worker: SureWorker; waits: Map<number, Waits> }
/** Those at work. Where he comes in up to four districts are waited for, and one worker drew them one after the other: 2.2 s at the square, of which its own shapes are 1.4 (23 December 2026) */
const hands: Hand[] = [], made = new Map<string, Promise<Drawn>>(); let last = 0;
/** so many at once: each has a script and lists of its own, which a phone has no room for */
const most = (phone: boolean): number => (phone ? 1 : Math.max(1, Math.min(3, Math.floor(((globalThis.navigator as Navigator | undefined)?.hardwareConcurrency ?? 4) / 4))));
/** once nobody waits for it, a worker and its memory go */
const ends = (h: Hand, e?: Error): void => { if (e) { for (const w of h.waits.values()) w.no(e); h.waits.clear(); } if (h.waits.size) return; h.worker.terminate(); const i = hands.indexOf(h); if (i >= 0) hands.splice(i, 1); };
function begins(): Hand {
  const h: Hand = { worker: new SureWorker(() => new Worker(new URL('./shapes-worker.ts', import.meta.url), { type: 'module' }), RANKS.shapes), waits: new Map() }; hands.push(h);
  h.worker.onmessage = ({ data }: MessageEvent<Answer>) => { const w = h.waits.get(data.n); h.waits.delete(data.n); if (data.wrong === undefined) w?.yes(data); else w?.no(new Error(data.wrong)); ends(h); }; h.worker.onerror = (e) => { ends(h, new Error(e.message || 'the worker for shapes did not start')); }; return h;
}
/** (the script of a district that a worker asks for can break off too: then it is asked for again, by another worker if this one has gone meanwhile) */
const sends = (wish: (n: number) => Wish | RoofWish, phone: boolean): Promise<Answer> => comes(() => sendsOnce(wish, phone), [500, 2000, 5000]);
function sendsOnce(wish: (n: number) => Wish | RoofWish, phone: boolean): Promise<Answer> {
  if (typeof Worker === 'undefined') return Promise.reject(new Error('no workers here'));
  /* (whoever is at work already is taken only when there may be no more) */ const h = hands.length < most(phone) ? begins() : hands.reduce((a, b) => (b.waits.size < a.waits.size ? b : a));
  return new Promise((yes, no) => { const n = ++last; h.waits.set(n, { yes, no }); h.worker.postMessage(wish(n)); });
}
const asks = async (id: string, { phone, breaks }: For): Promise<Packed> => (await sends((n) => ({ id, phone, ...(breaks && { breaks }), n, done: settledBy(), fence: FENCE }), phone)).made!;
/** see RoofWish. Without a worker there is none of it, and the plain boxes stay */
export const roofsDrawn = async (roofs: readonly RoofRow[], what: RoofWish['what'], phone: boolean): Promise<THREE.BufferGeometry> => drawn((await sends((n) => ({ n, roofs, what }), phone)).roofs!);
/** the districts whose shapes are here */
export const drawnNow = (): string[] => [...new Set([...made.keys()].map((k) => k.split(' ')[0]!))];
/** he is far from it: up to 60 MB each, and the worker draws them again if he comes back */
export const forgetsShapes = (id: string): void => { for (const k of made.keys()) if (k.startsWith(`${id} `)) made.delete(k); };
/** The shapes of a district: made once, and kept until `forgetsShapes`. Ask a little early (dress.ts), and they are there when he comes */
export function shapesOf(id: string, { phone, breaks = foughtIn(id) }: For): Promise<Drawn> {
  const key = [id, phone, ...(breaks ? ['breaks'] : []), ...settledBy()].join(' '); let p = made.get(key); if (p) return p; forgetsShapes(id); /* (as they were before a mission changed the cards) */
  p = asks(id, { phone, breaks }).then(unpack, async (e: unknown) => { if (typeof Worker !== 'undefined') console.warn(`the shapes of ${id} are made on the page:`, e); if (didNotCome(e)) dispatchEvent(new Event('filegone')); /* (the page can't see what a worker missed: pages/one/newer.ts) */ const [draws, rooms] = await Promise.all([here[path(id)]!(), roomsOf(now.city)]); return beforeDoors(draws({ phone, breaks }), rooms, id); });
  made.set(key, p); p.catch(() => { made.delete(key); }); return p;
}
