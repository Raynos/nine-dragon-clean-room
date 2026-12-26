// What each part of the city is. Its file gives 285,000 painted boxes and bars and 60,000 measured pieces a size, a colour and a surface, and no name: here each gets one,
// by its size and by what stands beside it in the file (a stall is five rows, one after the other). So whoever can draw a stall can draw every stall (src/zone/city/painted.ts).
//
//   const sorted = sortCity(file.drawn, built.geo.solids);      kindAt(sorted, s.nth!): the kind of any solid of the city. A part's number (Solid.nth, src/core/place.ts) counts the
//                                                              file's rows first, then its bars, then the solids of the measured pieces
//
// Nothing is drawn or built here, and no solid is changed by it.
import type { Solid } from '../core/place';
import type { DrawnFile } from './drawn';
import { isRoomFloor } from './pieces';

/** every kind, and which lane draws it. `null`: nobody has asked for it, it stays as it is */
export const OWNERS = {
  // things
  'street stall': 'things', 'market stall': 'things', tent: 'things', awning: 'things', 'porch cloth': 'things', 'lean-to': 'things', 'tin roof': 'things', hood: 'things', washing: 'things', 'wash rod': 'things', pennant: 'things', cloth: 'things',
  sign: 'things', lantern: 'things', 'light strip': 'things', tube: 'things', 'air box': 'things', duct: 'things', tank: 'things', crate: 'things', table: 'things', bicycle: 'things', drum: 'things', planter: 'things', bracket: 'things', strut: 'things',
  // fronts
  house: 'fronts', 'back wall': 'fronts', bay: 'fronts', 'wall block': 'fronts', balcony: 'fronts', cage: 'fronts', window: 'fronts', pipe: 'fronts', shop: 'fronts',
  // surfaces
  step: 'surfaces', 'step edge': 'surfaces', 'stair side': 'surfaces', rail: 'surfaces', 'rail post': 'surfaces', floor: 'surfaces', wall: 'surfaces', parapet: 'surfaces', column: 'surfaces', cornice: 'surfaces', door: 'surfaces', shutter: 'surfaces',
  // rooms
  'room floor': 'rooms', 'room wall': 'rooms', 'room lid': 'rooms', shelf: 'rooms', 'lit panel': 'rooms',
  // moving
  'lift car': 'moving',
  // nobody's
  girder: null, glass: null, arm: null, other: null,
} as const satisfies Record<string, 'things' | 'fronts' | 'surfaces' | 'rooms' | 'moving' | null>;
export type Kind = keyof typeof OWNERS;
export const KINDS = Object.keys(OWNERS) as readonly Kind[];
const NO = Object.fromEntries(KINDS.map((k, i) => [k, i])) as Record<Kind, number>;

/** `kind`: by a part's number, the number of its kind in KINDS; `head`: the number of the first part of the thing it belongs to (its own, if it is alone); `rows`: how many of the numbers are rows */
export interface Sorted { kind: Uint8Array; head: Int32Array; rows: number }
export const numberOf = (k: Kind): number => NO[k];
export const kindAt = (s: Sorted, i: number): Kind => KINDS[s.kind[i]!]!;

type Row = readonly number[];
const near = (a: number, b: number, e = .025): boolean => Math.abs(a - b) <= e, among = (v: number, a: number, b: number): boolean => v >= a && v <= b;
/** how far apart two of them stand, seen from above */ const apart = (a: Row, b: Row): number => Math.hypot(a[0]! - b[0]!, a[2]! - b[2]!);
const NONE: Row = Array.from({ length: 13 }, () => NaN);

