// What stands beside a street where no house does (row L14g): bare rock, and the rail at an edge. Like the houses, both are cut into
// stretches of a few metres, and what hangs on them follows from the plan and its seed.
//
// Rock lies behind its line and never before it, so the free way stays free. It wears the same scanned surfaces as the walls: no mesh,
// no material and no draw of its own.
import type { Ask, PartName } from '../kit/block';
import { WARM, rail } from '../parts/parts';
import type { Paint, Shape, V3 } from '../parts/shape';
import { dice, type RGB } from '../stand/street';
import { BEFORE, HEAD, footAt, longOf, onWay, turnOf, type Front, type StreetPlan } from './plan';

type Dice = () => number;
export interface Stretch {
  front: Front; at: V3; turn: number; wide: number; /** metres from the front's left end */ x0: number; low: number; top: number;
  /** metres between its line and the free way */ room: number; /** is it the front's last one? */ last: boolean; seed: number; /** has its rail a tall post at its start and at its end? dress() says so for all of a street together */ posts?: [boolean, boolean];
}
export interface EdgePart { part: PartName; at: V3; turn: number; ask: Ask }

const IRON: Paint = { scan: 'metal-flaking', tint: [.8, .74, .7], wet: .9, grime: .9 }, CORD: Paint = { scan: 'plain', tint: [.03, .03, .032] }, SLAB: Paint = { scan: 'concrete-stained', tint: [.7, .7, .7], wet: .9, grime: 1 };
const NET: readonly RGB[] = [[.09, .2, .17], [.22, .15, .08], [.08, .13, .22]], SEAT: readonly RGB[] = [[.5, .07, .05], [.07, .2, .42], [.08, .32, .17], [.55, .4, .12]], COLD: RGB = [.75, .95, 1];
const pick = <T>(r: Dice, of: readonly T[]): T => of[Math.floor(r() * of.length)]!;
/** a point of the stretch: x along it, z out into the street */
export const onStretch = (q: Stretch, x: number, y: number, z: number): V3 => { const t = q.turn * Math.PI / 180; return [q.at[0] + Math.cos(t) * x + Math.sin(t) * z, y, q.at[2] - Math.sin(t) * x + Math.cos(t) * z]; };
const ground = (q: Stretch, x: number): number => footAt(q.front, q.x0 + x);

export function stretches(plan: StreetPlan, f: Front): Stretch[] {
  const long = longOf(f), n = Math.max(1, Math.round(long / 8)), wide = long / n, turn = turnOf(f), t = turn * Math.PI / 180, seed = [...f.id].reduce((k, c) => (k * 31 + c.charCodeAt(0)) >>> 0, plan.seed);
  return Array.from({ length: n }, (_, i): Stretch => {
    const x0 = wide * i, at: V3 = [f.left[0] + Math.cos(t) * x0, 0, f.left[1] - Math.sin(t) * x0]; let room = Infinity;
    for (let k = 0; k <= 6; k++) { const q = onWay(plan.way, at[0] + Math.cos(t) * wide * k / 6, at[2] - Math.sin(t) * wide * k / 6); room = Math.min(room, q.off - q.free / 2); }
    return { front: f, at, turn, wide, x0, low: Math.min(footAt(f, x0), footAt(f, x0 + wide)) - .5, top: f.top, room, last: i === n - 1, seed: seed + i * 101 };
  });
}

/** Is there a door so near that nothing may stand here? */
function byDoor(plan: StreetPlan, [x, , z]: V3, half: number): boolean {
  return plan.fronts.some((f) => f.doors.some((d) => { const t = turnOf(f) * Math.PI / 180, dx = x - f.left[0] - Math.cos(t) * d.at, dz = z - f.left[1] + Math.sin(t) * d.at, u = dx * Math.cos(t) - dz * Math.sin(t), v = dx * Math.sin(t) + dz * Math.cos(t); return Math.abs(u) < d.wide / 2 + half && v > -half && v < BEFORE + half; }));
}

