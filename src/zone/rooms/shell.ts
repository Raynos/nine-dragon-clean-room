// What a room is made of (card.ts): its solids, and its picture in five parts: floor and ceiling, and each wall with what stands at it. A wall is seen from
// inside only, and goes with its things whenever the lens stands behind it: so one looks into a room of 3 by 4 m as into a doll's house (lens.ts).
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { clips, type Peg } from './pegs';
import { LOOKS, seedOf, sizeOf } from '../../look/things/all';
import { Boxes } from '../../look/light/boxes';
import { roundOf } from '../../look/light/round';
import { BLACK, BRASS, ball, plain, turned } from '../../look/things/make';
import { FINISHES, type Finish } from '../../look/things/room';
import type { Look } from '../../look/things/thing';
import { DOORWAY, THICK, hull, into, middle, type Bulb, type Piece, type RoomCard, type Side } from './card';

export const SIDES: readonly Side[] = ['door', 'back', 'left', 'right'];
export const lookOf = (name: string | Look): Look => { if (typeof name !== 'string') return name; const l = LOOKS.find((x) => x.name === name); if (!l) throw new Error(`no thing is called ${name}`); return l; };
export const finishOf = (c: RoomCard): Finish => { const all = FINISHES[c.taste]; return all[(c.finish ?? seedOf(c.id)) % all.length]!; };

