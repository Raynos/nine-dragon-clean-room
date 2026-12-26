// Which rooms may be cut out of the city's houses (cut.ts)? Asked beforehand by tools/zone/cuts.mjs, for each room in the list of the fronts. What fails any of these stays shut:
//
//   no-way       nobody gets to its door on foot, from the start or from a travel stop, and back again
//   walked       somebody walks where the room would be
//   used         a mission, a story, a gang or a person has a place in there, or right behind its walls
//   iron         an iron for his line hangs on what would be cut
//   roof         a floor somebody walks on lies closer over it than a ceiling is thick
//   askew, leans, shaped     one of the blocks it touches cannot be cut (cut.ts)
//
// Before a room is given up for its ceiling or for a neighbour that stands aslant into it, it is tried lower, less deep and narrower (`fit`): on the rings every house leans a little
// against the next. Rooms that share a block open together (`joined`).
import places from '../../../pages/city/places.json';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import type { CellId } from '../../core/space';
import { builtCity, type Packed } from '../../page/city-file';
import { Ways } from '../../ways/bundle';
import { TileNav } from '../../ways/nav';
import { hollows } from './bodies';
import { cutRooms, overlap, type Room, type Why } from './cut';
import { placed, SHAPES } from './bake';
import { EVERY, type Card } from './district';
import { undress } from './undress';

/** a room as the fronts give it: its door's foot on the wall, and the way out of it (degrees) */
export interface Wanted { readonly id: string; readonly cell: string; /** a district that opens it with its own walls; left out: its cell */ readonly group?: string; readonly door: readonly [number, number, number]; readonly turn: number; /** the opening in the front, m, `x` its middle beside the door's */ readonly hole: { readonly x: number; readonly wide: number; readonly high: number }; readonly box: Room['box'] }
export type Fault = 'no-way' | 'walked' | 'used' | 'iron' | 'roof' | Why;
export interface Judged { /** with the box that fits */ room: Room; /** m it lost: in height, depth and width */ less?: readonly [number, number, number]; readonly faults: Fault[]; /** what is in the way, in a word or two */ readonly by: string[] }

/** m: how far before the wall one stands at the door; what else counts as in the room, all round; how thick its ceiling has to be at least; the street's floor is left alone by so much */
const STANDS = 0.6, ROUND = 0.6, CEILING = 0.25, OVER = 0.02;
/** m: how much further than the iron itself its hold in the wall goes */ const HOLD = 0.6;

/** the box as it is cut: it begins a hair over the street */
export const roomFrom = ({ id, cell, box, group = cell }: Wanted): Room => ({ id, group, box: { ...box, y: box.y + OVER / 2, hy: box.hy - OVER / 2 } });

