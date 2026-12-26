// The planned city's measured pieces, one to one, as solids for the cells (B4d). What reads them is the page and the tests; the same
// file makes the graph for falling, and a piece's number in the file (`piece`) is on every solid made of it. Nothing here is a rule:
// a piece stands where the file says, and what this script had to guess is said beside it.
import type { Vec } from '../core/hook';
import type { Floor, Quat } from '../core/physics';
import type { Paint, Solid, Tone } from '../core/place';
import type { RoomStorey } from '../core/rooms';
import type { Built, Station } from './ground';
import { RockLand, type Rock, type Room } from './rock';

type P3 = readonly [number, number, number];
/** The fields read here; the whole list is at the top of tools/join/togame.py. Heights are 0 to 500 */
export interface CityPiece {
  id: string; kind: string; /** its building or street */ g: string; dist: number; shape: 'box' | 'homes' | 'arch' | 'bar';
  /** its middle, and its full lengths along, up and across. Along points to (cos yaw, -sin yaw) in x and z */ c: P3; size: P3; yaw: number;
  /** half width, straight height, rise */ arch?: P3; /** a leaning piece, along its middle */ ends?: readonly [P3, P3]; /** up, across */ thick?: readonly [number, number]; /** the treads drawn on a flight of stairs */ steps?: Steps;
  /** what it is made of */ mat?: string | null; /** how its owner painted it. `tint`: the number of its colour, in files that have colours */ look?: { surface: number; tint?: number }; /** a block of homes: metres from its bottom to its first full storey */ homes?: { first?: number };
}
/** `first` and `last`: the middle of the top of the lowest and the highest tread. A flight with odd ones lists the middle of each top instead */
export type Steps = { n: number; deep: number; wide: number; first: P3; last: P3 } | { uneven: P3[]; wide: number };
export interface CityFile {
  city: string; counts: { pieces: number }; pieces: CityPiece[]; /** where one can start. Left out: on the largest floors */ spots?: Station[];
  land: { step: number; n: number; /** row by row, x fastest, from the corner (-250, -250) */ heights: number[][]; /** the ground as its designer defines it */ rock: Rock; rooms?: Room[] };
}

const RAD = Math.PI / 180, SLICES = 8;
const TONE: Record<string, Tone> = { slab: 'floor', bridge: 'floor', truss: 'floor', shell: 'wall' };
const yawed = (deg: number): Quat | undefined => { const a = (deg * RAD) / 2; return Math.abs(Math.sin(a)) < 1e-6 ? undefined : { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }; };

/** What a step sounds like on a drawn surface, by the join's numbers (tools/join/togame.py): 3, 9 and 22 show steel, 11 wood, 0, 2 and 5 concrete, paving and stone. The rest say nothing about it */
export const surfaceFloor = (n: number | undefined): Floor | undefined => (n === 3 || n === 9 || n === 22 ? 'metal' : n === 11 ? 'wood' : n === 0 || n === 2 || n === 5 ? 'stone' : undefined);
/** and on a piece: what is painted on it, or else what it is made of. The file knows no tiles and no earth */
/** The paint of a surface, by its number and its colour's (core/place.ts, Paint): 16 and the number of the surface; and the walls of homes 64 and how high their storeys of 3 m begin, in twelfths */
export const paintOf = (surface: number, tint: number, foot?: number): Paint => (foot === undefined ? { as: 16 + surface, tint, ...(surface === 4 || surface === 8 ? { board: true as const } : {}) } : { as: 64 + (((Math.round(foot * 4) % 12) + 12) % 12), tint, pitch: 2.9 });
/** Bare concrete higher than a storey and a half and wider than two rooms is somebody's back wall: 80, with small barred windows (pages/city/look.ts). High round walls are stacked from panels of 5 to 9 m: with
 *  only those over 9 m, half of such a tower was one blank blotched sheet. A narrower panel is one too if it is thin: a pier is not. `size`: m, along, up, across */
