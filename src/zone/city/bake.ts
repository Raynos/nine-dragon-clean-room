// The walking floors of the city's open parts, felt out of its colliders once and packed (tools/zone/ways.mjs): what enemies find their
// way by. Only the parts that are open: the whole city would be many times what a file in the repo may weigh.
import type { Vec } from '../../core/hook';
import now from '../../../pages/city/now.json';
import places from '../../../pages/city/places.json';
import { Physics } from '../../core/physics';
import { Place, type Solid } from '../../core/place';
import { cellOf, type CellId } from '../../core/space';
import { Cells } from '../../page/cells';
import { builtCity, type Packed } from '../../page/city-file';
import { bakeColumn } from '../../ways/bake';
import { Ways, packWays } from '../../ways/bundle';
import { gatesOf, type Gates } from '../../ways/gates';
import { TileNav } from '../../ways/nav';
import type { Tile } from '../../ways/tiles';
import type { Lane } from '../../ground/feel';
import { bodyOf, type Row } from './bodies';
import { hollowed, ROOMS } from './cuts-now';
import { EVERY, withRooms, type Box, type Card } from './district';
import type { Land } from './land';
import type { Drawn, Shapes } from './shapes';
import { undress } from './undress';

type Column = { i: number; k: number; lo: number; hi: number };
/** the start square and the market halls under it, whether they have a card yet or not */
const FIRST: readonly Box[] = [{ min: { x: -30, y: 226, z: 82 }, max: { x: 32, y: 251, z: 146 } }];
/** where enemies may walk in this district: what its card says he may walk, or else the whole of it */
const wide = ({ walk, box }: Card): readonly Box[] => walk ?? [box];
/** the columns of cells these boxes touch, each from its lowest cell to its highest (64 m each, numbered as in core/space.ts) */
export function columns(boxes: readonly Box[]): Column[] {
  const all = new Map<string, Column>(), of = (p: Vec): number[] => cellOf(p.x, p.y, p.z).split(',').map(Number);
  for (const { min, max } of boxes) { const [a, lo, c] = of(min) as [number, number, number], [b, hi, d] = of(max) as [number, number, number]; for (let i = a; i <= b; i++) for (let k = c; k <= d; k++) {
    const was = all.get(`${i},${k}`);
    if (was) { was.lo = Math.min(was.lo, lo); was.hi = Math.max(was.hi, hi); } else all.set(`${i},${k}`, { i, k, lo, hi });
  } }
  return [...all.values()];
}
/** What a district itself lays down to walk on, or sets in the way, where the city's own floor isn't enough (Coffin Row's boards over the joints of its road): the same
 *  solids that its look gives the game, in the city's metres, and without anything that needs a page */
const OWN = Object.values(import.meta.glob<{ floors(): Solid[]; /** its stairs that are too narrow for the grid (../../ground/feel.ts) */ lanes?: readonly Lane[] }>('../../districts/*/floors.ts', { eager: true })), LANES = OWN.flatMap((d) => d.lanes ?? []);
/** and what it draws and only a tool gave a body: shop tables, stalls, railings (./bodies.ts). They hold him, so a way through one is none */
const BODIES = Object.entries(import.meta.glob<readonly Row[]>('./bodies/*/*.json', { eager: true, import: 'default' })).filter(([f]) => f.includes(`/${now.city}/`)).map(([, rows]) => rows.map(bodyOf));
/** And all else that an open district sets in for good, as its drawing gives it to the game (shapes.ts): 18 of them had no floors.ts, and the arrow led along inside their railings and through their houses.
 *  Not the unseen edges, that let him through from one side and hold him only in a mission */
