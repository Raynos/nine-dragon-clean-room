// A hand-built place, dressed. The input is a Build (src/places/build.ts): parts, each a box or a drum with a
// shade that says what it is, walls of homes written as text (one letter a bay), and marks where a set piece
// stands. Homes are drawn by the kit's own bays, a module a letter; every other part by the material its shade
// asks for; all of it lands in one chunk, so a whole District is a few dozen draws and is dressed before it is seen.
//
// The shapes below are the Build's own, written out here so the look does not import the places lane.
import type { CanvasRoof } from '../core/canvas-roof';
import * as THREE from 'three/webgpu';
import { counter, crate, goods, longBench, packed, woodKind } from './wares';
import { Geo, NX, NY, NZ, PX, PY, PZ, S, type SurfaceId } from './geo';
import { KitBatch, type KitChunk } from './kit';
import { rng } from './rng';
import { frontRelief, pickFront } from './fronts';
import { serviceWall } from './service-wall';
import { ascent } from '../cityscape/ascent';
import { laundryWalk } from '../cityscape/laundry-walk';
import { towerCrossing } from '../cityscape/tower-crossing';
import { roofRun } from '../cityscape/roof-run';
import { broadcastCabinet, noodleGallery, stationFront } from '../cityscape/workrooms';
import { heatLamps } from '../cityscape/heat-network';
import type { Look } from './index';
import { MESH } from './surface';

export interface PlacePart {
  canopy?: CanvasRoof;
  shade: string;
  x: number; y: number; z: number; hx: number; hy: number; hz: number;
  rot?: { x: number; y: number; z: number; w: number };
  drum?: boolean; soft?: boolean; ghost?: boolean;
  /** set on what homes() made itself: the kit draws that wall, so the part is left out */
  home?: number;
  /** set on what stands in for a set piece: the look's own model is drawn instead */
  mark?: number;
  /** which paint, where the builder cares: an index into PAINTS, or a colour */
  paint?: number | readonly [number, number, number];
}
export interface PlaceFace { along: 'x' | 'z'; at: number; out: 1 | -1 }
export interface HomeWall {
  face: PlaceFace;
  u: readonly [number, number];
  y0: number;
  /** one string a storey, the top one first, one letter a bay (see LETTERS) */
  rows: readonly string[];
  h?: number;
  back?: number;
  seed?: number;
  paint?: number | readonly [number, number, number];
}
export interface PlaceMark { kind: string; at: readonly [number, number, number]; yaw: number; size?: readonly [number, number, number]; id?: string; recess?: number }
export interface PlaceInput { id?: string; parts: readonly PlacePart[]; walls?: readonly HomeWall[]; marks?: readonly PlaceMark[] }
export interface PlaceDress {
  group: THREE.Group;
  chunk: KitChunk;
  count: { parts: number; bays: number; marks: number; triangles: number; draws: number };
}

type RGB = readonly [number, number, number];
const ST = 3.5, BAY = 3.2;
/** the kit's own plaster, linear: what a bay's tint multiplies. A loose wall in the same paint is this times the tint. */
const PLASTER: RGB = [0.318, 0.296, 0.253];

/**
 * What people paint a house with, by the Build's shade for it: the tint a kit bay takes. The colours are chosen
 * for sunlight: with the plaster under them and the day's lift they land near 0.65 at their brightest.
 */
export const HOME_PAINT: Record<string, RGB> = {
  wall: [1.2, 1.13, 0.98], ochre: [1.3, 0.97, 0.5], blush: [1.32, 0.85, 0.74], mint: [0.74, 1.08, 0.88], pale: [0.8, 1.0, 1.32],
};
const paintList = Object.values(HOME_PAINT);

/**
 * What a shade is made of by day: surface, colour, and whether its colour is one of several by place. The kit
 * lifts its colours in sunlight (surface.ts), so these are written under the albedo they end at.
 */
const SHADES: Record<string, { s: SurfaceId; c: RGB; pick?: readonly RGB[] }> = {
  floor: { s: S.stone, c: [0.33, 0.29, 0.235] },
  wall: { s: S.plaster, c: [0.38, 0.33, 0.25] },
  ochre: { s: S.plaster, c: [0.41, 0.29, 0.13] }, blush: { s: S.plaster, c: [0.42, 0.25, 0.19] },
  mint: { s: S.plaster, c: [0.24, 0.32, 0.22] }, pale: { s: S.plaster, c: [0.25, 0.3, 0.33] },
  mass: { s: S.concrete, c: [0.38, 0.325, 0.24] },
  slab: { s: S.concrete, c: [0.41, 0.36, 0.28] },
  trim: { s: S.paintedMetal, c: [0.1, 0.12, 0.12] },
  bars: { s: S.paintedMetal, c: [0.12, 0.3, 0.25] },
  room: { s: S.plaster, c: [0.1, 0.1, 0.11] },
  dark: { s: S.plaster, c: [0.05, 0.06, 0.07] },
  // sheet iron and rails are painted, and kept painted: cream, jade, cinnabar, sky, never bare brown
  metal: { s: S.corrugated, c: [0.5, 0.5, 0.47], pick: [[0.5, 0.5, 0.47], [0.2, 0.42, 0.36], [0.56, 0.5, 0.36], [0.27, 0.4, 0.54], [0.54, 0.34, 0.27]] },
  rail: { s: S.paintedMetal, c: [0.16, 0.42, 0.34], pick: [[0.16, 0.42, 0.34], [0.52, 0.14, 0.09], [0.5, 0.47, 0.4]] },
  wood: { s: S.timber, c: [0.36, 0.24, 0.14] },
  cloth: { s: S.cloth, c: [0.62, 0.62, 0.58], pick: [[0.62, 0.62, 0.58], [0.3, 0.48, 0.66], [0.68, 0.55, 0.16], [0.66, 0.36, 0.45], [0.26, 0.55, 0.42], [0.64, 0.64, 0.64]] },
  red: { s: S.cloth, c: [0.6, 0.08, 0.05] },
  gold: { s: S.gold, c: [0.85, 0.62, 0.2] },
  plant: { s: S.foliage, c: [0.05, 0.13, 0.035], pick: [[0.05, 0.13, 0.035], [0.065, 0.15, 0.04], [0.04, 0.11, 0.045]] },
  far: { s: S.concrete, c: [0.38, 0.41, 0.46] },
  warm: { s: S.emissive, c: [2.2, 1.5, 0.7] }, dim: { s: S.emissive, c: [1.2, 0.8, 0.4] },
  cold: { s: S.emissive, c: [1.2, 1.7, 2.0] }, jade: { s: S.emissive, c: [0.5, 1.8, 1.3] }, rose: { s: S.emissive, c: [2.2, 0.6, 0.9] },
  glow: { s: S.emissive, c: [2.6, 0.3, 0.12] },
  lamp: { s: S.emissive, c: [3.0, 2.2, 1.2] }, tube: { s: S.emissive, c: [2.2, 2.4, 2.6] }, ember: { s: S.emissive, c: [2.6, 0.9, 0.2] },
  sign: { s: S.paintedMetal, c: [0.05, 0.05, 0.055] },
};
/** stone let into the paving, by the shade the Build drew it in */
const INLAY: Record<string, RGB> = { slab: [0.19, 0.175, 0.15], wall: [0.25, 0.225, 0.19], floor: [0.22, 0.2, 0.175], trim: [0.07, 0.07, 0.072], ochre: [0.42, 0.3, 0.1], mass: [0.17, 0.16, 0.14], pale: [0.3, 0.285, 0.25] };
/** what washing is dyed: white most, then the street's colours */
const DYES: readonly RGB[] = [[0.62, 0.62, 0.58], [0.62, 0.62, 0.58], [0.12, 0.32, 0.6], [0.72, 0.5, 0.1], [0.7, 0.2, 0.32], [0.12, 0.45, 0.38], [0.62, 0.1, 0.06], [0.32, 0.26, 0.56]];
/** a sheet of one of the house paints, or of red, is cloth: an awning, a canopy over a road, a banner */
const SHEET: Record<string, RGB> = { red: [0.62, 0.08, 0.05], ochre: [0.7, 0.5, 0.13], pale: [0.56, 0.64, 0.7], mint: [0.28, 0.58, 0.44], blush: [0.7, 0.4, 0.42], wall: [0.64, 0.62, 0.56], cloth: [0.62, 0.62, 0.58] };