export const backOf = (paint: Paint, [l, h, w]: readonly number[]): Paint => { const wide = Math.max(l!, w!); return paint.as === 16 && h! > 5 && (wide > 7 || (wide > 5 && Math.min(l!, w!) < 1.5)) ? { ...paint, as: 80, pitch: 2.9 } : paint; };
/** The floor of a room behind an open front: a plate 12 cm thick and 2.2 m deep, of concrete or paving. `size`: m, along, up, across */
export const isRoomFloor = (surface: number, [l, h, w]: readonly number[]): boolean => (surface === 0 || surface === 2) && Math.abs(h! - .12) <= .012 && Math.abs(Math.min(l!, w!) - 2.2) <= .05;
/** Its paint has 32 more, 48 to 63: it looks like the same surface out of doors, and whoever lays rain on the ground can leave it dry (pages/city/look.ts, `Dot.indoors`) */
export const INDOORS = 32;
export const indoorsOf = (paint: Paint, surface: number, size: readonly number[]): Paint => (isRoomFloor(surface, size) ? { ...paint, as: paint.as + INDOORS } : paint);
const floorOf = (p: CityPiece): Floor => surfaceFloor(p.look?.surface) ?? (p.mat === 'steel' || p.mat === 'lattice' ? 'metal' : p.mat === 'timber' ? 'wood' : 'stone');

/** A slice of an arch, upright at its sides: from x0 to x1 along, its underside at b0 and b1, its top flat. All about the piece's own middle */
function slice(p: CityPiece, x0: number, x1: number, b0: number, b1: number, top: number, hz: number): Omit<Solid, 'tone'> {
  const mid = (x0 + x1) / 2, low = Math.min(b0, b1), hx = (x1 - x0) / 2, hy = (top - low) / 2, my = (top + low) / 2, a = p.yaw * RAD;
  const at = { x: p.c[0] + mid * Math.cos(a), y: p.c[1] + my, z: p.c[2] - mid * Math.sin(a), hx, hy, hz };
  // eight corners, x first, then y, then z, as cells.ts and physics.ts count them
  const hull: number[] = []; for (const z of [-hz, hz]) for (const up of [0, 1]) for (const x of [-hx, hx]) hull.push(x, (up ? top : x < 0 ? b0 : b1) - my, z);
  return Math.abs(b0 - b1) < 1e-4 ? at : { ...at, hull };
}

/** the tops of a flight's treads from the lowest up, and how deep each is; null: they make no stair */
function treads(s: Steps): { tops: P3[]; deep: number[] } | null {
  const even = 'n' in s, tops = !even ? s.uneven : fine(s.first, 3) && fine(s.last, 3) && s.n > 1 && s.n < 500 ? Array.from({ length: s.n }, (_, i): P3 => { const t = i / (s.n - 1), at = (k: 0 | 1 | 2) => s.first[k] + (s.last[k] - s.first[k]) * t; return [at(0), at(1), at(2)]; }) : [];
  if (tops.length < 2 || !tops.every((t) => fine(t, 3)) || !(s.wide > 0) || (even && !(s.deep > 0))) return null;
  const gap = tops.slice(1).map((t, i) => Math.hypot(t[0] - tops[i][0], t[2] - tops[i][2]));
  return { tops, deep: tops.map((_, i) => (even ? s.deep : Math.max(gap[i - 1] ?? 0, gap[i] ?? 0))) };
}
/** One solid a tread, from its top down to just under the top of the one below: nothing to see through, nothing to catch a foot */
function stepsOf(s: Steps): Omit<Solid, 'tone'>[] {
  const t = treads(s); if (!t) return [];
  const { tops, deep } = t, a = tops[0], b = tops[tops.length - 1], yaw = Math.atan2(a[2] - b[2], b[0] - a[0]), rot = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
  return tops.map((q, i) => { const h = Math.max(0.05, q[1] - (tops[i - 1] ?? [0, 2 * q[1] - tops[1][1]])[1]) + 0.04; return { x: q[0], y: q[1] - h / 2, z: q[2], hx: deep[i] / 2, hy: h / 2, hz: s.wide / 2, rot }; });
}

