// The cats of the western stair's lower half. They sit about on its steps and landings, until somebody carries the fish heads up: whoever he passes gets up and comes after him, and at the top of the way a whole
// procession is behind him. When he has set the fish down they eat, and then each walks home. Here is where they are, and nothing of how they look (cats-look.ts).
import type { Vec } from '../../core/hook';
import { STOREY, STREETS } from './plan';

/** THE STREETS, by their own measure: u metres along one from its middle (+ to the south), v across (+ to the gorge) */
const C = [-101.22, -33.52] as const, U = [-.486, .874] as const, V = [.874, .486] as const;
export const on = (street: 0 | 1 | 2, u: number, v: number, up = 0): Vec => ({ x: C[0] + U[0] * u + V[0] * v, y: STREETS[street] + up, z: C[1] + U[1] * u + V[1] * v });
/** the turn (rad) of somebody on a street who looks towards that place of it */
export const turned = (u: number, v: number, toU: number, toV: number): number => { const a = toU - u, b = toV - v; return Math.atan2(U[0] * a + V[0] * b, U[1] * a + V[1] * b); };
/** where the fish is fetched, and where it is given out */ export const FISH = { u: -3.3, v: .5 } as const, BOWL = { u: -3.4, v: .2 } as const;

/** a piece of their way: from, to, and on how many steps it goes up */ interface Leg { a: Vec; b: Vec; steps: number; from: number; long: number }
const N = 17, way: { p: Vec; steps: number }[] = [{ p: on(0, FISH.u, FISH.v), steps: 0 }, { p: on(0, .6, -1.2), steps: 0 }];
for (let i = 0; i < 6; i++) {
  const y = STREETS[0] + i * STOREY, w = i < 3 ? 0 : -.47, h = i < 3 ? 0 : -.26, put = (x: number, up: number, z: number, steps = 0): void => { way.push({ p: { x, y: y + up, z }, steps }); };
  put(-104.92, 0, -33.17); put(-108.36 + w, STOREY / 2, -35.08 + h, N); put(-110.3 + w / 2, STOREY / 2, -34.5 + h); put(-109.57 + w, STOREY / 2, -32.56 + h); put(-106.13, STOREY, -30.65, N); if (i < 5) put(-104.5, STOREY, -31.5);
}
way.push({ p: on(2, 1.2, -1.1), steps: 0 }, { p: on(2, BOWL.u + 1.3, BOWL.v), steps: 0 });
let sum = 0;
const LEGS: readonly Leg[] = way.slice(1).map(({ p: b, steps }, i) => { const a = way[i]!.p, long = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), leg = { a, b, steps, from: sum, long }; sum += long; return leg; });
/** m: from the fish to the bowl */ export const LONG = sum;
/** a place of their way, `s` metres along it and `side` to its right, the way it runs there, and whether it climbs */
export function at(s: number, side = 0): { x: number; y: number; z: number; to: number; climbs: boolean } {
  const m = Math.min(LONG, Math.max(0, s)), l = LEGS.find((q) => m <= q.from + q.long) ?? LEGS[LEGS.length - 1]!, k = (m - l.from) / l.long, dx = l.b.x - l.a.x, dz = l.b.z - l.a.z, flat = Math.hypot(dx, dz) || 1;
  return { x: l.a.x + dx * k - dz / flat * side, y: l.steps ? l.a.y + (l.b.y - l.a.y) * Math.min(1, (Math.floor(k * l.steps) + 1) / l.steps) : l.a.y, z: l.a.z + dz * k + dx / flat * side, to: Math.atan2(dx, dz), climbs: l.steps > 0 };
}
/** how far along the way somebody is, and how far from it */
export function along(p: Vec): { s: number; off: number } {
  let best = { s: 0, off: Infinity };
  for (const { a, b, from, long } of LEGS) {
    const k = Math.min(1, Math.max(0, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y) + (p.z - a.z) * (b.z - a.z)) / long ** 2)), off = Math.hypot(p.x - a.x - (b.x - a.x) * k, p.y - a.y - (b.y - a.y) * k, p.z - a.z - (b.z - a.z) * k);
    if (off < best.off) best = { s: from + k * long, off };
  }
  return best;
}

/** where each is at home: metres along the way, and to its side. The first ones are there on a phone too */
const HOMES: readonly (readonly [s: number, side: number])[] = [[5, 1], [12.5, -.95], [21, .9], [30.5, -.95], [38, .95], [47, -.9], [55, .95], [64, -.95], [72, .9], [16.5, .95], [26, -.9], [43, .95], [59.5, -.95], [68.5, .95]];
/** m/s: at home and to its bowl, and after him */ export const WALK = .75, RUN = 6.4;
/** m: how near he has to come with the fish; from him to the first, and from one to the next; so far off their way they give him up. s: how long they eat */
export const NOTICE = 4.5, FIRST = 1.5, NEXT = .42, EATS = 26; const LOST = 14;
export type Doing = 'home' | 'after' | 'eats';
export interface Cat {
  readonly n: number; readonly home: number; readonly side: number; doing: Doing; /** m along the way, and to its side */ s: number; aside: number; pos: Vec; facing: number;
  /** m/s; 0 stands to 1 sits; 0 to 1 its head in the bowl; m walked, which is where its legs are */ pace: number; sits: number; eats: number; went: number;
}
const near = (now: number, to: number, by: number): number => now + Math.max(-by, Math.min(by, to - now)), turn = (now: number, to: number, by: number): number => now + Math.max(-by, Math.min(by, Math.atan2(Math.sin(to - now), Math.cos(to - now))));
/** its place in the ring round the bowl */
const ring = (n: number, many: number): { p: Vec; facing: number } => { const a = n / many * Math.PI * 2, r = .6 + n % 2 * .42, u = BOWL.u + Math.cos(a) * r, v = BOWL.v + Math.sin(a) * r; return { p: on(2, u, v), facing: turned(u, v, BOWL.u, BOWL.v) }; };