export const SHAPES = import.meta.glob<Shapes>('../../districts/*/shapes.ts', { eager: true, import: 'shapes' });
/** in the city's metres. (Ten districts reckon in their own, and all their houses, railings and boards lay in a heap at 0, 0, 0: from Mrs Yiu's platform the arrow led down the shaft, 24 December) */
export const placed = ({ at = { x: 0, y: 0, z: 0 }, ground }: Pick<Drawn, 'at' | 'ground'>): Solid[] => ground.solids.filter((b) => !b.edge).map((b) => ({ ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z }));
/** A bridge, the station and a hoist extend more than a cell from their cards. Always take them. For every other card even its furthest solid plus the 3 m apron fits within one cell of its box (solids-in-place.test.ts). */
export const SPANS: ReadonlySet<string> = new Set(['dragon-gate', 'station-road', 'lantern-hoist']);
const drawn = new Map<string, Solid[]>();
function setIn(round: ReadonlySet<CellId>): Solid[] {
  const touches = (box: Box): boolean => {
    for (const { i, k, lo, hi } of columns([box])) for (let j = lo; j <= hi; j++) if (round.has(`${i},${j},${k}`)) return true;
    return false;
  };
  return EVERY.filter((c) => c.open && (SPANS.has(c.id) || touches(c.box))).flatMap(({ id }) => {
    const was = drawn.get(id); if (was) return was;
    const s = SHAPES[`../../districts/${id}/shapes.ts`]?.({ phone: false });
    const solids = s ? placed(withRooms(s, ROOMS.filter((r) => r.group === id))) : [];
    drawn.set(id, solids); return solids;
  });
}
/** what is baked: the first part, and every district that has a card, whether open, closed or still waiting */
export const OPEN: readonly Column[] = columns([...FIRST, ...EVERY.flatMap(wide)]);

/** All that stands in and round these columns, as he meets it in the game */
export async function standing(file: Packed, open: readonly Column[], land?: Land): Promise<Physics> {
  undress(file, EVERY); const built = builtCity(file, places); /* (with every room open: until its floor is felt nobody but he comes into one) */ built.geo.solids = hollowed(built.geo.solids); const cells = new Cells(built, land), phys = await Physics.create(), place = new Place(phys);
  // (what stands within 3 m of a column counts, so the cells round it are in as well)
  const round = new Set<CellId>(); for (const { i, k, lo, hi } of open) for (let a = i - 1; a <= i + 1; a++) for (let c = k - 1; c <= k + 1; c++) for (let j = lo - 1; j <= hi + 1; j++) round.add(`${a},${j},${c}`);
  for (const id of round) if (cells.has(id)) place.addCell(id, cells.solid(id));
  for (const own of OWN) phys.addStatic(hollowed(own.floors())); for (const rows of BODIES) phys.addStatic(hollowed(rows)); phys.addStatic(setIn(round));
  phys.refreshQueries(); return phys;
}
/** The floors of these columns, without the gates between them: several processes can each feel some */
export async function feel(file: Packed, open: readonly Column[]): Promise<Uint8Array<ArrayBuffer>> {
  const phys = await standing(file, open), tiles = new Map<CellId, Tile>();
  for (const { i, k, lo, hi } of open) for (const [id, t] of bakeColumn(phys, i, k, lo, hi, LANES)) tiles.set(id, t);
  return packWays({ tiles, gates: new Map() });
}
/** of a finished file only the floors of these columns: so a whole feeling goes out in portions */
export function only(file: Uint8Array<ArrayBuffer>, open: readonly Column[]): Uint8Array<ArrayBuffer> {
  const ways = new Ways(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)), tiles = new Map<CellId, Tile>(); for (const id of ways.ids) { const [i, , k] = id.split(',').map(Number), t = ways.tile(id); if (t && open.some((c) => c.i === i && c.k === k)) tiles.set(id, t); }
  return packWays({ tiles, gates: new Map() });
}
/** all parts in one file, with the gates from cell to cell */
export function join(parts: readonly Uint8Array<ArrayBuffer>[]): { file: Uint8Array<ArrayBuffer>; tiles: number; floors: number; gates: number } {
  const tiles = new Map<CellId, Tile>(), gates = new Map<CellId, Gates>(), nav = new TileNav();
  for (const p of parts) { const ways = new Ways(p.buffer.slice(p.byteOffset, p.byteOffset + p.byteLength)); for (const id of ways.ids) { const t = ways.tile(id); if (t) { tiles.set(id, t); nav.put(id, t); } } }
  for (const id of tiles.keys()) gates.set(id, gatesOf(nav, id));
  return { file: packWays({ tiles, gates }), tiles: tiles.size, floors: [...tiles.values()].reduce((n, t) => n + t.cm.length, 0), gates: [...gates.values()].reduce((n, g) => n + g.out.length, 0) };
}
