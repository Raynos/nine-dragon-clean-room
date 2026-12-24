// The shift. When the whistle blows, those at the canteen's tables get up and go to work, and as many come in through the gate, black with soot, and sit down where the others sat. The bars go up for
// them and down behind them. One clock for people, bars and whistle; it stands still while nobody is near.
import type * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Live } from '../../crowd/view';
import { Shape } from '../../look/parts/shape';
import type { StreetVoiceId } from '../../town/lines';
import { brings } from '../../zone/people';
import { STANDS as HEAP } from '../slag-heap/card';
import { card } from './card';
import { people } from './people';
import { GATE, LONG, TABLES, WAY, Y } from './where';
import { IRON } from './works';

type XZ = readonly [x: number, z: number];
/** s from whistle to whistle, from it to the first who goes and between two of them; m/s */ export const SHIFT = { every: 125, rests: 3.5, apart: 1.05, pace: 1.3 } as const;
/** where they come from: a door in the brick house (slag-heap/where.ts, DOOR), or, as long as nobody can look there, behind the wall beside the gate */ const OUT: readonly XZ[] = HEAP ? [[-122.4, 173.3], [-123.4, 170.6], [-124.4, 166.4]] : [[-124.6, 170.4], [-124.4, 166.4]];
/** seats at the tables that nobody of the street has: table, side, and the place */
export const SEATS: readonly { k: number; side: -1 | 1; x: number; z: number }[] = TABLES.flatMap(([tx, tz], k) => ([-1, 1] as const).flatMap((side) => {
  const z = tz + side * .82, got = people.stands.filter((p) => p.seat !== undefined && Math.abs(p.at.z - z) < .4 && Math.abs(p.at.x - tx) < LONG).map((p) => p.at.x);
  return [-1.1, -.37, .37, 1.1].map((a) => tx + a).filter((x) => got.every((g) => Math.abs(g - x) > .6)).map((x) => ({ k, side, x, z }));
}));
/** from behind the gate to a seat: round the tables, never over one */
export function wayTo({ k, side, x, z }: (typeof SEATS)[number]): readonly XZ[] {
  const lane = [...WAY].reverse().slice(0, -2), own = TABLES[k]![1] + side * 2.05, east: readonly XZ[] = [...OUT, ...lane, [-165.4, 138.4]]; if (k > 2) return [...east, [-165.7, own], [x, own], [x, z]];
  // (the spout's post stands between the tables at z 131.5)
  const through = [128.1, 132.3, 136.4].filter((g) => (g - 131.5) * (own - 131.5) > 0).sort((a, b) => Math.abs(a - own) - Math.abs(b - own))[0]!; return [...east, [-165.7, through], [-170.65, through], [-170.65, own], [x, own], [x, z]];
}
interface Line { at(s: number): { x: number; z: number; dx: number; dz: number }; long: number }
function line(p: readonly XZ[]): Line {
  const ends = [0]; for (let i = 1; i < p.length; i++) ends.push(ends[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1])); const long = ends.at(-1)!;
  return { long, at(s) { const q = Math.max(0, Math.min(long, s)); let i = 1; while (i < p.length - 1 && ends[i]! < q) i++; const a = p[i - 1]!, b = p[i]!, l = ends[i]! - ends[i - 1]!, u = (q - ends[i - 1]!) / l; return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l }; } };
}
type Mine = { -readonly [K in keyof Live]: Live[K] } & { pos: Vec; vel: Vec };
interface One { a: Mine; way: Line; seat: number; s: number; n: number }
const VOICES: readonly StreetVoiceId[] = ['tiles', 'porter', 'skewer', 'shop', 'porter', 'bun'], SOOT = [[.05, .046, .045], [.075, .062, .052], [.042, .048, .06], [.09, .07, .05]] as const;
function one(team: number, n: number, seat: (typeof SEATS)[number], s: number): One {
  const id = team * 20 + n, coat = SOOT[id % 4]!, way = line(wayTo(seat));
  return { way, seat: seat.side > 0 ? Math.PI : 0, s: s * way.long, n, a: { who: { id: `foundry-homes/shift/${String(id)}`, role: 'watcher', voice: VOICES[id % 6]!, seed: 8700 + id * 41, pace: 0, stops: [], walks: [] }, pos: { x: 0, y: Y + .03, z: 0 }, vel: { x: 0, y: 0, z: 0 }, facing: 0, doing: 'stand', look: null, far: 0, idle: true, act: null, job: null, pose: null, holds: [], own: [.5, .5, .46], wears: { coat, trim: [.16, .1, .06], legs: SOOT[(id + 1) % 4]! }, many: true } as unknown as Mine };
}
export class Shift {
  /** s since the last whistle, and how many there were */ t = SHIFT.every - 7; whistles = 0; /** m the bars are up */ up = 0;
  readonly teams: readonly (readonly One[])[]; private readonly list: Live[] = [];
  constructor(many = 13) { const seats = Array.from({ length: Math.min(many, SEATS.length) }, (_, i) => SEATS[Math.floor(i * SEATS.length / many)]!); this.teams = [0, 1].map((team) => seats.map((q, n) => one(team, n, q, team))); this.moves(0, null); }
  /** which team eats now, or is on its way to the tables */ get eats(): number { return (this.whistles + 1) % 2; }
  now(): readonly Live[] { return this.list; }
  moves(dt: number, hero: Vec | null): void {
    this.t += dt; if (this.t >= SHIFT.every) { this.t -= SHIFT.every; this.whistles++; } this.list.length = 0; let near = false;
    for (const [i, team] of this.teams.entries()) {
      const way = i === this.eats ? 1 : -1;
      for (const o of team) {
        const { a, way: { at, long } } = o, last = o.s, goes = (way > 0 ? o.s < long : o.s > 0) && this.t > SHIFT.rests + o.n * SHIFT.apart, next = at(o.s + way * .85);
        const stops = goes && ((hero && Math.abs(hero.y - Y) < 2 && Math.hypot(hero.x - next.x, hero.z - next.z) < .75) || team.some((q) => q !== o && way * (q.s - o.s) > 0 && way * (q.s - o.s) < 4 && Math.hypot(q.a.pos.x - next.x, q.a.pos.z - next.z) < .4));
        if (goes && !stops) o.s = Math.max(0, Math.min(long, o.s + way * SHIFT.pace * dt)); if (o.s <= 0) continue;
        // (two columns pass each other: each keeps to its right)
        const p = at(o.s), sits = o.s >= long - 1e-3, aside = .42 * way * Math.max(0, Math.min(1, o.s / 3, (long - o.s - 9) / 3)), v = dt > 0 ? (o.s - last) / dt : 0;
        a.pos.x = p.x - p.dz * aside; a.pos.z = p.z + p.dx * aside; a.vel.x = p.dx * v; a.vel.z = p.dz * v; a.idle = v === 0;
        Object.assign(a, sits ? { doing: 'sit', job: 'sit', seat: .47, pose: 'eat', holds: ['bowl', 'sticks'], facing: o.seat } : { doing: v ? 'walk' : 'stand', job: null, seat: undefined, pose: null, holds: o.n % 3 ? [] : ['helmet'] });
        if (!sits && (v || dt === 0)) { const to = Math.atan2(p.dx * way, p.dz * way), d = Math.atan2(Math.sin(to - a.facing), Math.cos(to - a.facing)); a.facing += d * (dt === 0 ? 1 : Math.min(1, dt * 7)); }
        if (hero) a.far = Math.hypot(a.pos.x - hero.x, a.pos.z - hero.z); if (o.s < 14) near = true; this.list.push(a);
      }
    }
    // (up from the whistle until the last has gone through, and for whoever stands under them)
    const under = hero !== null && Math.abs(hero.x - GATE.x) < (HEAP ? 4 : 1.2) && Math.abs(hero.z - GATE.z) < GATE.half + .4 && hero.y < Y + 3, open = near || under || (this.whistles > 0 && this.t < 24); this.up += Math.max(-dt * .7, Math.min(dt * .9, (open ? 2.5 : 0) - this.up));
  }
}
/** the bars, which slide up between their posts */
export function bars(): Shape { const s = new Shape(), { half } = GATE, H = GATE.high; for (let k = 0; k <= 20; k++) { const q = -half + .3 + (2 * half - .6) * k / 20; s.tube([[0, .05, q], [0, H + .7, q]], .02, IRON, 5); } for (const up of [.25, 1.4, 2.6]) s.box([-.03, up, -half + .3], [.03, up + .07, half - .3], IRON); return s; }
export const barsAt = (shift: Shift, m: THREE.Matrix4): void => { m.makeTranslation(GATE.x, Y + shift.up, GATE.z); };
/** m round the street: further off its clock stands still */ const HEARS = 45;
export function begin(game: Game, shift: Shift): Extra {
  const { phys } = game.fight, h = (GATE.high + .7) / 2, body = phys.platform([{ x: 0, y: 0, z: 0, hx: .06, hy: h, hz: GATE.half - .25 }]), puts = (): void => { phys.movePlatform(body, GATE.x, Y + h + shift.up, GATE.z); }; puts();
  const gone = brings(game.scene, { on: card.id, box: card.box, wakes: HEARS, now: () => shift.now() }), { min, max } = card.box;
  return {
    tick(dt) { const p = game.hero.pos; if (p.x < min.x - HEARS || p.x > max.x + HEARS || p.z < min.z - HEARS || p.z > max.z + HEARS || p.y > max.y + HEARS) return; shift.moves(dt, p); puts(); },
    stop() { gone(); phys.removeBody(body); },
  };
}