export class Cats {
  readonly all: readonly Cat[]; private have = 0; private fed = 0; private order: number[] = [];
  constructor(many: number) {
    this.all = HOMES.slice(0, many).map(([s, side], n) => { const { x, y, z, to } = at(s, side); return { n, home: s, side, doing: 'home', s, aside: side, pos: { x, y, z }, facing: to + (n % 3 - 1) * 1.1 + Math.PI * (n % 2), pace: 0, sits: 1, eats: 0, went: n } satisfies Cat; });
  }
  /** how far the contract is: 1 he has the fish, 2 he has given it */
  tells(have: number): void { if (have === 2 && this.have === 1) this.fed = EATS; this.have = have; }
  /** so many come after him */ get after(): number { return this.order.length; }
  tick(dt: number, him: Vec, starts?: (at: Vec) => void): void {
    const { s: his, off } = along(him), carries = this.have === 1 && off < LOST; if (this.fed > 0) this.fed -= dt;
    for (const c of this.all) {
      if (carries && c.doing !== 'after' && Math.abs(c.s - his) < NOTICE && Math.abs(c.pos.y - him.y) < 2.4) { c.doing = 'after'; this.order.push(c.n); starts?.(c.pos); }
      if (c.doing === 'after' && !carries) { this.order = this.order.filter((n) => n !== c.n); c.doing = this.fed > 0 ? 'eats' : 'home'; }
      if (c.doing === 'eats' && this.fed <= 0) c.doing = 'home';
      this.goes(c, dt, his, him);
    }
  }
  private goes(c: Cat, dt: number, his: number, him: Vec): void {
    const place = this.order.indexOf(c.n), home = c.doing === 'home', to = c.doing === 'after' ? Math.max(0, his - FIRST - place * NEXT) : c.doing === 'eats' ? LONG : c.home, side = c.doing === 'after' ? (place % 2 ? .38 : -.38) + (c.n * 7 % 5 - 2) * .06 : home ? c.side : 0;
    const left = to - c.s, pace = home ? WALK : Math.min(RUN, Math.max(1, Math.abs(left) * 2.4)), goes = Math.abs(left) > (c.pace > 0 ? .06 : .5), step = goes ? Math.min(Math.abs(left), pace * dt) : 0;
    c.s += Math.sign(left) * step; c.aside = near(c.aside, side, dt * (home ? .5 : 1.4));
    let { x, y, z, to: face } = at(c.s, c.aside), eats = 0, sits = 0; if (!goes) face = c.facing; else if (left < 0) face += Math.PI;
    // (at the way's end each goes to its own place round the bowl)
    if (c.doing === 'eats' && Math.abs(left) < .1) { const r = ring(c.n, this.all.length), d = Math.hypot(r.p.x - c.pos.x, r.p.z - c.pos.z); ({ x, y, z } = r.p); face = d > .05 ? Math.atan2(r.p.x - c.pos.x, r.p.z - c.pos.z) : r.facing; eats = d > .05 ? 0 : 1; }
    else if (!goes) { sits = 1; if (c.doing === 'after') face = Math.atan2(him.x - c.pos.x, him.z - c.pos.z); }
    // (no quicker than it can walk, whatever the way does under it: round a landing, and from the bowl back to the way)
    const d = Math.hypot(x - c.pos.x, z - c.pos.z), can = (c.doing === 'after' ? RUN * 1.3 : c.doing === 'eats' && Math.abs(left) >= .1 ? RUN * 1.3 : 1.5) * dt, k = d > can ? can / d : 1, moved = d * k;
    c.pos.x += (x - c.pos.x) * k; c.pos.z += (z - c.pos.z) * k; c.pos.y = near(c.pos.y, y, Math.max(1.6, c.pace * 1.6) * dt); c.pace = moved / Math.max(dt, .001); c.went += moved; const walks = c.pace > .15;
    c.facing = turn(c.facing, face, 9 * dt); c.sits = near(c.sits, walks ? 0 : sits, (walks ? 5 : 2.2) * dt); c.eats = near(c.eats, eats, 3 * dt);
  }
}
/** the ones on the stair, for who carries the fish (zone.ts) */ export const CATS: { is: Cats | null } = { is: null };
