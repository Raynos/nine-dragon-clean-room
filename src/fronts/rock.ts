// The windows that people have broken into the bare rock. From afar the rock's own shader draws them (pages/city/look.ts); from 22 m on each stands there as a thing: a pane with its room, in a seat of rough concrete
// or planks. Where each one is, how it is turned and what its dice are is reckoned beforehand from the rock's mesh (tools/zone/rock-homes.ts), by the shader's own rules, so that it comes in where one has seen it.
import type { Paint, Shape, V3 } from '../look/parts/shape';
import type { Bay, Behind, Front, Home, Hung } from './form';
import { LAMPS } from './middle';
import { cloth, turned } from '../look/things/make';
import { hash } from './plain';

const f = Math.fround, U = 2 ** 32;
/** three's `hash` of a whole number, before it is made a fraction: the shader's die */
export function die(v: number): number { const s = (Math.imul(Math.max(0, Math.trunc(v)) >>> 0, 747796405) + 2891336453) >>> 0, w = Math.imul(((s >>> ((s >>> 28) + 4)) ^ s) >>> 0, 277803737) >>> 0; return ((w >>> 22) ^ w) >>> 0; }
const part = (n: number): number => f(f(n) * f(1 / U)), fr = (v: number): number => v - Math.floor(v), smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** m: a window's place on the rock, along and up. Five by three of them are a stretch of rock, with one group in it or none */
export const PLACE = { wide: 2.7, high: 3.1 } as const;
export type Hole = 'door' | 'small' | 'plain' | 'broad';
/** m: half as wide and half as high as each kind of hole is */
export const HALF: Record<Hole, readonly [number, number]> = { door: [.4, .925], small: [.33, .43], plain: [.46, .59], broad: [.6, .5] };
/** What is in that place, or null: bare rock. As pages/city/look.ts has it: three or four holes side by side along a ledge that rises or falls a little, their sills on one line, moved together, and at times one or two more over them.
 *  `x`, `y`: the middle of the hole from the place's corner (m) */
export function rockDie(cx: number, cy: number): { own: number; is: Hole; x: number; y: number } | null {
  const tier = Math.floor(cy / 3), above = tier * 9.3, five = Math.floor(cx / 5); if (part(die(five + 900 + tier * 47)) < .76 - .32 * smooth(348, 358, above) + .28 * smooth(424, 434, above)) return null;
  const lot = part(die(five + 1300 + tier * 53)), l = (n: number): number => fr(f(lot * n)), col = cx - five * 5, row = cy - tier * 3, n = l(61) >= .55 ? 4 : 3, left = Math.floor(l(13) * (6 - n)), base = Math.floor(l(29) * 2), over = Math.floor(l(7) * 3);
  if (!(row === base && col >= left && col < left + n) && !(row === base + 1 && col > left && col <= left + over)) return null;
  const own = die(cx + 8000 + cy * 71), d = part(own), k = (m: number): number => fr(f(d * m)); if (d < .08) return null;
  const kind = k(67), is: Hole = kind < .1 ? 'door' : kind < .4 ? 'small' : kind < .8 ? 'plain' : 'broad', aside = col + .5 - left - n / 2, line = 1.5 + (l(41) - .5) * .7 * aside;
  return { own, is, x: PLACE.wide / 2 - aside * .25 + (k(211) - .5) * .2, y: is === 'door' ? Math.min(line + .125, 2) : line + (k(157) - .5) * .3 - .59 + HALF[is][1] };
}
/** from this die on somebody is at home: two of three */
export const LIT = .39;
/** what is behind it: the same light, in the same colour, behind the same curtain (`lamp`, `cloth`: src/fronts/middle.ts, LAMPS, and the number a curtain's cloth goes by). Fewer than half have a curtain */
export function rockBehind(own: number): Behind {
  const d = part(own), k = (n: number): number => fr(f(d * n)), lamp = k(113) >= .88 ? (k(83) >= .6 ? 3 : 2) : k(37) >= .5 ? 6 : 5, c = k(91);
  return { home: (['living', 'kitchen', 'bedroom', 'mahjong', 'workshop'] as Home[])[Math.floor(k(151) * 5)]!, lit: d >= LIT ? ((k(29) * .65 + .35) * .72 - .185) / .553 : 0, hue: LAMPS[lamp]!, curtain: c < .55 ? 0 : c, own: { lamp, cloth: d }, ...(d >= LIT && k(307) < .25 && { somebody: true as const }) };
}