export function solidsOf(p: CityPiece, piece: number): Solid[] {
  const tone = TONE[p.kind] ?? 'wall', floor = floorOf(p), paint = p.look?.tint === undefined ? undefined : backOf(paintOf(p.look.surface, p.look.tint, p.shape === 'homes' && p.look.surface === 1 ? p.c[1] - p.size[1] / 2 + (p.homes?.first ?? 0) : undefined), p.shape === 'bar' || p.shape === 'arch' ? [0, 0, 0] : p.size);
  const own = { tone, of: p.g, piece, ...(floor === 'stone' ? {} : { floor }), ...(paint ? { paint } : {}) }, [l, h, w] = p.size, rot = yawed(p.yaw), turned = rot ? { rot } : {};
  if (p.shape === 'bar' && p.ends && p.thick) {
    const [a, b] = p.ends, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], flat = Math.hypot(d[0], d[2]), long = Math.hypot(flat, d[1]);
    // turned about the upright, then tilted along itself. One that stands straight up keeps the yaw it was given
    const y = flat > 1e-3 ? Math.atan2(-d[2], d[0]) / 2 : (p.yaw * RAD) / 2, t = Math.atan2(d[1], flat) / 2;
    return [...(p.steps ? stepsOf(p.steps).map((s) => ({ ...own, ...s, tone: 'floor' as const })) : []), { ...own, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, hx: long / 2, hy: p.thick[0] / 2, hz: p.thick[1] / 2, rot: { x: Math.sin(y) * Math.sin(t), y: Math.sin(y) * Math.cos(t), z: Math.cos(y) * Math.sin(t), w: Math.cos(y) * Math.cos(t) } }];
  }
  if (p.shape === 'arch' && p.arch) {
    const half = Math.min(p.arch[0], l / 2), [, straight, rise] = p.arch, under = (x: number): number => -h / 2 + straight + rise * Math.sqrt(Math.max(0, 1 - (x / half) ** 2)), out: Solid[] = [];
    if (l / 2 - half > 0.01) for (const s of [-1, 1]) out.push({ ...own, ...slice(p, s < 0 ? -l / 2 : half, s < 0 ? -half : l / 2, -h / 2, -h / 2, h / 2, w / 2), ...turned });
    // (even steps round the curve, not along the floor, so that the steep ends are as smooth as the top)
    for (let i = 0; i < SLICES; i++) {
      const x0 = -half * Math.cos((i * Math.PI) / SLICES), x1 = -half * Math.cos(((i + 1) * Math.PI) / SLICES), b0 = Math.min(h / 2 - 0.02, under(x0)), b1 = Math.min(h / 2 - 0.02, under(x1));
      if (h / 2 - Math.min(b0, b1) > 0.03) out.push({ ...own, ...slice(p, x0, x1, b0, b1, h / 2, w / 2), ...turned });
    }
    return out;
  }
  return [{ ...own, x: p.c[0], y: p.c[1], z: p.c[2], hx: l / 2, hy: h / 2, hz: w / 2, ...turned }];
}

const fine = (v: unknown, n: number): boolean => Array.isArray(v) && v.length === n && v.every((x) => Number.isFinite(x));
/** why a piece cannot be built, or null */
export function refused(p: CityPiece): string | null {
  if (!fine(p.c, 3) || !fine(p.size, 3) || !Number.isFinite(p.yaw)) return 'its middle, size or yaw is missing';
  if (Math.min(...p.size) <= 0) return `it has no thickness: ${p.size.join(' x ')} m`;
  if (Math.abs(p.c[0]) > 256 || Math.abs(p.c[2]) > 256 || p.c[1] < 0 || p.c[1] > 512) return 'it is outside the 500 m cube';
  if (p.shape === 'bar') return p.ends?.length === 2 && p.ends.every((e) => fine(e, 3)) && fine(p.thick, 2) && Math.min(...p.thick!) > 0 ? null : 'a bar without two ends and a thickness';
  if (p.shape === 'arch') return fine(p.arch, 3) && p.arch![0] > 0 ? null : 'an arch without its opening';
  return p.shape === 'box' || p.shape === 'homes' ? null : `a shape nobody has taught the loader: ${String(p.shape)}`;
}

