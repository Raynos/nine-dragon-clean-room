// What a room is made of (card.ts): its solids, and its picture in five parts: floor and ceiling, and each wall with what stands at it. A wall is seen from
// inside only, and goes with its things whenever the lens stands behind it: so one looks into a room of 3 by 4 m as into a doll's house (lens.ts).
import type { BoxCol } from '../../core/physics';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { LOOKS, seedOf, sizeOf } from '../../look/things/all';
import { BLACK, plain } from '../../look/things/make';
import { FINISHES, type Finish } from '../../look/things/room';
import type { Look } from '../../look/things/thing';
import { DOORWAY, THICK, hull, into, middle, type Piece, type RoomCard, type Side } from './card';

export const SIDES: readonly Side[] = ['door', 'back', 'left', 'right'];
export const lookOf = (name: string): Look => { const l = LOOKS.find((x) => x.name === name); if (!l) throw new Error(`no thing is called ${name}`); return l; };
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
    ...c.pieces.filter((p) => !p.thin && !p.up).map((p) => { const [pw, pd, ph] = sizeOf(lookOf(p.it)); return box(p.at[0], ph / 2, p.at[1], pw / 2, ph / 2, pd / 2, (p.turn ?? 0) * Math.PI / 180); }),
  ];
}

const DOOR: Paint = { scan: 'wood-dark', tint: [1.5, 1, 0.75], grime: 0.6 }, FRAME: Paint = { scan: 'wood-dark', tint: [1, 0.72, 0.55], grime: 0.7 };
/** a wall from its left end as one sees it from inside, in the plane z = 0 */
function wall(s: Shape, f: Finish, long: number, high: number): void {
  s.quad([0, 0, 0], [long, 0, 0], [long, f.rise, 0], [0, f.rise, 0], f.low, { base: 0 }); s.quad([0, f.rise, 0], [long, f.rise, 0], [long, high, 0], [0, high, 0], f.wall, { v0: f.rise, top: high });
  s.box([0, f.rise - 0.025, 0], [long, f.rise + 0.025, 0.022], f.band, { skip: 'zxX' }); s.box([0, 0, 0], [long, 0.09, 0.016], f.band, { skip: 'zyxX' });
}
/** draws one part of it, in the room's own metres */
export function draws(c: RoomCard, s: Shape, part: Side | 'middle'): void {
  const f = finishOf(c), [w, d, h] = c.size, walls: Readonly<Record<Side, readonly [V3, number, number]>> = { back: [[-w / 2, 0, -d / 2], 0, w], right: [[w / 2, 0, -d / 2], -90, d], door: [[w / 2, 0, d / 2], 180, w], left: [[-w / 2, 0, d / 2], 90, d] };
  if (part === 'middle') {
    s.quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], f.floor); s.quad([-w / 2, h, -d / 2], [w / 2, h, -d / 2], [w / 2, h, d / 2], [-w / 2, h, d / 2], f.ceiling);
    for (const b of c.lamps) if (!b.bare) { const [x, y, z] = b.at; s.tube([[x, h, z], [x, y + 0.14, z]], 0.006, BLACK, 4); s.box([x - 0.03, y + 0.05, z - 0.03], [x + 0.03, y + 0.14, z + 0.03], BLACK); s.box([x - 0.035, y - 0.03, z - 0.035], [x + 0.035, y + 0.05, z + 0.035], plain(b.colour, { glow: 1 }), { bevel: 0.02 }); }
  } else {
    const [at, turn, long] = walls[part]; s.at(at, turn, () => { wall(s, f, long, h); });
    if (part === 'door') s.at([0, 0, d / 2], 180, () => { const e = DOORWAY / 2; s.box([-e, 0, 0], [e, 2.1, 0.03], DOOR, { skip: 'z' }); for (const x of [-e - 0.08, e]) s.box([x, 0, 0], [x + 0.08, 2.18, 0.06], FRAME, { skip: 'z' }); s.box([-e - 0.08, 2.1, 0], [e + 0.08, 2.18, 0.06], FRAME, { skip: 'z' }); s.box([e - 0.14, 0.98, 0.03], [e - 0.08, 1.04, 0.09], plain([0.62, 0.4, 0.14], { metal: 1, wet: 0.6 })); });
  }
  c.pieces.forEach((p, i) => { if ((sideOf(c, p) ?? 'middle') !== part) return; const l = lookOf(p.it); s.at([p.at[0], p.up ?? 0, p.at[1]], p.turn ?? 0, () => { l.draw(s, dice(p.seed ?? seedOf(`${c.id} ${i}`)), sizeOf(l)); }); });
}
/** which walls the lens at this place stands behind */
export const behind = (c: RoomCard, eye: { x: number; y: number; z: number }): ReadonlySet<Side> => { const q = into(c, eye), [w, d] = c.size, all = new Set<Side>(); if (q.x < -w / 2) all.add('left'); if (q.x > w / 2) all.add('right'); if (q.z < -d / 2) all.add('back'); if (q.z > d / 2) all.add('door'); return all; };

/** what is wrong with a card, in words: things in the wall, in each other, or in the way from the door */
export function faults(c: RoomCard): string[] {
  const out: string[] = [], [w, d, h] = c.size, solid = c.pieces.filter((p) => !p.thin && !p.up); if (w < 2.4 || d < 2.4 || h < 2.4) out.push('smaller than 2.4 m'); if (c.lamps.length < 1 || c.lamps.length > 4) out.push(`${c.lamps.length} lamps and not 1 to 4`); if (!c.does.length) out.push('nothing can be done in it');
  for (const p of c.pieces) { const [hx, hz] = halves(p); if (Math.abs(p.at[0]) + hx > w / 2 + 0.02 || Math.abs(p.at[1]) + hz > d / 2 + 0.02) out.push(`${p.it} stands in the wall`); if ((p.up ?? 0) + sizeOf(lookOf(p.it))[2] > h) out.push(`${p.it} goes through the ceiling`); }
  const meet = (a: readonly number[], b: readonly number[]): boolean => Math.abs(a[0]! - b[0]!) < a[2]! + b[2]! - 0.02 && Math.abs(a[1]! - b[1]!) < a[3]! + b[3]! - 0.02, foot = (p: Piece): number[] => [...p.at, ...halves(p)];
  solid.forEach((p, i) => { for (const q of solid.slice(i + 1)) if (meet(foot(p), foot(q))) out.push(`${p.it} stands in ${q.it}`); if (meet(foot(p), [0, d / 2 - 0.7, 0.4, 0.7])) out.push(`${p.it} stands before the door`); });
  // (he needs a floor to stand on by whatever he does there: 0.35 m round him)
  const R = 0.35, free = (x: number, z: number): boolean => Math.abs(x) < w / 2 - R && Math.abs(z) < d / 2 - R && !solid.some((p) => meet(foot(p), [x, z, R, R])), step = 0.1, seen = new Set<string>(), todo: [number, number][] = [[0, Math.round((d / 2 - 0.7) / step)]];
  for (let at = todo.pop(); at; at = todo.pop()) { const [i, k] = at, key = `${i} ${k}`; if (seen.has(key) || !free(i * step, k * step)) continue; seen.add(key); todo.push([i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]); }
  for (const q of c.does) if (![...seen].some((key) => { const [i, k] = key.split(' ').map(Number) as [number, number]; return Math.hypot(i * step - q.at[0], k * step - q.at[1]) < 0.9; })) out.push(`he cannot get to ${q.id}`);
  return out;
}
export { hull };