/** The parts of the kit that hang here, but none where the front is `clear` */
export const hangOn = (plan: StreetPlan, q: Stretch): EdgePart[] => { const c = q.front.clear, [x, z] = q.front.left; return allOn(plan, q).filter((p) => { const d = Math.hypot(p.at[0] - x, p.at[2] - z); return !c || d < c[0] || d > c[1]; }); };
/** What stands on the ground keeps out of the free way and away from doors */
function allOn(plan: StreetPlan, q: Stretch): EdgePart[] {
  const hung: EdgePart[] = [];
  const r = dice(q.seed + 3), room = Math.max(0, q.room); let one = q.seed * 13;
  const put = (part: PartName, x: number, up: number, z: number, o: Partial<Ask> = {}): void => { hung.push({ part, at: onStretch(q, x, ground(q, x) + up, z), turn: q.turn, ask: { seed: ++one, ...o } }); };
  const stand = (part: PartName, x: number, half: number, deep: number, o: Partial<Ask> = {}, back = false): boolean => {
    if (room < deep + .04 || x < half || x > q.wide - half || byDoor(plan, onStretch(q, x, 0, deep / 2), Math.hypot(half, deep / 2))) return false; put(part, x, 0, back ? .02 : deep / 2 + .02, o); return true;
  };
  if (q.front.kind === 'rail') {
    // one thing to each stretch that has room for it: a stall with its back to the drop, or what people leave by a rail
    if (r() < .55 && stand('stall', q.wide * (.35 + r() * .3), 1.2, 1.1, { wide: 2.2, out: room }, true)) return hung;
    const x = q.wide * (.15 + r() * .2); if (r() < .5) stand('crates', x, .4, .55); else if (r() < .6) stand('pot', x, .3, .5); else stand('basket', x, .3, .56);
    if (r() < .4) stand('cart', q.wide * .75, .55, 2); return hung;
  }
  const high = q.top - Math.max(ground(q, 0), ground(q, q.wide));
  // pipes and leaves come down it, and somebody hangs his washing where the sun gets in
  if (high > 5) { put('pipes', q.wide * (r() < .5 ? .08 : .92), HEAD + .5, 0, { high: Math.min(9, high - HEAD - 1) }); if (room > .2) put('pipes', q.wide * .5, .1, 0, { high: Math.min(6, high - 1), out: room }); }
  for (let i = 0, n = high > 5 ? 2 : 0; i < n; i++) if (r() < .8) { const drop = 1.1 + r() * 1.3; put('climber', q.wide * (.22 + i * .5 + r() * .1), HEAD + .9 + drop + r() * Math.max(0, Math.min(5, high - HEAD - 2.4 - drop)), -.05, { wide: 2 + r() * 2, high: drop }); }
  if (high > 5.4 && r() < .55) put('washing', q.wide * (.35 + r() * .3), 4.4, 0, { wide: 2.2 });
  if (high > 7 && r() < .35) put('cooler', q.wide * .7, 5.4, 0);
  if (r() < .6) stand(pick(r, ['pot', 'pot', 'crates', 'basket', 'gas']), q.wide * (.15 + r() * .15), .35, .6);
  return hung;
}