/** every piece of ground he gets to from there, on his feet, and from where he gets back */
export function reached(ways: Ways, nav: TileNav, from: readonly Vec[]): Set<string> {
  const next = new Map<string, Set<string>>(), back = new Map<string, Set<string>>(), put = (m: Map<string, Set<string>>, a: string, b: string): void => { const s = m.get(a); if (s) s.add(b); else m.set(a, new Set([b])); };
  for (const id of ways.ids) for (const g of ways.gates(id)?.out ?? []) { if (g.drop) continue; const a = `${id}/${g.from}`, b = `${g.cell}/${g.to}`; put(next, a, b); put(back, b, a); }
  const all = (m: Map<string, Set<string>>): Set<string> => { const seen = new Set(from.flatMap((p) => nav.pieceAt(p) ?? [])), todo = [...seen]; for (let k = todo.pop(); k !== undefined; k = todo.pop()) for (const n of m.get(k) ?? []) if (!seen.has(n)) { seen.add(n); todo.push(n); } return seen; };
  const there = all(next), home = all(back); return new Set([...there].filter((k) => home.has(k)));
}
/** how far a point lies outside the room, m, along the axis where it lies furthest out; below 0: inside */
export function outside({ box }: Room, p: Vec): { side: number; up: number } {
  const a = box.rot ? 2 * Math.atan2(box.rot.y, box.rot.w) : 0, c = Math.cos(a), s = Math.sin(a), dx = p.x - box.x, dz = p.z - box.z;
  return { side: Math.max(Math.abs(dx * c - dz * s) - box.hx, Math.abs(dx * s + dz * c) - box.hz), up: Math.abs(p.y - box.y) - box.hy };
}
/** m: how high, deep and wide a room has to stay, and in what steps it gives way */
const LEAST = { high: 2.5, deep: 2.2, beside: 0.1 } as const, LOWER = [0, 0.15, 0.3, 0.45] as const, SHORTER = [0, 0.4, 0.8, 1.2, 1.6, 2, 2.4] as const, NARROWER = [0, 0.15, 0.3, 0.45] as const;
/** The largest box within this one that `good` says yes to; it keeps its foot, its door and its place in the front. Null: none */
export function fit(w: Pick<Wanted, 'hole'>, room: Room, good: (r: Room) => boolean): { room: Room; less: [number, number, number] } | null {
  const { box } = room, a = box.rot ? 2 * Math.atan2(box.rot.y, box.rot.w) : 0, tries = LOWER.flatMap((h) => SHORTER.flatMap((d) => NARROWER.map((n): [number, number, number] => [h, d, n]))).filter(([h, d, n]) => 2 * box.hy - h >= LEAST.high && 2 * box.hz - d >= LEAST.deep && box.hx - n / 2 >= Math.abs(w.hole.x) + w.hole.wide / 2 + (n ? LEAST.beside : 0));
  const left = ([h, d, n]: readonly number[]): number => (2 * box.hy - h!) * (2 * box.hz - d!) * (2 * box.hx - n!);
  for (const less of tries.sort((p, q) => left(q) - left(p))) { const [h, d, n] = less, is: Room = { ...room, box: { ...box, x: box.x + Math.sin(a) * d / 2, y: box.y - h / 2, z: box.z + Math.cos(a) * d / 2, hx: box.hx - n / 2, hy: box.hy - h / 2, hz: box.hz - d / 2 } }; if (good(is)) return { room: is, less }; } return null;
}
/** rooms that go into one block get one name for their group: the first one's */
export function joined(solids: readonly Solid[], rooms: readonly Room[]): Room[] {
  const to = new Map<string, string>(), top = (g: string): string => { let k = g; while (to.has(k)) k = to.get(k)!; return k; };
  for (;;) { const now = rooms.map((r) => ({ ...r, group: top(r.group) })), by = new Map(now.map((r) => [r.id, r])), told = cutRooms(solids.map((b) => ({ ...b })), now), more = told.left.filter((l) => l.why === 'shared'); if (!more.length) return now; let any = false;
    for (const l of more) { const mine = top(by.get(l.room)!.group), others = now.filter((r) => r.id !== l.room && overlap(r.box, l.at as Room['box'])); for (const o of others) { const g = top(o.group); if (g !== top(mine)) { to.set(top(mine), g); any = true; } } } if (!any) return now; }
}
export interface Asks { file: Packed; ways: ArrayBuffer; rooms: readonly Wanted[]; /** places that somebody needs, and who */ uses: readonly (Vec & { who: string })[]; irons: readonly (readonly number[])[]; /** the solids of the districts that open rooms, city metres */ own?: readonly Solid[] }