/**
 * A letter of a homes wall (places/build.ts homes()), as the kit builds it: the bay, which of its shapes, and what
 * hangs on it.
 *   flat:       w small window   W wide window   t two tall slits   L small window, washing out   c cold white window
 *               T window under an awning   D door   s shutter   A blank with a cooler   # blank   . no wall at all
 *   balconies:  B bars   P concrete parapet   S sheet iron, washing over it
 *   out of the wall:  C a caged window   G a whole balcony in a cage   X a room built on
 */
type Hang = readonly [module: string, x: number, y: number, z: number, chance?: number];
/** shop names that hang out over a street as an upright board (signs.ts): all painted or boxed, none of them neon */
const BLADES = ['wanhinglung', 'herbal', 'goldsmith', 'dentist', 'clinic', 'bonesetter', 'incense', 'watch', 'dentist-yi-green', 'tolet'] as const;

const LETTERS: Record<string, { bay: string; variant?: number; add?: readonly Hang[] }> = {
  '#': { bay: 'bay.blank' },
  w: { bay: 'bay.window', add: [['planter', 0.45, 1.0, 0.16, 0.22], ['attach.ac', -0.2, 0.2, 0, 0.14]] },
  W: { bay: 'bay.wide' }, c: { bay: 'bay.wide' },
  t: { bay: 'bay.window', variant: 1 },
  L: { bay: 'bay.window', add: [['attach.laundry', 0, 1.15, 0.05]] },
  T: { bay: 'bay.window', add: [['attach.awning', 0, 3.05, 0]] },
  D: { bay: 'bay.door' },
  s: { bay: 'bay.shop', add: [['attach.awning', 0, 3.0, 0.1, 0.5]] },
  A: { bay: 'bay.blank', add: [['attach.ac', 0, 1.2, 0]] },
  B: { bay: 'bay.balcony', variant: 1, add: [['planter', -0.8, 0.16, 0.6, 0.7], ['planter', 0.7, 0.16, 0.55, 0.35]] },
  P: { bay: 'bay.balcony', variant: 0, add: [['planter', 0.6, 1.11, 0.98, 0.6], ['planter', -0.5, 1.11, 0.98, 0.3]] },
  S: { bay: 'bay.balcony', variant: 0, add: [['attach.laundry', 0, 1.3, 1.0]] },
  C: { bay: 'bay.window', add: [['attach.cage', 0, 0.85, 0], ['planter', 0.3, 0.9, 0.35, 0.6]] },
  G: { bay: 'bay.balcony', variant: 1, add: [['attach.cage', 0, 1.2, 1.0]] },
  X: { bay: 'bay.room' },
};

/** Dress a Build. Nothing is added to the scene: add `group` when the place should be seen. */
/** a shade as one plain colour (0xrrggbb), about as bright as its material is by day: for a stand-in of a place */
export function shadeHex(shade: string): number {
  const c = (SHADES[shade] ?? SHADES.mass).c;
  return new THREE.Color().setRGB(Math.min(1, c[0] * 3), Math.min(1, c[1] * 3), Math.min(1, c[2] * 3)).getHex();
}

export function dressPlace(look: Look, input: PlaceInput, o: { seed?: number; setPiece?: SetPiece } = {}): PlaceDress {
  const chunk = dressInto(look, input, o);
  const group = new THREE.Group(), statics = chunk.chunk.buildStatics(), batch = new KitBatch(look.kit);
  batch.set([chunk.chunk, ...chunk.cells.map((c) => c.chunk)]);
  group.add(statics, batch.group);
  group.name = 'place';
  return { group, chunk: chunk.chunk, count: { ...chunk.count, triangles: chunk.chunk.triangles + chunk.cells.reduce((n, c) => n + c.chunk.triangles, 0), draws: statics.children.length + batch.group.children.length } };
}

/**
 * The look's own model for a marked thing. True: all of the mark's parts are left out, the model stands for them.
 * False: the parts are drawn as planned, but for those the hook handed to `hide`.
 */