/** How far the rock lies behind its line: from ledge to hollow, the same for both stretches that meet. */
function hollow(seed: number, x: number, y: number): number {
  const wave = (a: number, b: number, c: number): number => Math.sin(x * a + y * b + (seed % 97) * c), band = Math.abs(((y * .31 + Math.sin(x * .21 + seed) * .35) % 1 + 1) % 1 - .5) * 2;
  return -(.06 + .5 * (.5 + .5 * wave(.83, .47, .7)) + .3 * (.5 + .5 * wave(-1.9, 1.3, 1.9)) + .55 * band * band);
}
function face(s: Shape, q: Stretch): void {
  const cols = Math.max(2, Math.round(q.wide / 1.05)), ys: number[] = [q.low]; while (ys[ys.length - 1]! < q.top - .6) { const y = ys[ys.length - 1]!, step = y - q.low < 9 ? .95 : 2.4; ys.push(y + step > q.top - .5 ? q.top : y + step); }
  const seed = q.seed - Math.round(q.x0 / q.wide) * 101, at = (i: number, k: number): V3 => { const x = q.wide * i / cols, y = ys[k]!, side = i === 0 && q.x0 === 0 || i === cols && q.last ? 0 : Math.sin((q.x0 + x) * 7.1 + y * 5.3 + seed) * .2; return [x + (i === 0 || i === cols ? 0 : side), y, hollow(seed, q.x0 + x, y)]; };
  const dark = dice(q.seed + 11);
  for (let k = 0; k + 1 < ys.length; k++) for (let i = 0; i < cols; i++) {
    const a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), d = at(i, k + 1), tone = .75 + dark() * .35, up = ys[k]! - q.low, paint: Paint = { scan: 'rock-dark', tint: [1.15 * tone, 1.12 * tone, 1.08 * tone], wet: up < 2 ? .9 : .7, grime: up < 1.6 ? .9 : .55 }, o = { u0: q.x0 + a[0], v0: ys[k]!, top: q.top - ys[k + 1]!, base: up };
    // (the shorter way across: two leaning triangles catch the light as rock does)
    s.quad(a, b, c, d, paint, o);
  }
  // its upper edge, and its two ends
  for (let i = 0; i < cols; i++) { const a = at(i, ys.length - 1), b = at(i + 1, ys.length - 1); s.quad(a, b, [b[0], q.top + .15, -3], [a[0], q.top + .15, -3], { scan: 'rock-dark', tint: [.8, .95, .7], wet: .7, grime: 1 }); }
  for (const end of [q.x0 === 0 ? 0 : -1, q.last ? 1 : -1]) if (end >= 0) for (let k = 0; k + 1 < ys.length; k++) { const a = at(end ? cols : 0, k), b = at(end ? cols : 0, k + 1), back: V3 = [a[0], ys[k]!, -3], over: V3 = [b[0], ys[k + 1]!, -3]; if (end) s.quad(a, back, over, b, { scan: 'rock-dark', grime: .7 }); else s.quad(back, a, b, over, { scan: 'rock-dark', grime: .7 }); }
}
const lamp = (s: Shape, x: number, y: number, colour: RGB): void => {
  s.tube([[x, y + .12, -.9], [x, y + .2, .3], [x, y + .05, .48]], .014, IRON, 5); s.tube([[x, y - .06, .48], [x, y + .06, .48]], .11, { scan: 'metal-green', tint: [.8, .9, .85], grime: .7 }, 8, true); s.tube([[x, y - .1, .48], [x, y - .05, .48]], .05, { scan: 'plain', tint: colour, glow: .8 }, 6, true); s.lamp({ at: [x, y - .25, .55], colour, power: 20, reach: 7, kind: 'lamp' });
};
/** A house shrine in the rock: a red box with a gold edge, a light that never goes out, three sticks and an orange. Its foot is the origin. */
export function shrine(s: Shape): void {
  const red: Paint = { scan: 'wood-planks', tint: [.6, .05, .03], wet: .5, grime: .5 }, gold: Paint = { scan: 'plain', tint: [.7, .42, .1], metal: 1, wet: .6 }, glow: Paint = { scan: 'plain', tint: [1, .2, .08], glow: .8 };
  s.box([-.3, -.06, -.9], [.3, 0, .26], SLAB, { bevel: .01 }); for (const a of [-1, 1]) s.box([a < 0 ? -.28 : .24, 0, -.3], [a < 0 ? -.24 : .28, .62, .16], red, { skip: 'yz' }); s.box([-.24, 0, -.32], [.24, .62, -.28], red, { skip: 'yz' }); s.box([-.33, .62, -.32], [.33, .68, .22], red, { bevel: .01, skip: 'z' }); s.box([-.33, .68, .17], [.33, .71, .22], gold);
  s.box([-.09, .2, -.27], [.09, .5, -.265], gold); for (const a of [-1, 1]) s.tube([[a * .17, .02, -.05], [a * .17, .13, -.05]], .02, glow, 6, true);
  s.tube([[0, 0, .06], [0, .07, .06]], .05, gold, 8, true); for (const a of [-1, 0, 1]) s.tube([[a * .02, .06, .06], [a * .035, .25, .06]], .0035, { scan: 'plain', tint: [.5, .08, .05] }, 3); s.tube([[.1, .035, .1], [.1, .036, .1]], .035, { scan: 'plain', tint: [.9, .35, .04], wet: .4 }, 7, true);
  s.lamp({ at: [0, .3, .3], colour: [1, .3, .12], power: 5, reach: 3, kind: 'lamp' });
}
/** a folding stool somebody has left at the rail */
function stool(s: Shape, tint: RGB): void {
  const seat: Paint = { scan: 'plain', tint, wet: .5 }; s.box([-.17, .42, -.17], [.17, .45, .17], seat, { bevel: .01 }); for (const a of [-1, 1]) for (const b of [-1, 1]) s.tube([[a * .19, 0, b * .19], [a * .14, .42, b * .14]], .014, seat, 4);
}
/** a fishing net that dries over the rail: most of it hangs on the far side. The rail runs along x, `high` over y = 0 */
function net(s: Shape, x0: number, x1: number, high: number, tint: RGB, r: Dice): void {
  const cord: Paint = { scan: 'plain', tint, wet: .3 }, long = .75 + r() * .35, n = Math.round((x1 - x0) / .16), at = (x: number, d: number): V3 => { const sag = .05 * Math.sin((x - x0) * 4.1); return d < .3 ? [x, high + .045 - (.3 - d) * .95 + sag * (.3 - d), .055 - d * .1] : [x, high + .045 - (d - .3) - Math.abs(sag) * 2, -.06 - (d - .3) * .06]; };
  for (let i = 0; i <= n; i++) for (const a of [-1, 1]) { const x = x0 + (x1 - x0) * i / n, line: V3[] = []; for (let k = 0; k <= 4; k++) { const d = (.3 + long) * k / 4, X = x + a * d * .5; if (X >= x0 - .01 && X <= x1 + .01) line.push(at(X, d)); } if (line.length > 1) s.tube(line, .004, cord, 3); }
  for (const d of [0, .3 + long]) s.tube(Array.from({ length: 7 }, (_, k): V3 => at(x0 + (x1 - x0) * k / 6, d)), .012, cord, 4);
  for (let x = x0 + .15; x < x1; x += .4) { const p = at(x, .3 + long); s.tube([[p[0] - .03, p[1], p[2]], [p[0] + .03, p[1], p[2]]], .028, { scan: 'plain', tint: [.75, .3, .08], wet: .3 }, 6, true); }
}