/** half of what a thing takes on the floor, along x and z, as it is turned */
export function halves(p: Piece): readonly [number, number] { const [w, d] = sizeOf(lookOf(p.it)), a = (p.turn ?? 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return [(w * c + d * s) / 2, (w * s + d * c) / 2]; }
/** The wall it goes with: the one its edge is nearest to, if that is under half a metre. Null: it stands free, and is always seen */
export function sideOf(c: RoomCard, p: Piece): Side | null {
  const [w, d] = c.size, [hx, hz] = halves(p), [x, z] = p.at, gaps: [Side, number][] = [['left', x - hx + w / 2], ['right', w / 2 - x - hx], ['back', z - hz + d / 2], ['door', d / 2 - z - hz]]; const [side, gap] = gaps.sort((a, b) => a[1] - b[1])[0]!; return gap < 0.5 ? side : null;
}

/** in the room's own metres and turned with it, for `phys.platform`: the lens goes through that, he doesn't */
export function solids(c: RoomCard): BoxCol[] {
  const [w, d, h] = c.size, T = THICK / 2, m = middle(c), base = c.door.out, cs = Math.cos(base), sn = Math.sin(base);
  const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, turn = 0): BoxCol => { const t = (base + turn) / 2; return { x: m.x + cs * x + sn * z, y: m.y + y, z: m.z - sn * x + cs * z, hx, hy, hz, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
  return [
    box(0, -T, 0, w / 2 + THICK, T, d / 2 + THICK), box(0, h + T, 0, w / 2 + THICK, T, d / 2 + THICK),
    box(-w / 2 - T, h / 2, 0, T, h / 2, d / 2 + THICK), box(w / 2 + T, h / 2, 0, T, h / 2, d / 2 + THICK), box(0, h / 2, -d / 2 - T, w / 2, h / 2, T), box(0, h / 2, d / 2 + T, w / 2, h / 2, T),
    ...c.pieces.filter(stands).map((p) => { const [pw, pd, ph] = sizeOf(lookOf(p.it)); return box(p.at[0], ph / 2, p.at[1], pw / 2, ph / 2, pd / 2, (p.turn ?? 0) * Math.PI / 180); }),
  ];
}

/** a bulb, from its foot to its cap */ const GLASS: readonly (readonly [number, number])[] = [...Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + i / 8 * 2.35; return [Math.max(0, Math.cos(a)) * 0.036, Math.sin(a) * 0.036] as const; }), [0.018, 0.052]];
const DOOR: Paint = { scan: 'wood-dark', tint: [1.5, 1, 0.75], grime: 0.6 }, FRAME: Paint = { scan: 'wood-dark', tint: [1, 0.72, 0.55], grime: 0.7 };
/** M that walls, floor and ceiling go on past the room's corners. Nobody sees it while the wall across stands there; when that is gone because the lens is behind it, there is no black gap beside it */
const ON = 2.4;
/** a wall from its left end as one sees it from inside, in the plane z = 0 */
export function wall(s: Shape, f: Finish, long: number, high: number, on: number): void {
  const a = -on, b = long + on; s.quad([a, 0, 0], [b, 0, 0], [b, f.rise, 0], [a, f.rise, 0], f.low, { base: 0 }); s.quad([a, f.rise, 0], [b, f.rise, 0], [b, high, 0], [a, high, 0], f.wall, { v0: f.rise, top: high });
  s.box([a, f.rise - 0.025, 0], [b, f.rise + 0.025, 0.022], f.band, { skip: 'zxX' }); s.box([a, 0, 0], [b, 0.09, 0.016], f.band, { skip: 'zyxX' });
}
/** draws one part of it, in the room's own metres: the walls with what lies flat on them. `on`: 0 for a room with a hole in a wall, through which one would see them go on. What else is in it comes one by one (`thing`) */
export function draws(c: RoomCard, s: Shape, part: Side | 'middle', on = ON): void {
  const f = finishOf(c), [w, d, h] = c.size, walls: Readonly<Record<Side, readonly [V3, number, number]>> = { back: [[-w / 2, 0, -d / 2], 0, w], right: [[w / 2, 0, -d / 2], -90, d], door: [[w / 2, 0, d / 2], 180, w], left: [[-w / 2, 0, d / 2], 90, d] };
  if (part === 'middle') {
    const X = w / 2 + on, Z = d / 2 + on; s.quad([-X, 0, Z], [X, 0, Z], [X, 0, -Z], [-X, 0, -Z], f.floor); s.quad([-X, h, -Z], [X, h, -Z], [X, h, Z], [-X, h, Z], f.ceiling);
    for (const b of c.lamps) if (!b.bare) { const [x, y, z] = b.at; s.tube([[x, h, z], [x, y + 0.14, z]], 0.006, BLACK, 4); turned(s, [x, y, z], [[0.02, 0.05], [0.024, 0.06], [0.024, 0.13], [0.008, 0.145]], BLACK, 16); turned(s, [x, y, z], GLASS, plain(b.colour, { glow: 1 }), 16); }
  } else {
    const [at, turn, long] = walls[part]; s.at(at, turn, () => { wall(s, f, long, h, on); });
    if (part === 'door') s.at([0, 0, d / 2], 180, () => { const e = DOORWAY / 2; s.box([-e, 0, 0], [e, 2.1, 0.03], DOOR, { skip: 'z' }); for (const x of [-e - 0.08, e]) s.box([x, 0, 0], [x + 0.08, 2.18, 0.06], FRAME, { skip: 'z' }); s.box([-e - 0.08, 2.1, 0], [e + 0.08, 2.18, 0.06], FRAME, { skip: 'z' }); ball(s, [e - 0.11, 1.0, 0.06], 0.026, BRASS); });
  }
  c.pieces.forEach((p, i) => { if (!alone(p) && (sideOf(c, p) ?? 'middle') === part) thing(c, s, i); });
}
/** it stands on the floor, and he walks round it */
export const stands = (p: Piece): boolean => !p.thin && !p.up;
/** it is drawn by itself, so that it can go out of the lens's way: what stands, and a shelf that comes 0.3 m out of the wall */
export const alone = (p: Piece): boolean => stands(p) || (!!p.up && sizeOf(lookOf(p.it))[1] > 0.3);
const pieceDice = (c: RoomCard, i: number) => dice(c.pieces[i]!.seed ?? seedOf(`${c.id} ${i}`));
export function thing(c: RoomCard, s: Shape, i: number): void { const p = c.pieces[i]!, l = lookOf(p.it); s.at([p.at[0], p.up ?? 0, p.at[1]], p.turn ?? 0, () => { l.draw(s, pieceDice(c, i), sizeOf(l)); }); }

/** Hang the newest first, nearest the room's centre. Leave the other portraits alone. */
export function dryingLine(card: RoomCard): { piece: Piece; pegs: Peg[] } | null {
  const i = card.pieces.findIndex(p => p.prints);
  if (i < 0) return null;
  const piece = card.pieces[i]!, [wide] = sizeOf(lookOf(piece.it));
  const yaw = (piece.turn ?? 0) * Math.PI / 180;
  const pegs = clips(wide, pieceDice(card, i)).map(({x, y, turn}) => ({
    x: piece.at[0] + x * Math.cos(yaw), z: piece.at[1] - x * Math.sin(yaw),
    y: (piece.up ?? 0) + y, yaw: yaw + turn * Math.PI / 180,
  })).sort((a, b) => Math.abs(a.x) - Math.abs(b.x));
  return { piece, pegs };
}
/** is that thing in the lens's face, or between it and him? Both in the room's own metres */
export function before(p: Piece, eye: Vec, him: Vec): boolean {
  const [hx, hz] = halves(p), up = p.up ?? 0, h = up + sizeOf(lookOf(p.it))[2], lo = [p.at[0] - hx - 0.12, up && up - 0.1, p.at[1] - hz - 0.12], hi = [p.at[0] + hx + 0.12, h + 0.1, p.at[1] + hz + 0.12], a = [eye.x, eye.y, eye.z], d = [him.x - eye.x, him.y - eye.y, him.z - eye.z]; let t0 = 0, t1 = 0.85;
  for (let k = 0; k < 3; k++) { const v = Math.abs(d[k]!) < 1e-6 ? 1e-6 : d[k]!, u = (lo[k]! - a[k]!) / v, w = (hi[k]! - a[k]!) / v; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } return t0 < t1;
}
/** How far the light of this lamp gets every way (Near.shade). The city's own sum cannot say it: the room lies inside a solid. What stands in the room stops it, by the upper half of
 *  each thing: a table has legs, and a rail of coats has air under it. A `bare` one is thrown back by the walls and stopped by nothing */