export function judge({ file, ways: bytes, rooms: wanted, uses, irons, own = [] }: Asks): { all: Judged[]; solids: Solid[] } {
  undress(file, EVERY); const { solids } = builtCity(file, places as never).geo; hollows(solids); /* (and what those districts have set in themselves) */ solids.push(...own.map((b) => ({ ...b })));
  const ways = new Ways(bytes), nav = new TileNav(); for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id as CellId, t); }
  const stops = [...(places as readonly { at: readonly number[] }[]).map(({ at: [x, y, z] }) => ({ x: x!, y: y!, z: z! })), ...EVERY.flatMap((c) => (c.open ? Object.keys(c.stops ?? {}).flatMap((s) => { const m = c.spots?.[s]; return m ? [m.at] : []; }) : []))], near = reached(ways, nav, stops);
  /** does a floor somebody walks on lie on this ceiling? */
  const under = ({ box }: Room): boolean => { const t = box.rot ? 2 * Math.atan2(box.rot.y, box.rot.w) : 0, c = Math.cos(t), s = Math.sin(t), top = box.y + box.hy; for (let u = -box.hx + 0.3; u <= box.hx - 0.3; u += 0.4) for (let v = -box.hz + 0.2; v <= box.hz - 0.2; v += 0.4) for (const h of [0, 0.1, CEILING]) { const f = nav.nearest({ x: box.x + u * c + v * s, y: top + h, z: box.z - u * s + v * c }, 0.25); if (f && f.y > top - 0.05 && f.y < top + CEILING) return true; } return false; };
  const all: Judged[] = wanted.map((w) => {
    const room = roomFrom(w), faults = new Set<Fault>(), by: string[] = [], a = (w.turn * Math.PI) / 180, [x, y, z] = w.door, stand = { x: x + Math.sin(a) * STANDS, y: y + 0.1, z: z + Math.cos(a) * STANDS }, floor = nav.nearest(stand, 0.7), { box } = room;
    const piece = floor && Math.abs(floor.y - y) < 0.45 ? nav.pieceAt(floor) : null; if (!piece || !near.has(piece)) { faults.add('no-way'); by.push(piece ? 'a floor nobody gets to' : 'no floor before it'); }
    const t = box.rot ? 2 * Math.atan2(box.rot.y, box.rot.w) : 0, c = Math.cos(t), s = Math.sin(t); for (let u = -box.hx + 0.3; u <= box.hx - 0.3; u += 0.4) for (let v = -box.hz + 0.2; v <= box.hz - 0.5; v += 0.4) {
      const at = { x: box.x + u * c + v * s, z: box.z - u * s + v * c }, foot = box.y - box.hy; if (nav.nearest({ ...at, y: foot + 1 }, 0.25)) { const f = nav.nearest({ ...at, y: foot + 1 }, 0.25)!; if (f.y > foot - 0.3) faults.add('walked'); }
    }
    for (const p of uses) { if (Math.abs(p.x - box.x) > 12 || Math.abs(p.z - box.z) > 12) continue; const o = outside(room, p); if (o.side < ROUND && o.up < 0.5) { /* (before its door is not in it) */ const out = (p.x - x) * Math.sin(a) + (p.z - z) * Math.cos(a); if (out > 0.05) continue; faults.add('used'); by.push(p.who); } }
    for (const [ix, iy, iz] of irons) { const o = outside(room, { x: ix!, y: iy!, z: iz! }); if (o.side < HOLD && o.up < HOLD) { faults.add('iron'); by.push(`iron ${ix} ${iy} ${iz}`); } }
    return { room, faults: [...faults], by };
  });
  // the blocks themselves, and the ceiling: a room that is only too large gives way
  const S = 16, squares = new Map<string, Solid[]>(), square = (x: number, z: number): string => `${Math.floor(x / S)},${Math.floor(z / S)}`; for (const b of solids) { const r = Math.hypot(b.hx, b.hy * (b.rot ? 1 : 0), b.hz); for (let i = Math.floor((b.x - r) / S); i <= Math.floor((b.x + r) / S); i++) for (let k = Math.floor((b.z - r) / S); k <= Math.floor((b.z + r) / S); k++) { const id = `${i},${k}`, l = squares.get(id); if (l) l.push(b); else squares.set(id, [b]); } }
  all.forEach((q, i) => {
    if (q.faults.length) return; const { room } = q, r = Math.hypot(room.box.hx, room.box.hz), near = new Set<Solid>(); for (const x of [-r, 0, r]) for (const z of [-r, 0, r]) for (const b of squares.get(square(room.box.x + x, room.box.z + z)) ?? []) if (!b.edge && overlap(b, room.box)) near.add(b);
    const cuts = (is: Room): boolean => !cutRooms([...near].map((b) => ({ ...b })), [is]).left.length, is = fit(wanted[i]!, room, (x) => cuts(x) && !under(x)); if (is) { q.room = is.room; if (is.less.some((v) => v)) q.less = is.less; } else if (under(room) && cuts(room)) q.faults.push('roof');
  });
  const fits = all.filter((q) => !q.faults.length), names = new Map(joined(solids, fits.map((q) => q.room)).map((x) => [x.id, x.group])); for (const q of fits) q.room = { ...q.room, group: names.get(q.room.id)! };
  // whoever cannot be cut goes, and without them it is asked again, until all that is left can be
  for (let good = fits; ; good = good.filter((q) => !q.faults.length)) {
    const told = cutRooms(solids.map((b) => ({ ...b })), good.map((q) => q.room)); if (!told.left.length) break;
    for (const l of told.left) { const q = good.find((g) => g.room.id === l.room)!; if (!q.faults.includes(l.why)) q.faults.push(l.why); q.by.push(`${l.why}${l.turn === undefined ? '' : ` ${l.turn.toFixed(1)}`} ${[l.at.hx, l.at.hy, l.at.hz].map((v) => (v * 2).toFixed(2)).join('x')}`); }
  }
  return { all, solids };
}

/** A room of which only the box is known (a district's): its door is in the middle of the box's side to +z */
export function wantedFrom({ id, group, box }: Room): Wanted { const a = box.rot ? 2 * Math.atan2(box.rot.y, box.rot.w) : 0; return { id, cell: group, group, door: [box.x + Math.sin(a) * box.hz, box.y - box.hy, box.z + Math.cos(a) * box.hz], turn: (a * 180) / Math.PI, hole: { x: 0, wide: Math.min(1.2, box.hx * 1.5), high: 2.2 }, box }; }
export const ownSolids = (ids: readonly string[]): Solid[] => ids.flatMap((id) => { const s = SHAPES[`../../districts/${id}/shapes.ts`]?.({ phone: false }); return s ? placed(s).filter((b) => !b.inside) : []; });
/** every place a card names, whoever needs it */
export function namedBy(cards: readonly Card[]): (Vec & { who: string })[] {
  const out: (Vec & { who: string })[] = [], boxes = new Set(['box', 'covers', 'walk', 'gone', 'unpainted', 'unseen', 'later', 'carved', 'leaps']), deep = (v: unknown, who: string, d = 0): void => { if (!v || typeof v !== 'object' || d > 6) return; const o = v as Record<string, unknown>; if (typeof o.x === 'number' && typeof o.y === 'number' && typeof o.z === 'number') { out.push({ x: o.x, y: o.y, z: o.z, who }); return; } for (const [k, q] of Object.entries(o)) if (!boxes.has(k)) deep(q, who, d + 1); };
  for (const c of cards) deep(c, `the card of ${c.id}`); return out;
}