export interface CityBuilt extends Built { /** every piece that is not in it, and why. No piece goes missing without a word */ dropped: { id: string; why: string }[]; /** names of the pieces changed by a hand's breadth or less, and how: only `level` */ raised: string[]; land: RockLand }
/** Its top lies in the very plane of the ground, so that each shows through the other: then the top is raised by 1 cm, drawn and solid alike */
const level = (p: CityPiece, land: RockLand): boolean => {
  if (p.shape === 'bar' || p.shape === 'arch') return false; const a = p.yaw * RAD, top = p.c[1] + p.size[1] / 2, [u, , w] = p.size.map((s) => s * 0.45);
  return [[0, 0], [u, w], [u, -w], [-u, w], [-u, -w]].some(([s, t]) => { const x = p.c[0] + s * Math.cos(a) + t * Math.sin(a), z = p.c[2] - s * Math.sin(a) + t * Math.cos(a); return Math.abs(x) <= 250 && Math.abs(z) <= 250 && Math.abs(land.height(x, z) - top) < 0.006; });
};
/** Does he fit here, upright and with a hand's breadth round him? `at`: his feet */
const fits = (at: Vec, near: readonly Solid[], land: RockLand): boolean => land.height(at.x, at.z) < at.y + 0.1 && !near.some((s) => [0.45, 1, 1.6].some((up) => {
  const x = at.x - s.x, y = at.y + up - s.y, z = at.z - s.z, q = s.rot ?? { x: 0, y: 0, z: 0, w: 1 };
  // the point as the box has it: turned back by the box's own turn
  const tx = 2 * (y * q.z - z * q.y), ty = 2 * (z * q.x - x * q.z), tz = 2 * (x * q.y - y * q.x), u = x + q.w * tx + ty * q.z - tz * q.y, v = y + q.w * ty + tz * q.x - tx * q.z, w = z + q.w * tz + tx * q.y - ty * q.x;
  return Math.abs(u) < s.hx + 0.42 && Math.abs(v) < s.hy + 0.2 && Math.abs(w) < s.hz + 0.42;
}));
/** Where one can start when the file does not say: on up to 24 of the largest floors, 60 m apart, as near to the middle of each as he fits. A floor that is full is passed over */
export function startsOf(file: CityFile, solids: readonly Solid[], land: RockLand): Station[] {
  const out: Station[] = [];
  for (const p of file.pieces.filter((q) => q.kind === 'slab' && q.shape === 'box' && !refused(q)).sort((a, b) => b.size[0] * b.size[2] - a.size[0] * a.size[2])) {
    if (out.length === 24) break; if (out.some((s) => Math.hypot(s.at.x - p.c[0], s.at.y - p.c[1], s.at.z - p.c[2]) <= 60)) continue;
    const a = p.yaw * RAD, top = p.c[1] + p.size[1] / 2, r = Math.hypot(p.size[0], p.size[2]) / 2 + 1, near = solids.filter((s) => { const e = Math.hypot(s.hx, s.hy, s.hz); return Math.abs(s.x - p.c[0]) < r + e && Math.abs(s.z - p.c[2]) < r + e && Math.abs(s.y - top - 1) < 1 + e; });
    const spots: [number, number][] = []; for (let i = -12; i <= 12; i++) for (let k = -12; k <= 12; k++) if (Math.abs(i) < p.size[0] / 2 - 0.6 && Math.abs(k) < p.size[2] / 2 - 0.6) spots.push([i, k]);
    for (const [i, k] of spots.sort((u, v) => Math.hypot(...u) - Math.hypot(...v))) { const at = { x: p.c[0] + i * Math.cos(a) + k * Math.sin(a), y: top + 0.05, z: p.c[2] - i * Math.sin(a) + k * Math.cos(a) }; if (fits(at, near, land)) { out.push({ id: `s${out.length}`, name: `${p.g}, ${Math.round(p.c[1] - 250)} m`, at, facing: Math.PI }); break; } }
  }
  return out;
}
/** Who puts rooms and windows into blocks of homes (B7, L23, L24). A block it takes is its alone: it gives the plain blocks that stand in from afar, each marked with the storey it stands for (`room`), and the drawn storeys, which come in near him. Two that take the same block are an error */
export interface Homes { name: string; takes(p: CityPiece): boolean; make(p: CityPiece, piece: number): { solids: Solid[]; rooms: RoomStorey[] } }
/** `raised`: which pieces lie in the plane of the ground, if that was found out before: to ask the rock under each of 60,000 takes longer than all the rest */
export function cityOf(file: CityFile, homes: readonly Homes[] = [], known?: readonly string[]): CityBuilt {
  const flush = known && new Set(known);
  if (file.pieces.length !== file.counts.pieces) throw new Error(`the city's file says ${file.counts.pieces} pieces and holds ${file.pieces.length}`);
  const land = new RockLand(file.land.rock, file.land.rooms), raised: string[] = [], rooms: RoomStorey[] = [], dropped: CityBuilt['dropped'] = [], solids: Solid[] = [], ids = new Set<string>();
  file.pieces.forEach((p, n) => {
    const why = ids.has(p.id) ? 'a second piece of the same name' : refused(p); ids.add(p.id); if (why) { dropped.push({ id: p.id, why }); return; }
    const own = p.shape === 'homes' ? homes.filter((h) => h.takes(p)) : []; if (own.length > 1) throw new Error(`${p.id} is taken by ${own.map((h) => h.name).join(' and by ')}: one block, one owner`);
    if (own.length) { const m = own[0].make(p, n); for (const s of m.solids) solids.push({ ...s, of: p.g, piece: n }); for (const r of m.rooms) rooms.push({ ...r, of: p.g }); return; }
    const up = flush ? flush.has(p.id) : level(p, land); if (up) raised.push(p.id);
    const made = solidsOf(up ? { ...p, c: [p.c[0], p.c[1] + 0.005, p.c[2]], size: [p.size[0], p.size[1] + 0.01, p.size[2]] } : p, n); if (!made.length) dropped.push({ id: p.id, why: 'its opening leaves nothing of it' }); for (const s of made) solids.push(s);
    if (p.steps && !treads(p.steps)) dropped.push({ id: `the steps of ${p.id}`, why: 'they make no stair' });
  });
  const stations = file.spots?.length ? [...file.spots] : startsOf(file, solids, land);
  if (!stations.length) throw new Error('the city has no floor to start on');
  return { geo: { solids, anchors: [], updrafts: [], labels: [], spawn: stations[0].at }, land, rooms, stations, dropped, raised };
}

export interface Off { x: number; z: number; file: number; here: number }
/** The points of the file's own 2 m grid of heights that the land made here does not agree with: none, or the designer's formula has changed. For scripts and tests, 0.5 s: the page does not ask */
export function landOff(file: CityFile, land: RockLand): Off[] {
  const out: Off[] = [];
  // (a cliff is steep, and the file's heights are measured to the nearest of points a metre apart: so a point counts as off only when nothing within half a metre has its height)
  const { n, step, heights } = file.land, from = -((n - 1) * step) / 2;
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) {
    const x = from + i * step, z = from + k * step, want = heights[k][i], here = land.height(x, z); if (Math.abs(want - here) < 0.3) continue;
    const round = [0, 1, 2, 3, 4, 5, 6, 7].map((a) => land.height(x + 0.5 * Math.cos((a * Math.PI) / 4), z + 0.5 * Math.sin((a * Math.PI) / 4))); if (want < Math.min(here, ...round) - 0.3 || want > Math.max(here, ...round) + 0.3) out.push({ x, z, file: want, here });
  }
  return out;
}