/** a thing of several rows that stand one after the other in the file: its kind, and how many */
function group(rows: readonly Row[], i: number): [Kind, number] | null {
  const r = rows[i]!, l = r[3]!, h = r[4]!, w = r[5]!, s = r[8]!, a = rows[i + 1] ?? NONE, b = rows[i + 2] ?? NONE, d = rows[i + 4] ?? NONE; if (apart(r, a) > 4) return null;
  if (s === 3 && near(h, .55) && near(w, .72) && near(a[4]!, .05) && near(b[4]!, .22) && near(d[4]!, .05) && d[8] === 14) return ['street stall', 5];
  if (s === 8 && near(h, 1.1, .11) && near(w, 1.5) && a[8] === 14 && near(a[3]!, .56, .05)) { let n = 1; while (n < 12 && rows[i + n]?.[8] === 14 && rows[i + n]![3]! < .65) n++; return ['market stall', n]; }
  if (s === 8 && h > 2 && a[8] === 14 && near(a[4]!, .14)) return ['tent', 2];
  if ((s === 14 || s === 3) && h <= .06 && among(w, .5, 1.7) && l > 1.2 && near(a[4]!, .22) && near(a[5]!, .02)) return ['awning', 2];
  return null;
}
/** Is it one of a flight: does another as large lie a tread further, and higher or lower, near it in the file? */
function treads(rows: readonly Row[], i: number): boolean {
  const r = rows[i]!; for (let k = Math.max(0, i - 3); k <= i + 3 && k < rows.length; k++) { if (k === i) continue; const o = rows[k]!; if (o[6] === r[6] && near(o[3]!, r[3]!, .03) && near(o[5]!, r[5]!, .03) && among(apart(o, r), .1, 1.6) && among(Math.abs(o[1]! - r[1]!), .02, 1.2)) return true; } return false;
}
/** a row that is a thing of its own */
function single(rows: readonly Row[], i: number): Kind {
  const [, , , l, h, w, , , s] = rows[i] as [number, number, number, number, number, number, number, number, number], long = Math.max(l, w), short = Math.min(l, w);
  switch (s) {
    case 1: return h > .6 && h < 3.4 && short <= 3.2 ? 'bay' : 'wall block';
    case 4: return 'sign';
    case 5: return h <= .6 && short >= .8 ? 'floor' : 'wall';
    case 6: return 'planter';
    case 8: return 'shop';
    case 9: return 'glass';
    case 11: return among(h, 1, 1.4) && short < .3 ? 'window' : h > 1.9 && short < .3 ? 'door' : 'crate';
    case 13: return near(l, 1.9) && near(h, 3) && near(w, 1.9) ? 'lift car' : near(l, .5) && near(h, .75) ? 'lantern' : near(h, .06) ? 'light strip' : 'lit panel';
    case 14: return near(l, .5) && near(w, .05) ? 'washing' : near(l, .44) && near(w, .03) ? 'pennant' : near(h, .08) && w > .9 && l > 1.5 ? 'porch cloth' : 'cloth';
    case 22: return 'girder';
  }
  if (among(l, .18, .75) && among(h, .08, .72) && w >= .6 && treads(rows, i)) return 'step';
  if (h <= .025 && short <= .1) return 'step edge';
  if (s === 3) {
    if (near(h, .16) && near(w, .7)) return 'hood';
    if (long >= .6 && h <= .035 && short <= .035) return 'cage'; if (h > .6 && long <= .05) return 'cage';
    if (near(h, .05, .012) && near(short, .05, .012)) return 'wash rod';
    if (among(h, .5, .66) && among(short, .39, .52) && among(long, .55, 1)) return 'air box';
    if (among(h, 2, 2.4) && short <= .12 && long <= 1.4) return 'door'; if (h > 1.8 && short <= .12) return 'shutter';
    if (near(h, .04, .012) && among(short, .3, .8) && long < 4) return 'shelf';
    if (h <= .05 && near(l, w, .06) && among(l, .9, 2.2)) return 'duct';
    if (among(h, .045, .2) && w > 1 && l > 1.4) return w > 3 && l > 3 ? 'tin roof' : 'lean-to';
    if (h > .5 && short >= .35 && long < 2.6) return h > 1.1 ? 'tank' : 'crate'; if (short <= .14 && h <= .4) return long > 1 ? 'rail' : 'bracket';
    if (h <= .3 && short >= .6) return 'tin roof'; if (h > .7 && short <= .3) return h > 1.6 && long <= .5 ? 'column' : 'parapet'; return h > .35 && short > .6 ? 'crate' : 'other';
  }
  // (concrete, 0, and paving, 2)
  if (s === 0 && among(h, .45, .95) && among(short, .35, .62) && among(long, .48, 1)) return 'air box';
  if (among(h, 2.6, 3) && short <= .13) return 'room wall'; if (near(h, .06, .012) && near(short, 2.2, .4)) return 'room lid'; if (isRoomFloor(s, [l, h, w])) return 'room floor';
  if (short <= .14 && among(h, .45, 1.9) && long <= .8) return 'stair side'; if (h <= .13 && short <= .14) return 'rail';
  if ((among(h, 1.1, 1.8) && among(short, .5, 1.45) && long <= 1.8 && near(l, w, .75)) || (near(h, 2) && near(l, .5) && near(w, 2))) return 'duct';
  if (h <= .3 && s === 0 && among(w, .8, 1.5) && among(l, 1.4, 5)) return 'balcony'; if (h <= .75 && short >= .75) return 'floor'; if (h <= 1.5 && short >= .75) return long > 1.6 ? 'parapet' : 'crate';
  if (h >= 1.6 && long <= 1.6 && short >= .2) return 'column'; if (among(h, .4, 1.5) && short <= .6 && long > 1) return 'parapet';
  if (h > 1.5) return 'wall'; if (h <= .9 && long > .9) return 'cornice'; return h < 1.5 && short >= .25 ? 'crate' : 'other';
}