export function shadeOf(c: RoomCard, b: Bulb, reach = 9): Float32Array {
  if (b.bare) return roundOf(() => reach); const { out } = c.door, cs = Math.cos(out), sn = Math.sin(out), boxes = new Boxes(c.pieces.filter(stands).flatMap((p) => { const [hx, hz] = halves(p), h = sizeOf(lookOf(p.it))[2], [x, z] = p.at; return h < 0.5 ? [] : [x - hx * 0.9, h * 0.5, z - hz * 0.9, x + hx * 0.9, h * 0.96, z + hz * 0.9]; }));
  return roundOf((dx, dy, dz) => boxes.ray(b.at[0], b.at[1], b.at[2], dx * cs - dz * sn, dy, dx * sn + dz * cs, reach));
}
/** which walls the lens at this place stands behind */
export const behind = (c: RoomCard, eye: { x: number; y: number; z: number }): ReadonlySet<Side> => { const q = into(c, eye), [w, d] = c.size, all = new Set<Side>(); if (q.x < -w / 2) all.add('left'); if (q.x > w / 2) all.add('right'); if (q.z < -d / 2) all.add('back'); if (q.z > d / 2) all.add('door'); return all; };

/** what is wrong with a card, in words: things in the wall, in each other, or in the way from the door */
export function faults(c: RoomCard): string[] {
  const out: string[] = [], [w, d, h] = c.size, solid = c.pieces.filter(stands); if (w < 2.4 || d < 2.4 || h < 2.4) out.push('smaller than 2.4 m'); if (c.lamps.length < 1 || c.lamps.length > 4) out.push(`${c.lamps.length} lamps and not 1 to 4`); if (!c.does.length) out.push('nothing can be done in it');
  for (const p of c.pieces) { const [hx, hz] = halves(p); if (Math.abs(p.at[0]) + hx > w / 2 + 0.02 || Math.abs(p.at[1]) + hz > d / 2 + 0.02) out.push(`${lookOf(p.it).name} stands in the wall`); if ((p.up ?? 0) + sizeOf(lookOf(p.it))[2] > h) out.push(`${lookOf(p.it).name} goes through the ceiling`); }
  const meet = (a: readonly number[], b: readonly number[]): boolean => Math.abs(a[0]! - b[0]!) < a[2]! + b[2]! - 0.02 && Math.abs(a[1]! - b[1]!) < a[3]! + b[3]! - 0.02, foot = (p: Piece): number[] => [...p.at, ...halves(p)];
  solid.forEach((p, i) => { for (const q of solid.slice(i + 1)) if (meet(foot(p), foot(q))) out.push(`${lookOf(p.it).name} stands in ${lookOf(q.it).name}`); if (meet(foot(p), [0, d / 2 - 0.7, 0.4, 0.7])) out.push(`${lookOf(p.it).name} stands before the door`); });
  // (he needs a floor to stand on by whatever he does there: 0.35 m round him)
  const R = 0.35, free = (x: number, z: number): boolean => Math.abs(x) < w / 2 - R && Math.abs(z) < d / 2 - R && !solid.some((p) => meet(foot(p), [x, z, R, R])), step = 0.1, seen = new Set<string>(), todo: [number, number][] = [[0, Math.round((d / 2 - 0.7) / step)]];
  for (let at = todo.pop(); at; at = todo.pop()) { const [i, k] = at, key = `${i} ${k}`; if (seen.has(key) || !free(i * step, k * step)) continue; seen.add(key); todo.push([i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]); }
  for (const q of c.does) if (![...seen].some((key) => { const [i, k] = key.split(' ').map(Number) as [number, number]; return Math.hypot(i * step - q.at[0], k * step - q.at[1]) < 0.9; })) out.push(`he cannot get to ${q.id}`);
  return out;
}
export { hull };