export type SetPiece = (chunk: KitChunk, mark: PlaceMark, parts: readonly PlacePart[], hide: (p: PlacePart) => void) => boolean;

/**
 * A small soft box in a lamp's colour is a lantern: paper in a frame under a little roof, with a hook. What its
 * paper is lit in, by the shade the Build drew it in (red: paper that is not lit).
 */
const BOX_LAMP: Record<string, RGB | null> = { glow: [1.9, 0.42, 0.12], ember: [2.0, 0.7, 0.16], gold: [1.45, 0.86, 0.26], red: null };
/** marks whose small bright boxes are something else: an altar's tablet, a brazier, a wheel's hub */
const NOT_LAMP: Record<string, true> = { shrine: true, cart: true, 'valve-wheel': true, temple: true, clock: true, 'big-goldfish': true, 'tea-stall': true };
/** below this the city is dark enough for a lantern to light what is round it */
const LAMP_LIT = 246;
/** the shades a hung paper lantern comes in */
const LANTERN: Record<string, true> = { glow: true, red: true, rose: true };

/** triangles spent on set pieces so far, by the kind of mark: for the budget's print */
export const WEIGHT: Record<string, number> = {};

/** the homes of a place are kept by the square of ground they stand on, this many metres a side (see `cells` below) */
export const CELL = 56;
/** homes on one square of ground: its kit modules, the same as flat stand-ins where `flat` was asked for, and its bounds */
export interface HomeCell { chunk: KitChunk; flat: KitChunk | null; box: THREE.Box3 }

/**
 * The same, into chunks that are not built yet: several places then share one batch (see placed.ts). `chunk` holds
 * the place's fixed parts and its set pieces. Its homes are in `cells`, a chunk a square of ground, so that a page
 * can draw only the squares in sight. With `flat`, each cell also has every home as its flat stand-in: what a rough
 * mirror draws in place of the homes themselves.
 */