/** `way`: somebody walks right past it; `air`: nothing stands before or below it for a good metre */
export interface RockHome { at: V3; /** degrees, 0 looks along +z */ turn: number; own: number; is: Hole; /** m, its hole on this slant */ wide: number; way: boolean; air: boolean; /** the rock ends or turns less than half a metre from it */ tight: boolean }
const KINDS: readonly Hole[] = ['door', 'small', 'plain', 'broad'];
const ROW = 22;
export function packRock(all: readonly RockHome[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(all.length * ROW), v = new DataView(out.buffer); all.forEach((h, i) => { const o = i * ROW; h.at.forEach((q, k) => v.setFloat32(o + k * 4, q, true)); v.setUint32(o + 12, h.own, true); v.setInt16(o + 16, Math.round(h.turn * 90), true); v.setUint16(o + 18, Math.round(h.wide * 1000), true); v.setUint8(o + 20, (h.way ? 1 : 0) + (h.air ? 2 : 0) + KINDS.indexOf(h.is) * 8 + (h.tight ? 32 : 0)); }); return out;
}
export function unpackRock(file: Uint8Array): RockHome[] {
  if (file.byteLength % ROW) throw new Error('The file of the rock windows is cut off'); const v = new DataView(file.buffer, file.byteOffset, file.byteLength);
  return Array.from({ length: file.byteLength / ROW }, (_, i) => { const o = i * ROW, b = v.getUint8(o + 20); return { at: [v.getFloat32(o, true), v.getFloat32(o + 4, true), v.getFloat32(o + 8, true)], own: v.getUint32(o + 12, true), turn: v.getInt16(o + 16, true) / 90, wide: v.getUint16(o + 18, true) / 1000, way: !!(b & 1), air: !!(b & 2), is: KINDS[(b >> 3) & 3]!, tight: !!(b & 32) }; });
}

/** m: so far its seat stands out of the rock (its sill SILL), so far it goes back into it, and round the hole. The rock round it is broken out to a lip that stands LIP before it, SILL where somebody walks past: so one looks into a hole */
export const LIP = .36, OUT = .2, SILL = .25, BACK = .16, ROUND = .13;
/** One hole as a front of a single bay. Most have nothing on them; where nobody passes and there is air below, some have a rail, a cage or washing. A door's leaf: doorOf */
export function rockFront(h: RockHome): Front {
  const seed = h.own % 1_000_003, b = (k: number): number => hash(seed + k), wide = PLACE.wide, high = HALF[h.is][1] * 2, x = (wide - h.wide) / 2, y = .3, a = h.turn * Math.PI / 180, k = b(41), door = h.is === 'door', hung: Hung[] = [];
  const it = (is: Hung['is'], o: Partial<Hung>): void => { hung.push({ is, x: 0, y, wide: h.wide + .3, high, out: .5, seed: seed + 9, ...o }); };
  if (door) { /* (nothing hangs before a door) */ } else if (h.air && k < .12) it('cage', { wide: h.wide + .2 }); else if (h.air && k < .24) it('washing', { y: y - .2, wide: 1.6, high: 1.5, out: .8 }); else if (k < .4) it('pipe', { x: h.wide / 2 + .62, y: y - .9, high: 2.4, wide: .12, out: .14 });
  const bay: Bay = { col: 0, row: 0, x: 0, y: 0, wide, high: y + high + .3, hole: { x, y, wide: h.wide, high }, fill: door ? { is: 'own', id: 'rock door' } : { is: 'window', kind: 'wide', behind: rockBehind(h.own) }, hung, seed };
  return { id: `rock ${h.at.map((v) => v.toFixed(1)).join(' ')}`, at: [h.at[0] - Math.cos(a) * wide / 2, h.at[1] - high / 2 - y, h.at[2] + Math.sin(a) * wide / 2], turn: h.turn, wide, high: bay.high, deep: .3, seed, street: h.way, free: h.way ? 1 : 0, reach: h.way ? SILL : .9, before: OUT, rock: { own: h.own, lip: h.way ? SILL : LIP, tight: h.tight, ...(door && { door: true as const, lamp: lampSide(h) }) }, bays: [bay] };
}
/** m from the middle of a door: where the lamp beside every second one hangs. The shader shows it from afar as a point */
export const LAMP = { aside: .7, up: .75 } as const;
/** on which side of its door, as he sees it who stands before it: where the place has more room; 0 none */
function lampSide(h: RockHome): -1 | 0 | 1 {
  if (fr(f(part(h.own) * 23)) >= .5) return 0; const a = h.turn * Math.PI / 180, z = Math.abs(Math.sin(a)) > Math.abs(Math.cos(a)), along = z ? h.at[2] : h.at[0], here = along - Math.floor(along / PLACE.wide) * PLACE.wide;
  return (here < PLACE.wide / 2 ? 1 : -1) * Math.sign(z ? -Math.sin(a) : Math.cos(a)) as -1 | 1;
}
/** what a door in the rock may be painted, by its die: the shader has the same three */
export const LEAF: readonly V3[] = [[.075, .125, .09], [.17, .07, .045], [.08, .11, .135]];
/** A door in its hole: a leaf of boards with a small pane, and a lamp beside every second one. No landing, boards or ladder: they would bear nobody, and he can fly to every one of them */
export function doorOf(s: Shape, [l, b, r, t]: readonly [number, number, number, number], { own, lamp }: NonNullable<Front['rock']>, of: { stone: Paint; wood: Paint; iron: Paint; leaf: (dye: V3) => Paint }): void {
  const d = part(own), k = (n: number): number => fr(f(d * n)), dye = LEAF[Math.floor(k(53) * 3)]!, back = OUT - .13, q = rockBehind(own), w = r - l, m = (l + r) / 2, y0 = b + (t - b) * .65, y1 = b + (t - b) * .89;
  for (let i = 0; i < 4; i++) s.box([l + w * i / 4 + .004, b, -.1], [l + w * (i + 1) / 4 - .004, t, back + (i % 2) * .006], of.leaf(dye.map((v) => v * [.95, 1.12, 1, 1.18][i]!) as unknown as V3), { skip: 'z' });
  s.box([m - w * .25 - .03, y0 - .03, back], [m + w * .25 + .03, y1 + .03, back + .02], of.leaf(dye.map((v) => v * 1.4) as unknown as V3), { skip: 'z' }); s.pane({ at: [m - w * .25, y0, back + .022], wide: w * .5, tall: y1 - y0, room: 4, lit: q.lit && .25 + .75 * q.lit, colour: [q.own!.lamp, 0, d] });
  s.box([r - .14, b + .86, back], [r - .06, b + 1.06, back + .02], of.iron, { skip: 'z' }); s.tube([[r - .1, b + .96, back + .02], [r - .1, b + .96, back + .07], [r - .22, b + .96, back + .07]], .012, of.iron, 5, true);
  if (lamp) { const g = SILL - .11, x = m + lamp * LAMP.aside, y1 = (t + b) / 2 + LAMP.up; s.tube([[x, y1 + .16, -.1], [x, y1 + .16, g], [x, y1 + .06, g]], .012, of.iron, 5, true); turned(s, [x, y1 + .01, g], [[.105, 0], [.03, .07]], of.iron, 8); s.box([x - .032, y1 - .045, g - .032], [x + .032, y1 + .02, g + .032], { scan: 'plain', tint: [1, .66, .34], glow: .16 }); }
}
/** A pad of moss over an edge at height `y`: thick in the middle, nothing at its ends, and its lower rim hangs down unevenly. */
function moss(s: Shape, x0: number, x1: number, y: number, hangs: number, front: number, seed: number, paint: Paint): void {
  const a = hash(seed + 91) * 6.28, c = hash(seed + 92) * 6.28, wide = x1 - x0;
  cloth(s, (u, v) => {
    const x = u * wide, full = Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** .45, lump = .5 + .3 * Math.sin(x * 17 + a) + .2 * Math.sin(x * 39 + c), rise = (.045 + .05 * lump) * full, down = hangs * (.25 + .75 * lump) * full, t = Math.min(1, v / .6);
    const out = v < .6 ? front - .025 + (.035 + .03 * lump) * full * Math.sin(t * Math.PI * .62) : (front + (.01 + .03 * lump) * full) * (1 - (v - .6) / .4) - BACK * (v - .6) / .4;
    return [x0 + x, y - down + (down + rise) * Math.sin(t * Math.PI / 2) ** 1.2, out];
  }, 9, 5, paint, { one: true, wide, tall: hangs + front });
}
/** The rock round it, broken out by hand: dark where it was cut, in facets, a lip that stands before the seat, and from there back into the rock. `lip`: m */
function hewn(s: Shape, [l, b, r, t]: readonly [number, number, number, number], seed: number, lip: number, tight: boolean, door: boolean, of: { cut: Paint; rock: Paint }): void {
  const h = (i: number, k: number): number => hash(seed * 5 + i * 13 + k), e = ROUND * .8, L = l - e, R = r + e, B = b - (door ? .12 : .09), T = t + e, rings: V3[][] = [];
  const sides: readonly (readonly [number, number, number, number, number, number])[] = [[L, B, R, B, 0, -1], [R, B, R, T, 1, 0], [R, T, L, T, 0, 1], [L, T, L, B, -1, 0]];
  sides.forEach(([x0, y0, x1, y1, nx, ny], side) => {
    const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / .17)), [px, py] = [sides[(side + 3) % 4]![4], sides[(side + 3) % 4]![5]];
    for (let i = 0; i < n; i++) {
      const j = side * 40 + i, u = (i + (i ? (h(j, 1) - .5) * .5 : 0)) / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, dx = i ? nx : (nx + px) * .75, dy = i ? ny : (ny + py) * .75, low = side === 0 && i > 0, top = low ? .13 : lip, wide = tight ? .35 : 1;
      const at = (o: number, z: number): V3 => [x + dx * o, y + dy * o, z]; rings.push([at(0, .02), at(.03 * h(j, 2) * wide, top * (.72 + .28 * h(j, 3))), at((.05 + .09 * h(j, 4)) * wide, top * (.4 + .45 * h(j, 5))), at((.13 + .17 * h(j, 6)) * wide, -.2)]);
    }
  });
  rings.forEach((a, i) => { const c = rings[(i + 1) % rings.length]!, shade = .75 + .5 * h(i, 7), rock = { ...of.rock, tint: of.rock.tint!.map((v) => v * shade) as unknown as V3 }; for (let k = 0; k < 3; k++) s.quad(a[k + 1]!, c[k + 1]!, c[k]!, a[k]!, k ? rock : of.cut); });
}
/** The seat it sits in: no two alike, no edge straight, let into the rock, and moss has crept over it */
export function seatOf(hole: readonly [number, number, number, number], seed: number, s: Shape, of: { stone: Paint; wood: Paint; moss: Paint; cut: Paint; rock: Paint }, { lip, tight, door }: NonNullable<Front['rock']>): void {
  hewn(s, hole, seed, lip, tight, !!door, of);
  const box = (a: V3, b: V3, paint: Paint): void => s.box(a, b, paint, { skip: 'z' });
  const [l, b, r, t] = hole, h = (k: number): number => hash(seed * 3 + k), planks = h(1) < .35, paint = planks ? of.wood : of.stone;
  // (three pieces to a side, each a little wider or narrower and further out than the next: broken out by hand and patched up)
  for (const [e, side] of [[l, -1], [r, 1]] as const) { let y = b - .02; const n = planks ? 1 : 3; for (let i = 0; i < n; i++) { const up = i === n - 1 ? t + .02 : y + (t - b) / n * (.8 + .4 * h(20 + i + side)), w = ROUND * (.7 + .7 * h(30 + i * 3 + side)), z = OUT - .05 * h(40 + i * 5 + side); box([side < 0 ? e - w : e, y, -BACK], [side < 0 ? e : e + w, up, z], paint); y = up; } }
  const over = ROUND * (.9 + .6 * h(50)); box([l - ROUND * (1 + .5 * h(51)), t, -BACK], [r + ROUND * (1 + .5 * h(52)), t + over, OUT + (planks ? .02 : -.02 * h(53))], paint);
  if (!planks) box([l + (r - l) * .2 * h(54), t + over - .01, -BACK], [r - (r - l) * .35 * h(55), t + over + .06, OUT - .06], paint);
  box([l - ROUND * (1.1 + .5 * h(56)), b - .1, -BACK], [r + ROUND * (1.1 + .5 * h(57)), b, SILL], of.stone); box([l + .1 * h(58), b - .2 - .1 * h(59), -BACK], [r - .3 * h(60), b - .1, OUT * .55], of.stone);
  // (moss from the rock above hangs over the lintel in one ragged pad, and a little lies on the sill)
  if (h(61) < .7) { const wide = (r - l) * (.45 + .6 * h(62)), x = l - .14 + (r - l + .28 - wide) * h(63); moss(s, x, x + wide, t + ROUND + .06, .1 + .12 * h(64), lip, seed, of.moss); }
  if (h(83) < .5) { const x = h(84) < .5 ? l - ROUND : r - .16; moss(s, x, x + .26, b, .09, SILL, seed + 5, of.moss); }
}