/** two bars of one bicycle's frame: as thick, in one colour, and near by */
const framed = (a: Row, b: Row): boolean => b[6] === .04 && b[8] === 3 && b[7] === a[7] && Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) < 1.4;
function bars(list: readonly Row[], i: number): [Kind, number] {
  const b = list[i]!, t = b[6]!, s = b[8]!, up = Math.abs(b[4]! - b[1]!), flat = Math.hypot(b[3]! - b[0]!, b[5]! - b[2]!), long = Math.hypot(up, flat), upright = flat < .02, level = up < .02;
  if (s === 13) return ['tube', 1]; if (s === 14 || s === 11) return [s === 14 ? 'cloth' : 'crate', 1];
  if (s === 3 || s === 22) {
    if (t === .04 && upright && among(up, .6, .8)) { let n = 1; while (n < 4 && list[i + n]?.[6] === .04 && list[i + n]![0] === list[i + n]![3] && list[i + n]![2] === list[i + n]![5] && apart(b, list[i + n]!) < 1.2) n++; if (n === 4) return ['table', 4]; }
    // (four bars of a frame and the grey one one steers with: 2,800 of them are parked in rows)
    if (t === .04 && !upright && long < 1.2) { let n = 1; while (n < 4 && list[i + n] && framed(b, list[i + n]!)) n++; if (n > 1) { const c = list[i + n]; return ['bicycle', c && c[6] === .03 && apart(b, c) < 1.6 ? n + 1 : n]; } }
    if (among(t, .25, .6) && upright && up < 1.3) return ['drum', 1]; if (t <= .05 && long < 2.2) return ['bracket', 1]; if (t > .6 && upright && up < 3) return ['tank', 1]; if (t >= 1.2) return ['girder', 1];
    return ['pipe', 1];
  }
  if (t === .09 && b[4]! < b[1]!) return ['arm', 1]; if (near(t, .05, .012) && upright && up < 1.7) return ['rail post', 1]; if (t <= .08) return [upright && up > 1.7 ? 'pipe' : 'rail', 1];
  if (t > .9 && up < 3.2) return ['tank', 1]; if (near(t, .12, .012) && !upright && !level && long < 2.5) return ['strut', 1]; if (upright) return [t >= .2 ? 'column' : up < 1.7 ? 'rail post' : 'pipe', 1];
  return [t <= .22 ? 'rail' : 'girder', 1];
}

/** All painted parts of a city, sorted: 285,000 in about 60 ms on a fast Mac, so it is asked for only if somebody draws one (src/zone/city/painted.ts) */
export function sortDrawn(file: Pick<DrawnFile, 'rows' | 'bars'>): Sorted {
  const { rows, bars: round } = file, n = rows.length, kind = new Uint8Array(n + round.length), head = new Int32Array(n + round.length), put = (from: number, many: number, k: Kind): void => { kind.fill(NO[k], from, from + many); head.fill(from, from, from + many); };
  for (let i = 0; i < n;) { const g = group(rows, i), many = g ? Math.min(g[1], n - i) : 1; put(i, many, g?.[0] ?? single(rows, i)); i += many; }
  for (let i = 0; i < round.length;) { const [k, many] = bars(round, i); put(n + i, many, k); i += many; }
  return { kind, head, rows: n };
}
/** A measured piece's own: what it was built as says more than its size. Its paint is its surface and 16, houses have 64 to 79, bare back walls 80 (pieces.ts, paintOf) */
export function kindOfPiece(s: Solid): Kind {
  const as = s.paint?.as ?? 16; if (among(as, 64, 79)) return 'house'; if (as === 80) return 'back wall'; if (as === 17) return 'wall block'; if (as === 24) return 'shop'; if (as === 25) return 'glass';
  const thin = Math.min(s.hx, s.hz) * 2, long = Math.max(s.hx, s.hz) * 2, high = s.hy * 2, leans = !!s.rot && Math.abs(s.rot.x) + Math.abs(s.rot.z) > 1e-4; if (as === 38) return 'girder';
  if (leans || s.hull) return thin <= .25 && high <= .25 ? 'rail' : 'girder'; if (s.tone === 'floor') return s.hx * 2 <= .8 && high <= .8 && s.rot ? 'step' : 'floor';
  if (thin <= .2 && high <= .2) return long < 2 && as === 19 ? 'bracket' : 'rail'; if (high <= .4 && thin >= .8) return as === 19 ? 'tin roof' : 'floor'; if (among(high, .4, 1.5) && thin <= .6) return 'parapet'; if (high > 1.6 && long <= 2.5) return 'column'; return 'wall';
}
/** the painted parts and the measured ones. `solids`: the whole city's, before it is cut into cells (a cut wall is no smaller wall) */
export function sortCity(file: Pick<DrawnFile, 'rows' | 'bars'>, solids: readonly Solid[]): Sorted {
  const { kind, head, rows } = sortDrawn(file), from = kind.length; let end = from; for (const s of solids) if (s.nth !== undefined && s.nth >= end) end = s.nth + 1;
  const all = new Uint8Array(end), heads = Int32Array.from({ length: end }, (_, i) => i); all.set(kind); heads.set(head); for (const s of solids) if (s.nth !== undefined && s.nth >= from) all[s.nth] = NO[kindOfPiece(s)]; return { kind: all, head: heads, rows };
}