export function drawStretch(s: Shape, plan: StreetPlan, q: Stretch): void {
  const r = dice(q.seed + 29), W = q.wide, room = Math.max(0, q.room), y = (x: number): number => ground(q, x), clear = (x: number, half: number, deep: number): boolean => room > deep + .04 && !byDoor(plan, onStretch(q, x, 0, deep / 2), Math.hypot(half, deep / 2));
  s.at(q.at, q.turn, () => {
    if (q.front.kind === 'rail') {
      // the edge of the ground, seen from below, and the rail on it
      s.quad([0, y(0) - .5, -.18], [0, y(0) - .5, 0], [0, y(0), 0], [0, y(0), -.18], SLAB); s.quad([W, y(W) - .5, 0], [W, y(W) - .5, -.18], [W, y(W), -.18], [W, y(W), 0], SLAB);
      s.quad([W, y(W) - .5, -.18], [0, y(0) - .5, -.18], [0, y(0) + .06, -.18], [W, y(W) + .06, -.18], SLAB); s.quad([0, y(0) + .06, 0], [W, y(W) + .06, 0], [W, y(W) + .06, -.18], [0, y(0) + .06, -.18], SLAB); s.quad([0, y(0) - .02, 0], [W, y(W) - .02, 0], [W, y(W) + .06, 0], [0, y(0) + .06, 0], SLAB);
      rail(s, [[0, y(0) + .04, -.09], [W, y(W) + .04, -.09]], { every: 1.6, paint: IRON });
      if (r() < .5) { const x0 = W * (.1 + r() * .35), x1 = Math.min(W - .2, x0 + 1.6 + r() * 1.4), m = (x0 + x1) / 2; s.at([0, y(m) + .04, -.09], 0, () => { if (Math.abs(y(x1) - y(x0)) < .12) net(s, x0, x1, 1.12, pick(r, NET), r); }); }
      for (let i = 0, n = Math.floor(r() * 3); i < n; i++) { const x = W * (.55 + i * .13 + r() * .06); if (clear(x, .22, .5)) s.at([x, y(x), .3], r() * 60, () => stool(s, pick(r, SEAT))); }
      // a post at every stretch carries a wire and a lamp; the lanterns between two posts hang over the drop, not over heads
      const X = .06, H = HEAD + 1.6, [first, second] = q.posts ?? [true, q.last]; if (first) s.tube([[X, y(X), -.14], [X, y(X) + H, -.14]], .035, IRON, 6); if (second) s.tube([[W - .06, y(W), -.14], [W - .06, y(W) + H, -.14]], .035, IRON, 6);
      if (W < 1.2) return; // too short for lanterns: it only closes a gap
      const wire = (t: number): V3 => [X + (W - X) * t, y(0) + (y(W) - y(0)) * t + H - .05 - Math.sin(t * Math.PI) * W * .035, -.14]; s.tube(Array.from({ length: 9 }, (_, i) => wire(i / 8)), .008, CORD, 3);
      const warm = r() < .7; for (let i = 0, n = Math.max(2, Math.round(W / 1.7)); i < n; i++) { const p = wire((i + .5) / n), out = r() < .2, tint: RGB = pick(r, [[1, .24, .07], [1, .62, .2], [1, .36, .1]] as RGB[]); s.tube([[p[0], p[1] - .06, p[2]], [p[0], p[1] - .14, p[2]], [p[0], p[1] - .26, p[2]], [p[0], p[1] - .34, p[2]]], .1, { scan: 'plain', tint: out ? [.12, .04, .03] : tint, glow: out ? 0 : .42 }, 14, true); }
      s.lamp({ at: [W / 2, y(W / 2) + H - .5, .1], colour: warm ? [1, .55, .22] : COLD, power: 22, reach: 8, kind: 'lamp' }); return;
    }
    face(s, q); const high = q.top - Math.max(y(0), y(W)), x = W * (.3 + r() * .4);
    if (high < HEAD + .8) return;
    lamp(s, x, y(x) + HEAD + .55, r() < .3 ? COLD : [1, .72, .4]);
    // cables on hooks, and a shrine for every second stretch: low down where there is room, or over the heads
    for (let i = 0; i < 4; i++) { const sag = .1 + r() * .25; s.tube(Array.from({ length: 7 }, (_, j): V3 => [W * j / 6, y(W * j / 6) + HEAD + .75 + i * .09 - Math.sin(j / 6 * Math.PI) * sag * .6, .03 + i * .012]), .012, CORD, 3); }
    if (r() < .5) { const X = x + (x > W / 2 ? -1 : 1) * W * .27; if (clear(X, .35, .3)) s.at([X, y(X) + .75, .02], 0, () => shrine(s)); else if (high > HEAD + 2.4) s.at([X, y(X) + HEAD + 1.2, .02], 0, () => shrine(s)); }
  });
}
