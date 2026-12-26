// Small ledges he can fall on to from a street, a stair or a camp above, and whether his real body gets off them again (ledges.mjs). On 24 December a fight threw him on to one 7 m under
// Station Road; every edge with a deep drop was tried by then, but nobody had asked what becomes of him where he comes to lie half-way down.
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Vec } from '../../src/core/hook';
import { G_PLATFORM, G_WORLD, Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import type { CellId } from '../../src/core/space';
import { DIRS } from '../../src/ground/flat-nav';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { Cells } from '../../src/page/cells';
import { builtCity, type Packed } from '../../src/page/city-file';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { bodyOf, type Row } from '../../src/zone/city/bodies';
import { CARDS, laters } from '../../src/zone/city/district';
import { unpackLand } from '../../src/zone/city/land';
import { undress } from '../../src/zone/city/undress';
import { hollowed } from '../../src/zone/city/cuts-now';

/** m: so much lower counts as a fall; so far out from the edge he is thrown; between two places that are asked; what he leaps over at the edge */
const LOW = 1.5, FAR = [.5, .8, 1.1, 1.5, 2, 2.6, 3.3, 4.1, 5] as const, GRID = .5, OVER = 1.9;
/** m: a floor he walks on so near the place is that floor; so far from where he lay he is away */
const FLOOR = .55, AWAY = 6;
/** cells of 64 m, as in core/space.ts */
const CELL = 64, MID = 4, OWN = import.meta.glob<{ floors(): Parameters<Physics['addStatic']>[0] }>('../../src/districts/*/floors.ts', { eager: true });
/** (all at once: the runner is shut by the time the city is made) */ const BODIES = import.meta.glob<readonly Row[]>('../../src/zone/city/bodies/*/*.json', { eager: true, import: 'default' });
export interface Ledge { /** where his body comes to lie when he falls there from the edge itself, and how, if he does not get off */ lies?: Vec & { how: string }; /** where he comes to lie */ at: Vec; /** the floor he fell from */ from: Vec; /** places of half a metre by half a metre */ size: number; /** he got off, and how; or null */ out: string | null }

export function city(file: Packed, ways: ArrayBuffer, land: ArrayBuffer) {
  undress(file); const rock = unpackLand(land), built = builtCity(file, places as never), cells = new Cells({ ...built, geo: { ...built.geo, solids: hollowed(built.geo.solids) } }, rock), all = new Ways(ways), nav = new TileNav(); for (const id of all.ids) { const t = all.tile(id); if (t) nav.put(id, t); }
  const open = CARDS.filter((c) => c.open || laters(c).some((l) => l.card.open)), walked = new Set<number>(), todo: number[] = [];
  for (const c of open) for (const { at } of [...Object.values(c.spots), ...c.ways ?? [], ...c.joins ?? []]) { const f = nav.nearestId(at, 1.5); if (f >= 0 && !walked.has(f)) { walked.add(f); todo.push(f); } }
  while (todo.length) for (const g of [...nav.beside(todo.pop()!)]) if (g >= 0 && !walked.has(g)) { walked.add(g); todo.push(g); }
  const columns = new Map<string, number[]>(); for (const f of walked) { const p = nav.point(f), k = `${Math.floor(p.x / CELL) + MID},${Math.floor(p.z / CELL) + MID}`; const is = columns.get(k); if (is) is.push(f); else columns.set(k, [f]); }
  const own = open.flatMap(({ id }) => [...OWN[`../../src/districts/${id}/floors.ts`]?.floors() ?? [], ...(BODIES[`../../src/zone/city/bodies/${now.city}/${id}.json`] ?? []).map(bodyOf)]);
  return { cells, nav, walked, columns, own };
}
type City = ReturnType<typeof city>;

const key = (x: number, y: number, z: number): string => `${Math.round(x / GRID)},${Math.round(y / GRID)},${Math.round(z / GRID)}`;
/** every ledge under the edges of one column's floors */
export async function ledgesIn({ cells, nav, walked, columns, own }: City, name: string, only?: { at: Vec; r: number }): Promise<{ ledges: Ledge[]; edges: number }> {
  const [i, k] = name.split(',').map(Number) as [number, number], phys = await Physics.create(), place = new Place(phys), mine = columns.get(name) ?? [];
  for (const id of cells.ids) { const [a, , c] = id.split(',').map(Number) as [number, number, number]; if (Math.abs(a - i) <= 1 && Math.abs(c - k) <= 1) place.addCell(id as CellId, cells.solid(id)); }
  const x0 = (i - MID) * CELL, z0 = (k - MID) * CELL, near = own.filter((b) => { const r = Math.hypot(b.hx, b.hy, b.hz) + 20; return b.x + r > x0 && b.x - r < x0 + CELL && b.z + r > z0 && b.z - r < z0 + CELL; }); phys.addStatic(near); phys.step(); phys.refreshQueries();
  const mask = G_WORLD | G_PLATFORM, ray = (x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number) => phys.cast(x, y, z, dx, dy, dz, max, mask);
  /** one of the floors he walks on, and nothing solid between */
  const floor = (p: Vec, r = FLOOR): boolean => { const f = nav.nearestId(p, r); if (f < 0 || !walked.has(f)) return false; const q = nav.point(f), l = Math.hypot(q.x - p.x, q.z - p.z); return Math.abs(q.y - p.y) < .6 && (l < .05 || !ray(p.x, p.y + .9, p.z, (q.x - p.x) / l, 0, (q.z - p.z) / l, l)); };
  const places = new Map<string, { at: Vec; from: Vec }>(); let edges = 0;
  for (const f of mine) {
    const p = nav.point(f); if (only && Math.hypot(p.x - only.at.x, p.z - only.at.z) > only.r) continue; const beside = [...nav.beside(f)];
    DIRS.slice(0, 4).forEach(([ox, oz], side) => {
      if (beside[side]! >= 0) return; edges++;
      const free = ray(p.x, p.y + OVER, p.z, ox, 0, oz, FAR.at(-1)!)?.t ?? Infinity;
      for (const d of FAR) {
        if (d > free - .3) break; const x = p.x + ox * d, z = p.z + oz * d, hit = ray(x, p.y + OVER, z, 0, -1, 0, 262); if (!hit) continue; const y = p.y + OVER - hit.t;
        if (p.y - y < LOW || places.has(key(x, y, z)) || floor({ x, y, z })) continue; places.set(key(x, y, z), { at: { x, y, z }, from: p });
      }
    });
  }
  const left = new Set(places.values()), ledges: Ledge[] = [];
  for (const first of left) {
    left.delete(first); const group = [first]; for (const a of group) for (const b of left) if (Math.abs(a.at.x - b.at.x) < .8 && Math.abs(a.at.z - b.at.z) < .8 && Math.abs(a.at.y - b.at.y) < .55) { left.delete(b); group.push(b); }
    // (its middle, and both ends of it: at one end he may get away and at the other not, and then he only has to walk there)
    const by = [...group].sort((a, b) => a.at.x + a.at.z - b.at.x - b.at.z), tries = [...new Set([by[by.length >> 1]!, by[0]!, by.at(-1)!])]; let out: string | null = null;
    for (const t of tries) if ((out = off(place, t.at, t.from, floor))) break;
    // (a gap so narrow that only a ray gets down there holds nobody: so from the edge itself, as he would fall, and then from where his body comes to lie)
    const note: Partial<Ledge> = {}; if (!out) for (const t of tries) if ((out = off(place, t.at, t.from, floor, true, note))) break;
    ledges.push({ ...(!out && note), at: tries[0]!.at, from: tries[0]!.from, size: group.length, out });
  }
  phys.world.free(); return { ledges, edges };
}

const HOW: Readonly<Record<string, readonly (readonly [number, number])[]>> = { walks: [], leaps: [[12, 18]], 'leaps twice': [[12, 18], [32, 38]], 'leaps and holds': [[12, 80]] };
/** He falls there from a little above, lies still, and then tries: in twelve directions on foot, with one leap, with two, and with the umbrella */
function off(place: Place, at: Vec, from: Vec, floor: (p: Vec) => boolean, whole = false, note?: Partial<Ledge>): string | null {
  const start = { x: at.x, y: whole ? from.y + .3 : Math.min(from.y, at.y + 2.5), z: at.z }, h = new Climber(place, start, 0), pad = new CodePad(), look = { yaw: 0, pitch: 0 }; h.roams = true;
  for (let t = 0, still = 0; whole ? t < 40 && still < 1.2 : t < 1.4; t += M.tick) { const { y } = h.pos; pad.now += M.tick; pad.world(0, 0, look); h.tick(pad, look); place.phys.step(); still = Math.abs(h.pos.y - y) < .002 ? still + M.tick : 0; }
  const lies = { ...h.pos }; if (!whole && (Math.hypot(lies.x - at.x, lies.z - at.z) > 2 || lies.y < at.y - 1.5)) return 'slides off'; if (note) note.lies = { ...lies, how: h.dead ? 'dead' : h.grounded ? 'on his feet' : h.st };
  if (whole && !comes(place, at, from, lies)) return 'nobody gets there'; if (h.dead) return null; if (h.grounded && floor(lies)) return 'a floor';
  for (const [how, press] of Object.entries(HOW)) for (let q = 0; q < 12; q++) {
    const s = Math.sin(q * Math.PI / 6), c = Math.cos(q * Math.PI / 6), h = new Climber(place, { ...lies, y: lies.y + .05 }, 0), pad = new CodePad(), look = { yaw: Math.atan2(s, c) + Math.PI, pitch: 0 }; h.roams = true;
    for (let n = 0; n * M.tick < 5; n++) {
      pad.now += M.tick; pad.world(n > 6 ? s : 0, n > 6 ? c : 0, look); for (const [on, off] of press) { if (n % 100 === on) pad.press('jump'); if (n % 100 === off) pad.release('jump'); }
      h.tick(pad, look); place.phys.step(); if (h.dead) break; if (Math.hypot(h.pos.x - lies.x, h.pos.y - lies.y, h.pos.z - lies.z) > AWAY || (n % 10 === 9 && h.heldFast && Math.hypot(h.pos.x - lies.x, h.pos.z - lies.z) > .5 && floor(h.pos))) return `${how} ${q * 30}`;
    }
  }
  return null;
}
/** Does his body get down to where he lay at all from the edge? Set down in a gap narrower than he is he hangs between its walls, and that looks like a trap: so he walks off the edge towards it, runs, and leaps */
function comes(place: Place, at: Vec, from: Vec, lies: Vec): boolean {
  const yaw = Math.atan2(at.x - from.x, at.z - from.z);
  for (const aside of [0, -.35, .35]) for (const back of [0, 1.5]) for (const leap of [false, true]) {
    const s = Math.sin(yaw + aside), c = Math.cos(yaw + aside), h = new Climber(place, { x: from.x - s * back, y: from.y + .05, z: from.z - c * back }, 0), pad = new CodePad(), look = { yaw: yaw + aside + Math.PI, pitch: 0 }; h.roams = true;
    for (let n = 0; n * M.tick < 12; n++) {
      const on = n > 6 && Math.hypot(h.pos.x - from.x + s * back, h.pos.z - from.z + c * back) < back + Math.hypot(at.x - from.x, at.z - from.z); pad.now += M.tick; pad.world(on ? s : 0, on ? c : 0, look); if (leap && n === 14) pad.press('jump'); if (leap && n === 22) pad.release('jump');
      h.tick(pad, look); place.phys.step(); if (Math.hypot(h.pos.x - lies.x, h.pos.y - lies.y, h.pos.z - lies.z) < .5) return true; if (h.dead) break;
    }
  }
  return false;
}

export interface Island { at: Vec; /** floors of half a metre in this piece of ground */ size: number; /** how he gets back to the ways he walks on, and where he lands there; or null */ out: string | null; /** if not: other ground he lands on */ else?: string }
/** Pieces of ground with no way on foot to the rest (wherever he came there from: the hook, the umbrella, a flight): does his body get back to the ways he walks on, over any edge of it, on foot, with leaps, or climbing? */
export async function leaves({ cells, nav, walked, own }: City, name: string, spots: readonly Vec[]): Promise<Island[]> {
  const [i, k] = name.split(',').map(Number) as [number, number], phys = await Physics.create(), place = new Place(phys);
  for (const id of cells.ids) { const [a, , c] = id.split(',').map(Number) as [number, number, number]; if (Math.abs(a - i) <= 1 && Math.abs(c - k) <= 1) place.addCell(id as CellId, cells.solid(id)); }
  const x0 = (i - MID) * CELL, z0 = (k - MID) * CELL; phys.addStatic(own.filter((b) => { const r = Math.hypot(b.hx, b.hy, b.hz) + 40; return b.x + r > x0 && b.x - r < x0 + CELL && b.z + r > z0 && b.z - r < z0 + CELL; })); phys.step(); phys.refreshQueries();
  const id = (p: Vec): number => { const f = nav.nearestId(p, FLOOR); return f >= 0 && Math.abs(nav.point(f).y - p.y) < .6 ? f : -1; }, out: Island[] = [];
  for (const at of spots) {
    const start = nav.nearestId(at, 1); if (start < 0) { out.push({ at, size: 0, out: 'no floor there' }); continue; }
    const piece = new Set([start]); for (const f of piece) { if (piece.size > 6000) break; for (const g of nav.beside(f)) if (g >= 0) piece.add(g); }
    if ([...piece].some((f) => walked.has(f))) { out.push({ at, size: piece.size, out: 'a way on foot' }); continue; }
    const rim = [...piece].flatMap((f) => { const b = [...nav.beside(f)]; return DIRS.slice(0, 4).flatMap(([x, z], s) => (b[s]! < 0 ? [{ f, x, z }] : [])); }), some = rim.filter((_, n) => n % Math.max(1, Math.floor(rim.length / 24)) === 0); let way: string | null = null; const lands = new Map<string, number>();
    tries: for (const [how, press] of Object.entries(HOW)) for (const { f, x, z } of some) {
      const p = nav.point(f), h = new Climber(place, { ...p, y: p.y + .05 }, 0), pad = new CodePad(), look = { yaw: Math.atan2(x, z) + Math.PI, pitch: 0 }; h.roams = true;
      for (let n = 0, still = 0, last = p; n * M.tick < 20; n++) {
        const go = n > 6 && n < 240; pad.now += M.tick; pad.world(go ? x : 0, go ? z : 0, look); if (n < 240) for (const [on, off] of press) { if (n % 100 === on) pad.press('jump'); if (n % 100 === off) pad.release('jump'); }
        h.tick(pad, look); place.phys.step(); if (h.dead) break; still = Math.hypot(h.pos.x - last.x, h.pos.y - last.y, h.pos.z - last.z) < .002 ? still + 1 : 0; last = { ...h.pos }; if (n % 5 || !h.grounded) { if (still > 90 && n > 240) break; continue; }
        const g = id(h.pos); if (g < 0 || piece.has(g)) { if (n > 300) break; continue; } if (walked.has(g)) { way = `${how} from ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)} to ${h.pos.x.toFixed(1)}, ${h.pos.y.toFixed(1)}, ${h.pos.z.toFixed(1)}`; break tries; }
        if (n > 240) { const w = [h.pos.x, h.pos.y, h.pos.z].map((v) => v.toFixed(0)).join(', '); lands.set(w, (lands.get(w) ?? 0) + 1); break; }
      }
    }
    out.push({ at, size: piece.size, out: way, ...(!way && lands.size && { else: [...lands].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w, n]) => `${w} (${n})`).join('; ') }) });
  }
  phys.world.free(); return out;
}