export function dressInto(look: Look, input: PlaceInput, o: { seed?: number; flat?: boolean; setPiece?: SetPiece } = {}): { chunk: KitChunk; cells: HomeCell[]; count: { parts: number; bays: number; marks: number } } {
  const chunk = look.kit.chunk(), phone = look.tier.name === 'phone';
  const cells = new Map<string, HomeCell>();
  const cellAt = (mat: THREE.Matrix4, top: number): HomeCell => {
    const x = mat.elements[12], y = mat.elements[13], z = mat.elements[14], i = Math.floor(x / CELL), k = Math.floor(z / CELL), key = `${i},${k}`;
    let c = cells.get(key);
    if (!c) cells.set(key, (c = { chunk: look.kit.chunk(), flat: o.flat ? look.kit.chunk() : null, box: new THREE.Box3(new THREE.Vector3(i * CELL - 3, y, k * CELL - 3), new THREE.Vector3((i + 1) * CELL + 3, y, (k + 1) * CELL + 3)) }));
    c.box.min.y = Math.min(c.box.min.y, y - 1); c.box.max.y = Math.max(c.box.max.y, y + top);
    return c;
  };
  const big = new Geo(), small = new Geo(), bars = new Geo(), veil = new Geo();
  if (look.day.field && input.id === 'dragon-vein') heatLamps(look);
  if (look.day.field && input.id === 'dragon-gate-square') {
    ascent(small, look, chunk, 'square', input);
    noodleGallery(small, look, chunk);
    laundryWalk(small,look);
    roofRun(small,look,input);
    broadcastCabinet(small, phone);
  }
  if (look.day.field && input.id === 'through-tower-station') {
    ascent(small, look, chunk, 'station', input);
    stationFront(small,look,chunk);
    towerCrossing(small,look);
  }
  const q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4(), v = new THREE.Vector3();
  let parts = 0, bays = 0, marks = 0;

  // ---- set pieces: the look's own models on the marked spots ----
  const drawn = new Set<number>(), hid = new Set<PlacePart>(), hide = (p: PlacePart): void => { hid.add(p); };
  const own = new Map<number, PlacePart[]>();
  for (const p of input.parts) if (p.mark !== undefined) { const l = own.get(p.mark); if (l) l.push(p); else own.set(p.mark, [p]); }
  (input.marks ?? []).forEach((mk, i) => { const t0 = chunk.triangles; if (o.setPiece?.(chunk, mk, own.get(i) ?? [], hide)) { drawn.add(i); marks++; WEIGHT[mk.kind] = (WEIGHT[mk.kind] ?? 0) + chunk.triangles - t0; } });

  // a mark that has a board for words: its other boards are that board's back, and stay as they are
  const worded = new Set<number>();
  for (const p of input.parts) if (p.mark !== undefined && p.shade === 'sign') worded.add(p.mark);
  // ---- what the hand is near (wares.ts): counters, crates and benches by their size, and the small boxes a Build
  // sets out on a counter (goods) or heaps by a wall (its clutter, which it wraps in one unseen block) ----
  const dims = (p: PlacePart): [number, number, number] => [Math.max(p.hx, p.hz) * 2, p.hy * 2, Math.min(p.hx, p.hz) * 2];
  const tops = input.parts.filter((p) => p.shade === 'wood' && !p.ghost && !p.rot && !p.drum && woodKind(...dims(p)) === 'counter');
  const heaps = input.parts.filter((p) => p.shade === 'wood' && p.ghost === true && !p.rot);
  const ware = (p: PlacePart): 'counter' | 'crate' | 'bench' | 'goods' | 'packed' | null => {
    if (p.rot || p.drum) return null;
    if (p.shade === 'wood') return woodKind(...dims(p));
    if (!p.soft || p.hy < 0.07 || p.hy > 0.36 || Math.max(p.hx, p.hz) > 0.95 || Math.min(p.hx, p.hz) < 0.1) return null;
    const foot = p.y - p.hy;
    if (Math.max(p.hx, p.hz) <= 0.62 && tops.some((c) => Math.abs(foot - c.y - c.hy) < 0.08 && Math.abs(p.x - c.x) < c.hx + 0.05 && Math.abs(p.z - c.z) < c.hz + 0.05)) return 'goods';
    if (heaps.some((c) => Math.abs(p.x - c.x) < c.hx + 0.06 && Math.abs(p.z - c.z) < c.hz + 0.06 && foot > c.y - c.hy - 0.06 && p.y + p.hy < c.y + c.hy + 0.6)) return 'packed';
    return null;
  };
  // ---- parts, by shade ----
  // a colour that is one of several is chosen by where the part stands, so a building is one paint from foot to roof
  const each = (p: PlacePart) => { const h = Math.sin(p.x * 12.9898 + p.y * 4.1 + p.z * 78.233) * 43758.5453; return h - Math.floor(h); };
  const here = (p: PlacePart, n: number) => { const h = Math.sin(Math.floor(p.x / 9) * 12.9898 + Math.floor(p.z / 9) * 78.233 + n * 3.7) * 43758.5453; return h - Math.floor(h); };
  for (const [partNumber, p] of input.parts.entries()) {
    if (p.ghost || p.shade === 'folk' || p.home !== undefined || (p.mark !== undefined && drawn.has(p.mark)) || hid.has(p)) continue;
    if (look.day.field && p.hy > 1.7) serviceWall(small, look, chunk, p, input.parts[partNumber + 1], each(p));
    const sh = SHADES[p.shade] ?? SHADES.mass, thin = Math.min(p.hx, p.hy, p.hz);
    let c: RGB = sh.pick ? sh.pick[Math.floor(here(p, sh.pick.length) * sh.pick.length)] : sh.c;
    let s: SurfaceId = sh.s;
    // a sheet is cloth, whatever paint it is in; a big red thing is lacquer (a post, a door, a hoarding)
    // (washing and bunting are dyed a piece at a time: a line of it is every colour)
    // a sheet lying on the floor is stone let into the paving: a ring, a border, a field of another stone
    if (p.hy <= 0.04 && p.soft && !p.rot && Math.min(p.hx, p.hz) > 0.4 && INLAY[p.shade]) { s = S.stone; c = INLAY[p.shade]; }
    else if (thin <= 0.06 && SHEET[p.shade]) { s = S.cloth; c = p.shade === 'cloth' ? DYES[Math.floor(each(p) * DYES.length)] : SHEET[p.shade]; }
    else if (p.shade === 'red') { s = S.lacquer; c = [0.55, 0.07, 0.04]; }
    // iron as a block and not a sheet is a wall somebody built and painted: plaster in that paint
    else if (p.shade === 'metal' && thin > 0.15 && !p.drum) s = S.plaster;
    // a board with words on it: the board here, the words by the sign atlas
    const mk = input.marks?.[p.mark ?? -1], upright = thin !== p.hy && !p.drum, face = Math.max(p.hx, p.hz);
    // a round face with no room for a word is a dial's: cream enamel, and the Build's own strokes and needle on it
    const dial = p.shade === 'sign' && p.drum === true && p.hy <= 0.2 && p.hx >= 0.5;
    if (dial) { s = S.paintedMetal; c = [0.6, 0.55, 0.42]; }
    // (a board is painted the colour its words stand on, so that it reads as one board out to its edges)
    else if (p.shade === 'sign' || (BOARDS[mk?.id ?? ''] && p.soft && thin <= 0.2 && thin >= 0.08)) { const bg = signOn(look, chunk, p, mk); if (bg && p.shade === 'sign') c = bg; }
    // every board wants its word: a gold or red board on a wall that the Build left bare is a shop's, and says so
    else if ((p.shade === 'gold' || p.shade === 'red') && p.soft && !p.rot && upright && thin >= 0.065 && thin <= 0.2 && face >= 0.35 && face <= 6 && p.hy >= 0.3 && !(p.mark !== undefined && worded.has(p.mark)) && !NOT_LAMP[mk?.kind ?? '']) signOn(look, chunk, p, mk, p.shade === 'gold' ? SIGN_GOLD : undefined);
    // a gold square sewn on a banner is the word for good fortune
    else if (p.shade === 'gold' && p.soft && !p.rot && upright && thin <= 0.03 && face >= 0.3 && face <= 0.7 && p.hy / face > 0.75 && p.hy / face < 1.34) signOn(look, chunk, p, mk, ['fortune']);
    const tiny = p.soft === true && Math.max(p.hx, p.hy, p.hz) < 1.2 && Math.min(p.hx, p.hz) < 0.12;
    // a wide sheet of cloth overhead is a roof the sun comes through
    const roof = s === S.cloth && thin === p.hy && p.hx * p.hz > 6 && !INLAY[p.shade + (p.soft && !p.rot && p.hy <= 0.04 ? '' : '!')];
    const g = p.shade === 'bars' ? bars : tiny ? small : roof ? veil : big;
    g.color(c[0], c[1], c[2]).surf(s);
    if (p.rot) { q.set(p.rot.x, p.rot.y, p.rot.z, p.rot.w); g.push(m.compose(v.set(p.x, p.y, p.z), q, one)); } else g.at(p.x, p.y, p.z);
    if (p.shade === 'bars') {
      // a sheet of bars is one quad you can see through (surface.ts MESH), upright bars along its long side
      const h = [p.hx, p.hy, p.hz], t = h.indexOf(Math.min(...h)), a = t === 1 ? 0 : t === 0 ? 2 : 0, b = t === 1 ? 2 : 1;
      const at = (sa: number, sb: number): THREE.Vector3 => { const l = [0, 0, 0]; l[a] = sa * h[a]; l[b] = sb * h[b]; return new THREE.Vector3(l[0], l[1], l[2]); };
      g.color(0.14, 0.36, 0.3).surf((t === 1 ? MESH.grid : MESH.bars) as never).quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), h[a] * 2, h[b] * 2).pop();
      parts++;
      continue;
    }
    if (p.shade === 'plant' && !p.drum && !p.rot && Math.min(p.hx, p.hz) >= 0.8 && p.hy >= 0.3) {
      // a crown of a tree, or a bush as wide as a cart: leaves over a dark heart, as the Square's trees are
      const r = Math.max(p.hx, p.hz), sy = Math.min(1, p.hy / r), sd = each(p);
      g.color(c[0] * 0.5, c[1] * 0.5, c[2] * 0.5).blob(r * 0.84, 0, 0, 0, phone ? 6 : 8, phone ? 4 : 5, sy, 0.16, sd);
      g.color(c[0], c[1], c[2]).leaves(r, 0, 0, 0, phone ? 24 : 56, Math.min(0.55, r * 0.34), sy, sd);
    } else if (p.shade === 'plant') {
      // a clump of leaves in place of a box, or a row of them along a trough: a dark heart, leaves standing out of it
      const lo = Math.max(0.08, Math.min(p.hx, p.hz)), n = Math.max(1, Math.min(6, Math.round(Math.max(p.hx, p.hz) / lo / 1.3))), sy = Math.min(1.5, p.hy / lo), sd = each(p), ax = p.hx >= p.hz;
      for (let i = 0; i < n; i++) {
        const u = n > 1 ? ((i + 0.5) / n * 2 - 1) * (Math.max(p.hx, p.hz) - lo * 0.4) : 0, x = ax ? u : 0, z = ax ? 0 : u;
        g.color(c[0] * 0.5, c[1] * 0.5, c[2] * 0.5).blob(lo * 0.86, x, 0, z, phone ? 5 : 7, phone ? 3 : 4, sy, 0.18, sd + i);
        g.color(c[0], c[1], c[2]).leaves(lo * 0.7, x, 0, z, phone ? 9 : 16, Math.min(0.36, Math.max(0.1, lo * 0.6)), sy, sd + i * 0.37, phone ? 2 : 3);
      }
    } else if (boxLamp(p, mk)) {
      const lit = BOX_LAMP[p.shade], t = Math.max(0.035, Math.min(p.hx, p.hz) * 0.16), dark = p.y < LAMP_LIT;
      // the paper: lit where the Build drew a light, and where the city is dark; else yellow or red paper in the sun
      if (lit && (dark || p.shade !== 'gold')) g.color(lit[0], lit[1], lit[2]).surf(S.emissive);
      else if (p.shade === 'gold') g.color(0.78, 0.56, 0.16).surf(S.paper);
      else g.color(0.62, 0.09, 0.05).surf(S.paper);
      g.box(p.hx * 2 - t * 1.6, p.hy * 2 - t * 2, p.hz * 2 - t * 1.6);
      // the frame: a post at each corner, a rim at head and foot, a bar across each pane
      if (p.shade === 'red') g.color(0.5, 0.36, 0.1).surf(S.gold); else g.color(0.2, 0.05, 0.035).surf(S.lacquer);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(t, p.hy * 2, t, sx * (p.hx - t / 2), 0, sz * (p.hz - t / 2), PY | NY);
      g.box(p.hx * 2 + t, t, p.hz * 2 + t, 0, p.hy - t / 2, 0).box(p.hx * 2 + t, t, p.hz * 2 + t, 0, -p.hy + t / 2, 0);
      for (const s of [-1, 1]) g.box(p.hx * 2, t * 0.7, t * 0.7, 0, p.hy * 0.3, s * (p.hz - t * 0.35), PX | NX | (s > 0 ? NZ : PZ)).box(t * 0.7, t * 0.7, p.hz * 2, s * (p.hx - t * 0.35), p.hy * 0.3, 0, PZ | NZ | (s > 0 ? NX : PX));
      // its roof: an eave wider than it and four slopes up to a knob, so that from across a street it is a lantern and
      // not a box; a foot under it with a drop; the hook it hangs by
      const wide = Math.max(p.hx, p.hz), rise = Math.max(0.12, p.hy * 0.55);
      g.box(p.hx * 2.7, t * 0.8, p.hz * 2.7, 0, p.hy + t * 0.4, 0);
      g.at(0, p.hy + t * 0.8, 0, Math.PI / 4).cyl(wide * 1.25 * Math.SQRT2, t * 0.9, rise, 4, 0, 0, 0, 'y', false).pop();
      g.box(t * 1.5, t * 1.5, t * 1.5, 0, p.hy + t * 0.8 + rise + t * 0.5, 0, NY);
      g.box(p.hx * 1.5, t, p.hz * 1.5, 0, -p.hy - t * 0.5, 0, PY).box(t * 1.2, t * 2.2, t * 1.2, 0, -p.hy - t * 2, 0, PY);
      g.color(0.07, 0.07, 0.07).surf(S.bareMetal).box(0.03, 0.2, 0.03, 0, p.hy + t * 1.8 + rise + 0.1, 0, PY | NY);
      if (lit && dark) look.lamp({ x: p.x, y: p.y, z: p.z, r: 1, g: lit[1] / lit[0] + 0.25, b: lit[2] / lit[0] + 0.12, power: 7, radius: 7 });
    } else if (p.drum && p.soft && !p.rot && p.shade === 'cold' && p.hy <= 0.05 && p.hx > 0.5 && mk?.kind === 'bath') {
      // a flat round of cold light is water standing in a tub: dark, and it shines
      g.color(0.03, 0.09, 0.1).surf(S.lacquer).cyl(p.hx, p.hx, p.hy * 2, 16, 0, -p.hy, 0);
      look.air.addSteam(p.x, p.y + 0.4, p.z, p.hx * 0.9);
    } else if (p.drum && p.soft && !p.rot && p.hx >= 0.15 && p.hx <= (p.shade === 'glow' ? 1.3 : 0.6) && p.hy / p.hx > 0.5 && p.hy / p.hx < 1.8 && (LANTERN[p.shade] || (p.shade === 'gold' && (input.marks?.[p.mark ?? -1]?.kind ?? '').startsWith('lantern')))) {
      // a small drum hung in the air in a lantern's colour is a paper lantern: a round belly, gilt caps, a tassel
      const n = phone && p.hx <= 0.6 ? 6 : 10, r = p.hx, h = p.hy;
      g.lathe([[r * 0.5, -h * 0.84], [r * 0.93, -h * 0.46], [r * 1.04, 0], [r * 0.93, h * 0.46], [r * 0.5, h * 0.84]], n);
      g.color(0.5, 0.36, 0.1).surf(S.gold).cyl(r * 0.52, r * 0.52, h * 0.16, n, 0, -h, 0, 'y', true).cyl(r * 0.52, r * 0.52, h * 0.16, n, 0, h * 0.84, 0, 'y', true);
      g.color(0.5, 0.05, 0.03).surf(S.cloth).box(0.05, h * 0.9, 0.05, 0, -h * 1.45, 0, PY);
    } else if (p.drum) g.cyl(p.hx, p.hx, p.hy * 2, p.hx > 0.5 ? 16 : 8, 0, -p.hy, 0);
    else if (ware(p) === 'counter') counter(g, p.hx, p.hy, p.hz, each(p));
    else if (ware(p) === 'crate') crate(g, p.hx, p.hy, p.hz, each(p), phone);
    else if (ware(p) === 'bench') longBench(g, p.hx, p.hy, p.hz);
    else if (ware(p) === 'goods' && goods(g, p.shade, p.hx, p.hy, p.hz, each(p), phone)) { /* drawn */ }
    else if (ware(p) === 'packed' && packed(g, p.shade, p.hx, p.hy, p.hz, each(p), phone)) { /* drawn */ }
    else {
      g.box(p.hx * 2, p.hy * 2, p.hz * 2);
      // a long red sheet down a wall is a banner: a rod it hangs from, a gilt hem
      if (p.shade === 'red' && p.soft && !p.rot && thin <= 0.04 && thin !== p.hy && p.hy >= 1.2 && Math.max(p.hx, p.hz) >= 0.5) {
        const ax = p.hx >= p.hz;
        g.color(0.3, 0.19, 0.1).surf(S.timber).cyl(0.05, 0.05, Math.max(p.hx, p.hz) * 2 + 0.3, 6, ax ? -p.hx - 0.15 : 0, p.hy, ax ? 0 : -p.hz - 0.15, ax ? 'x' : 'z');
        g.color(0.6, 0.43, 0.12).surf(S.gold).box(ax ? p.hx * 2 : thin * 2 + 0.03, 0.12, ax ? thin * 2 + 0.03 : p.hz * 2, 0, -p.hy + 0.2, 0);
      }
    }
    g.pop();
    parts++;
  }
  chunk.addGeo(big);
  chunk.addGeo(small, undefined, 0, [1, 1, 1], 'kit', true);
  if (veil.vertexCount) chunk.addGeo(veil, undefined, 0, [1, 1, 1], 'kit', 'veil');
  if (bars.vertexCount) chunk.addGeo(bars, undefined, 0, [1, 1, 1], 'mesh', true);

  // ---- homes: a kit bay a letter ----
  // (the Build keeps a wall's paint only in the shade of the parts it made: read it back from them)
  const painted = new Map<number, string>();
  for (const p of input.parts) if (p.home !== undefined && HOME_PAINT[p.shade] && !painted.has(p.home)) painted.set(p.home, p.shade);
  const shell = new Geo();
  // (no board, awning or washing where a stair or a floor goes by it at that height: nobody hangs one across a step)
  const treads = input.parts.filter((p) => p.shade === 'floor' && !p.ghost && !p.rot), wp = new THREE.Vector3();
  const clear = (at: THREE.Matrix4, under: number, over: number, reach: number): boolean => { wp.setFromMatrixPosition(at); return !treads.some((p) => { const top = p.y + p.hy; return top > wp.y - under && p.y - p.hy < wp.y + over && Math.abs(p.x - wp.x) < p.hx + reach && Math.abs(p.z - wp.z) < p.hz + reach; }); };
  (input.walls ?? []).forEach((w, wi) => {
    const wr = rng((w.seed ?? Math.round(w.face.at * 31 + w.u[0] * 17 + w.y0 * 7)) + 11);
    const h = w.h ?? ST, back = w.back ?? 3, f = w.face;
    const paint: RGB = typeof w.paint === 'object' ? w.paint : HOME_PAINT[painted.get(wi) ?? ''] ?? paintList[typeof w.paint === 'number' ? Math.abs(w.paint) % paintList.length : wr.int(0, paintList.length - 1)];
    // the kit's wall faces +z turned by yaw, and runs to its own right from its left end seen from outside
    const yaw = f.along === 'x' ? (f.out === 1 ? 0 : Math.PI) : f.out === 1 ? Math.PI / 2 : -Math.PI / 2;
    const flip = (f.along === 'x') === (f.out === -1);
    const base = new THREE.Matrix4().compose(f.along === 'x' ? v.set(flip ? w.u[1] : w.u[0], w.y0, f.at) : v.set(f.at, w.y0, flip ? w.u[1] : w.u[0]), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), one);
    const at = (lx: number, ly: number, lz: number, sx = 1, sy = 1) => new THREE.Matrix4().multiplyMatrices(base, m.compose(v.set(lx, ly, lz), q.identity(), new THREE.Vector3(sx, sy, 1)));
    const span = w.u[1] - w.u[0];
    // the kind of front this wall is (fronts.ts), from dice of its own so that its bays stay as they were
    const fr = rng((w.seed ?? Math.round(w.face.at * 31 + w.u[0] * 17 + w.y0 * 7)) + 977), front = pickFront(fr, w.rows.length, paint);
    const shops = /[sD]/.test(w.rows[w.rows.length - 1]) && w.rows.length > 1;
    w.rows.forEach((row, k) => {
      const ly = (w.rows.length - 1 - k) * h, n = row.length, bw = span / n;
      for (let i = 0; i < n; i++) {
        const L = LETTERS[row[i]] ?? (row[i] === '.' ? null : LETTERS['#']);
        const seed = wr(), shade = wr.range(0.93, 1.05);
        if (!L) continue;
        const lx = flip ? span - (i + 0.5) * bw : (i + 0.5) * bw;
        // (on the phone a home from the fourth storey up is its flat stand-in: nobody gets near it, and the whole place is drawn at once)
        const bm = at(lx, ly, 0, bw / BAY, h / ST), cell = cellAt(bm, h + 1), tint: [number, number, number] = [paint[0] * shade, paint[1] * shade, paint[2] * shade];
        const adds = (L.add ?? []).filter(([, , , , chance]) => chance === undefined || wr() < chance);
        // what hangs over this bay's wall: the balcony of the storey above, its own awning, the roof's edge
        const up = k > 0 ? LETTERS[w.rows[k - 1][i]] : undefined;
        const over = up?.bay === 'bay.balcony' ? 1 : adds.some((a) => a[0] === 'attach.awning') ? 2 : k === 0 && back > 0.3 ? 3 : 0;
        const storey = w.rows.length - 1 - k, far = phone && storey >= 3, balcony = L.bay === 'bay.balcony';
        // a front has one kind of balcony, with the odd one a tenant changed
        const variant = balcony ? (fr() < 0.88 ? front.balcony : fr.int(0, 3)) : L.variant;
        cell.chunk.add(L.bay, bm, seed, { tint, variant, lod: far, shade: over });
        cell.flat?.add(L.bay, bm, seed, { tint, variant, lod: true });
        // green over the edge of half the balconies, bougainvillea on half of those
        if (balcony && fr() < 0.5) cell.chunk.add('spill', at(lx + (fr() - 0.5) * 1.3 * Math.min(1, bw / BAY), ly + 1.13 * (h / ST), 1.05), fr(), { variant: fr() < 0.5 ? 1 : 0, lod: phone || storey >= 3 });
        if (L.bay === 'bay.window' && row[i] !== 'C') {
          if (front.kind === 1 && fr() < 0.78) cell.chunk.add('shutters', bm, fr(), { tint: front.shutter });
          else if (front.kind !== 1 && !adds.some((a) => a[0] === 'planter' || a[0] === 'attach.laundry') && fr() < 0.24) cell.chunk.add('flowerbox', bm, fr(), { lod: phone || storey >= 3 });
        }
        // a shop has its name on a board hung out over the street, on the storey above it
        if (shops && storey === 0 && row[i] === 's' && fr() < 0.7) {
          const id = fr.pick(BLADES), hgt = Math.min(h * 0.8, 2.3 + fr() * 0.8), wide = hgt * look.atlas.rect(id).aspect, edge = lx + (fr() < 0.5 ? -0.5 : 0.5) * bw * 0.86;
          const sm = new THREE.Matrix4().multiplyMatrices(at(edge, h + 0.35 + hgt / 2, 0.3 + wide / 2), new THREE.Matrix4().makeRotationY(Math.PI / 2)), free = clear(sm, hgt / 2 + 2.1, hgt / 2, 0.2);
          if (free) look.sign(cell.chunk, id, sm, hgt, { lamp: false, depth: 0.12 });
          if (free && cell.flat) look.sign(cell.flat, id, sm, hgt, { lamp: false, depth: 0.12 });
          if (free) cell.chunk.add('sign.bracket', new THREE.Matrix4().multiplyMatrices(at(edge, h + 0.42 + hgt, 0), new THREE.Matrix4().makeRotationY(-Math.PI / 2)), fr());
        }
        for (const [mod, ax, ay, az] of adds) {
          const am = at(lx + ax * Math.min(1, bw / BAY), ly + ay * (h / ST), az), as = wr();
          if ((mod === 'attach.awning' && !clear(am, 2, 0.3, 0.3)) || (mod === 'attach.laundry' && !clear(am, 0.95, 0.6, 0.5))) continue;
          cell.chunk.add(mod, am, as, { lod: phone || w.rows.length - 1 - k >= 3 });
          // (an awning is colour a street is known by: the stand-in keeps it)
          if (mod === 'attach.awning') cell.flat?.add(mod, am, as, { lod: true });
        }
        bays++;
      }
    });
    frontRelief(shell, base, front, fr, { span, storeys: w.rows.length, cols: w.rows[0].length, h, back, paint, light: phone });
    // the building behind the bays: its sides and its roof, in the same paint
    if (back > 0.3) {
      const top = w.rows.length * h;
      shell.color(paint[0] * PLASTER[0] * 0.94, paint[1] * PLASTER[1] * 0.94, paint[2] * PLASTER[2] * 0.94).surf(S.plaster).push(base).box(span, top, back - 0.25, span / 2, top / 2, -(back + 0.25) / 2).pop();
      shell.color(0.36, 0.34, 0.31).surf(S.concrete).push(base).box(span + 0.3, 0.3, back + 0.5, span / 2, top + 0.15, -back / 2 + 0.2).pop();
    }
  });
  chunk.addGeo(shell);

  return { chunk, cells: [...cells.values()], count: { parts, bays, marks } };
}

const SIGN_WIDE = ['wanhinglung', 'congee', 'herbal', 'store', 'goldsmith', 'laundry', 'barber', 'clinic', 'watch', 'hardware', 'incense', 'rice', 'tailor', 'cakes'];
/** whose board says what: by the mark's id, as the Build names it */
const SIGN_OF: Record<string, string> = {
  'water-gate': 'taiping', 'mr-ho': 'ho-noodles', 'fortune-teller': 'fortunes-told', cobbler: 'cobbler', soup: 'soup', 'pipe-gate': 'dragon-vein', 'vein-mouth': 'dragon-vein', gasmen: 'gas', oiler: 'oil', 'warm-soup': 'hot-soup',
  'auntie-seven': 'teahouse', 'bounty-wall': 'bounty', 'fook-tak': 'temple', 'dragon-vein': 'no-way', barber: 'barber', herbalist: 'herbalist',
  'west-market-gap': 'west-market', trains: 'trains', 'market-platform': 'west-market', 'night-market': 'night-market', 'goldfish-sign': 'goldfish-steps',
  'the-rim': 'the-rim', 'tower-yard': 'tower-yard', 'stair-arch': 'eighteen-steps', 'steps-station': 'steps-stop', 'station-mast': 'steps-stop',
  'station-board': 'station', 'kite-house': 'kites', canteen: 'congee', 'steps-foot': 'taiping',
  // the doors counted in chalk, down the street to the child's bed
  'chalk 62': 'chalk-208', 'chalk 53': 'chalk-163', 'chalk 46.4': 'chalk-121', 'chalk 39.4': 'chalk-84', 'chalk 34': 'chalk-52', 'chalk 29.4': 'chalk-31', cot: 'chalk-19',
};
/** a wall of one trade: every board of the mark, whatever its paint, says that trade; lying boards and standing ones */
const BOARDS: Record<string, { wide: string[]; tall: string[] }> = {
  'dentist-signs': { wide: ['dentist-wide', 'dentist-teeth', 'dentist-painless', 'dentist-blue'], tall: ['dentist-yi', 'dentist', 'dentist-yi-green', 'clinic'] },
};
const SIGN_TALL = ['herbal', 'incense', 'clinic', 'watch', 'dentist', 'goldsmith', 'wanhinglung'];
/** what a yellow board says: dark words on gold */
export const GOLD_WORDS: readonly string[] = ['rice', 'tailor', 'cakes', 'goldsmith'];
const SIGN_GOLD = GOLD_WORDS;
/** a board as high as it is wide takes one word */
const SIGN_ONE = ['fortune', 'tea', 'noodle', 'wine'];
/** true for a part that is a lantern box (see BOX_LAMP) */
function boxLamp(p: PlacePart, mark?: PlaceMark): boolean {
  if (!p.soft || p.rot || p.drum || !(p.shade in BOX_LAMP) || NOT_LAMP[mark?.kind ?? '']) return false;
  const lo = Math.min(p.hx, p.hy, p.hz), hi = Math.max(p.hx, p.hy, p.hz);
  if (lo < 0.1 || hi > 0.5 || hi / lo > 3.2) return false;
  // a red box is a lantern only in a string of them
  return p.shade !== 'red' || ((!mark || mark.kind.startsWith('lantern')) && lo >= 0.2 && hi <= 0.45);
}
/** The words on a board: by whose it is where the Build says, else one of the street's own, fitted to the board. */
/** which words a board gets (a signs.ts id), or null for a board too small for any */
export function wordOn(look: Look, p: PlacePart, mark?: PlaceMark, own?: readonly string[]): string | null {
  const alongX = p.hx >= p.hz, wide = (alongX ? p.hx : p.hz) * 2, tall = p.hy * 2;
  const lying = wide >= tall * 1.4, set = BOARDS[mark?.id ?? ''];
  if (tall < 0.4 || wide < 0.3) return null;
  const one = !lying && tall < wide * 1.4;
  if (one && set) return null;
  const h = Math.sin(p.x * 12.9898 + p.z * 78.233 + p.y * 37.7) * 43758.5453, f = h - Math.floor(h);
  const all = own && (own.length === 1 || lying) ? own : one ? SIGN_ONE : set ? (lying ? set.wide : set.tall) : lying ? SIGN_WIDE : SIGN_TALL;
  // (a word written downwards is lost on a lying board, and one written across on a standing one)
  const fits = all.filter((id) => { const a = look.atlas.rect(id).aspect; return one || (lying ? a > 1.15 : a < 0.87); }), from = fits.length ? fits : all;
  // (a mark's id up to '@' is whose it is: 'trains@gate' is 'trains')
  return SIGN_OF[(mark?.id ?? '').split('@')[0]] ?? from[Math.floor(f * from.length)];
}
function signOn(look: Look, chunk: KitChunk, p: PlacePart, mark?: PlaceMark, own?: readonly string[]): RGB | null {
  const alongX = p.hx >= p.hz, wide = (alongX ? p.hx : p.hz) * 2, tall = p.hy * 2, deep = (alongX ? p.hz : p.hx) * 2;
  const pick = wordOn(look, p, mark, own);
  if (!pick) return null;
  const r = look.atlas.rect(pick), height = Math.min(tall * 0.92, (wide * 0.94) / r.aspect);
  const turn = new THREE.Matrix4().makeRotationY(alongX ? 0 : Math.PI / 2);
  // (a board that is turned, a sign on a spindle or a gate's leaf, keeps its words: its own turn first)
  const at = p.rot ? new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion(p.rot.x, p.rot.y, p.rot.z, p.rot.w), new THREE.Vector3(1, 1, 1)).multiply(turn) : turn.setPosition(p.x, p.y, p.z);
  look.sign(chunk, pick, at, height, { depth: deep + 0.06, lamp: false });
  if (!r.spec.bg) return null;
  const g = new THREE.Color(r.spec.bg);
  return [g.r, g.g, g.b];
}

/** A small place for trying the dressing on: a paved yard and two walls of homes, written as a Build would give them. */
export function testPlace(x: number, y: number, z: number): PlaceInput {
  const parts: PlacePart[] = [], box = (shade: string, a: number, b: number, c: number, hx: number, hy: number, hz: number, more: Partial<PlacePart> = {}) => { parts.push({ shade, x: x + a, y: y + b, z: z + c, hx, hy, hz, ...more }); };
  box('floor', 0, -0.25, 3, 14, 0.25, 6);
  // a shop awning in red cloth, a line of washing, pots, crates, a rail, a sign
  const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.35);
  box('red', -6, 3.0, 0.9, 2.6, 0.035, 0.9, { rot: { x: tilt.x, y: tilt.y, z: tilt.z, w: tilt.w } });
  for (let i = 0; i < 5; i++) box(i % 3 === 0 ? 'red' : 'cloth', 2 + i * 0.9, 5.2, 1.1, 0.35, 0.5 + (i % 2) * 0.2, 0.03, { soft: true });
  box('rail', 4, 5.75, 1.1, 2.4, 0.015, 0.015, { soft: true });
  for (const px of [-10, -2.5, 5.5]) { box('trim', px, 0.22, 1.2, 0.26, 0.22, 0.26, { drum: true }); box('plant', px, 0.85, 1.2, 0.4, 0.4, 0.4, { soft: true }); }
  box('wood', 8.5, 0.25, 1.0, 0.35, 0.25, 0.25); box('wood', 9.1, 0.25, 1.3, 0.35, 0.25, 0.25); box('wood', 8.8, 0.75, 1.1, 0.35, 0.25, 0.25);
  box('sign', 1.2, 4.2, 0.5, 0.35, 1.3, 0.08);
  box('slab', 0, 14.15, -1.3, 14.2, 0.15, 1.9);
  const walls: HomeWall[] = [
    { face: { along: 'x', at: z, out: 1 }, u: [x - 12.8, x + 0], y0: y, rows: ['wLdB#wCw', 'BwCwaLwd', 'wkwTwBAw', 'DsDwsDDs'], back: 3, seed: 5 },
    { face: { along: 'x', at: z, out: 1 }, u: [x + 0, x + 12.8], y0: y, rows: ['XwLw', 'wBwC', 'CwXw', 'TwBw', 'DssD'].map((s) => s + s.split('').reverse().join('')), back: 3, seed: 9 },
  ];
  return { parts, walls, marks: [] };
}
