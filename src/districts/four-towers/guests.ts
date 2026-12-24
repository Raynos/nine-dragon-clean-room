// Who is in the ballroom on an ordinary evening: couples who turn slowly round the floor, others over their soup, waiters, a bar, five who play. The city's crowd
// can stand, sit and walk, but no two of it can hold each other; so all of them are moved here, and drawn as a crowd of their own (evening.ts).
// The tune is a slow one in three: a beat is .7 s, and a couple turns half round in a bar.
import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import type { Bend, Pose } from '../../crowd/poses';
import type { Thing } from '../../crowd/things';
import type { Live } from '../../crowd/view';
import { Shape } from '../../look/parts/shape';
import { turned } from '../../look/things/make';
import type { Doll } from '../../town/jobs';
import type { StreetVoiceId } from '../../town/lines';
import { A } from './plan';
import { BAND, BAR, SEAT, TABLES, round, seats } from './party';
import { GOLD } from './stone';

const RAD = Math.PI / 180, BEAT = .7, BARS = BEAT * 3, FLOOR = A.ball + .03;
const hex = (h: number): [number, number, number] => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as [number, number, number];
/** black, midnight brown and bottle green for the men, one white dinner jacket in eight; silk in warm deep colours for the women. Nobody is in silver or grey silk */
const BLACK = [0x141213, 0x1b1716, 0x16201b, 0x231a17].map(hex), WHITE = hex(0xcfc6b2), SILK = [0x7a1626, 0x0f5a43, 0xb8872f, 0x5c1f4a, 0xc9a68a, 0x8c3a1c, 0x1f6a5c, 0xa8323c].map(hex), TRIM = [0xb08a3c, 0x2a1c18, 0xd8c8a8].map(hex);
const MEN: readonly StreetVoiceId[] = ['porter', 'skewer', 'tiles', 'porter'], WOMEN: readonly StreetVoiceId[] = ['shop', 'bun', 'shop', 'granny'];
const pick = <T>(l: readonly T[], seed: number, k: number): T => l[Math.floor(hash2(seed, k) * l.length) % l.length]!;

type Mine = { -readonly [K in keyof Live]: Live[K] } & { pos: Vec; vel: Vec };
let made = 0;
function guest(id: string, she: boolean, more: Partial<Mine> & { staff?: boolean } = {}): Mine {
  const { staff, ...own } = more, seed = 4001 + made++ * 37, coat = staff ? WHITE : she ? pick(SILK, seed, 5) : hash2(seed, 6) < .12 ? WHITE : pick(BLACK, seed, 7), legs = staff || !she ? BLACK[0]! : coat;
  return { who: { id: `four-towers/ball-${id}`, role: 'watcher', voice: pick(she ? WOMEN : MEN, seed, 3), seed, pace: 0, stops: [], walks: [] }, pos: { x: A.x, y: FLOOR, z: A.z }, vel: { x: 0, y: 0, z: 0 }, facing: 0, doing: 'stand', look: null, far: 0, idle: true, act: null, job: null, pose: null, holds: [], own: [.5, .5, .46], wears: { coat, trim: staff || !she ? BLACK[0]! : pick(TRIM, seed, 8), legs }, ...own };
}

const p = new Vector3(), bend = new Vector3(), q = new Quaternion(), r = new Quaternion(), UP = new Vector3(0, 1, 0), AHEAD = new Vector3(1, 0, 0);
const hand = (d: Doll, side: 'L' | 'R', x: number, y: number, z: number, out = .7): void => d.reach(`arm${side}`, `fore${side}`, `hand${side}`, p.set(x, y, z), bend.set(side === 'L' ? out : -out, -1, -.2));
function tip(d: Doll, bone: string, down: number, left = 0): void { const i = d.rig.id[bone]!, up = d.rig.parent[i]!; r.setFromAxisAngle(AHEAD, down).premultiply(q.setFromAxisAngle(UP, left)); r.multiply(d.wq[i]!); d.q[i]!.copy(up < 0 ? r : q.copy(d.wq[up]!).invert().multiply(r)); d.solve(); }
/** the feet: one glides while the other stands, one bar each; the body sinks on the first beat and rises on the other two */
function steps(d: Doll, bar: number, by: 1 | -1): void {
  const in3 = bar % 1, was = (['L', 'R'] as const).map((k) => ({ k, i: d.rig.id[`foot${k}`]!, at: d.wp[d.rig.id[`foot${k}`]!]!.clone(), turn: d.wq[d.rig.id[`foot${k}`]!]!.clone() })); d.hips.y += .012 - .034 * Math.cos(in3 * Math.PI * 2) * .5 - .017; d.solve();
  for (const { k, i, at, turn } of was) { const u = (bar + (k === 'L' ? 0 : 1)) % 2, e = u < 1 ? Math.sin(Math.PI * u) : 0; at.z += by * .13 * (u < 1 ? Math.sin(Math.PI * 2 * u) : 0); at.y += .035 * e; at.x += (k === 'L' ? .04 : -.04) * e; d.reach(`thigh${k}`, `shin${k}`, `foot${k}`, at, bend.set(0, 0, 1)); d.q[i]!.copy(q.copy(d.wq[d.rig.parent[i]!]!).invert().multiply(turn)); d.solve(); }
}
/** m from one's middle to the other's */
const APART = .5;
const leads = (bar: () => number): Bend => (d) => { steps(d, bar(), 1); tip(d, 'neck', -.03, .16); hand(d, 'L', .43, 1.33, APART / 2, .6); hand(d, 'R', -.1, 1.14, APART + .06, .95); };
const follows = (bar: () => number): Bend => (d) => { steps(d, bar(), -1); tip(d, 'chest', -.05); tip(d, 'neck', -.06, .3); hand(d, 'R', -.43, 1.33, APART / 2, .6); hand(d, 'L', .17, 1.36, APART - .06, .8); };
const tray: Bend = (d) => { tip(d, 'chest', -.03); hand(d, 'L', .24, 1.2, .2, .5); hand(d, 'R', -.05, .98, -.16, 1); };
const keys: Bend = (d, t) => { const k = Math.sin(t * 4.5), m = Math.sin(t * .9); tip(d, 'spine', .1 + .03 * m); tip(d, 'neck', .1, .15 * m); hand(d, 'L', .24 + .08 * m, .84 + .02 * k, .36, .6); hand(d, 'R', -.2 + .12 * Math.sin(t * .7), .84 - .02 * k, .36, .6); };
const bass: Bend = (d, t) => { const k = Math.sin(t * Math.PI * 2 / BARS * 3); tip(d, 'neck', .08, .2); hand(d, 'L', .16, 1.42 + .1 * Math.sin(t * .8), .3, .9); hand(d, 'R', -.1 + .03 * k, .98, .34, .8); };
const blows: Bend = (d, t) => { const m = Math.sin(t * Math.PI * 2 / BARS); tip(d, 'spine', .04 + .04 * m); tip(d, 'neck', .06); hand(d, 'L', .05, 1.12, .24, .6); hand(d, 'R', -.06, .9, .22, .7); };

interface Pair { he: Mine; she: Mine; r: number; at: number; /** m/s round the hall, its bearing falling */ goes: number; turn: number; out: number; phase: number }
interface Waiter { is: Mine; from: number; to: number; at: number; way: 1 | -1; rests: number; tray: Matrix4 }
/** a waiter's way, between the tables and the columns; and m/s of theirs */
const LANE = 12.75, WALKS = .85;
/** While a mission dances here: the inner ring stays empty for him, whose bearing grows; the others go round the same way, and a little nearer to him; and these are not there tonight (by their names here, `stands-4`). `ball`: the evening of the city's own hall, once it is made */
export const TONIGHT: { on: boolean; without: readonly string[]; ball: Ball | null } = { on: false, without: [], ball: null };
export class Ball {
  /** who is there on such an evening */ private rest: readonly Mine[] | null = null;
  get here(): readonly Mine[] { if (!TONIGHT.on) return this.all; const inner = new Set(this.pairs.filter((c) => c.r < 7).flatMap((c) => [c.he, c.she])); return (this.rest ??= this.all.filter((g) => !inner.has(g) && !TONIGHT.without.some((w) => g.who.id.endsWith(`ball-${w}`)))); }
  private t = 0; private readonly pairs: Pair[] = []; private readonly waiters: Waiter[] = []; readonly all: Mine[] = []; readonly trays: { shape: Shape; at(s: number, m: Matrix4): void }[];
  constructor(phone = false) {
    made = 0;
    // on the outer ring two in three, the others inside it; on a phone every second couple
    const rings = phone ? [[8.7, 5], [6.2, 2]] as const : [[8.75, 8], [6.15, 4]] as const;
    for (const [ring, n] of rings) for (let i = 0; i < n; i++) { const k = this.pairs.length, phase = hash2(k, 4) * .12, bar = (): number => this.t / BARS + phase; this.pairs.push({ he: guest(`he-${k}`, false, { pose: leads(bar) }), she: guest(`she-${k}`, true, { pose: follows(bar) }), r: ring, at: i / n * 360 + ring * 40, goes: ring > 7 ? .4 : .33, turn: hash2(k, 9) * 6.28, out: 0, phase }); }
    const sits = (id: string, she: boolean, x: number, z: number, look: number, pose: Pose | Bend, seat: number = SEAT.high, y = FLOOR, holds: readonly Thing[] = []): void => { this.all.push(guest(id, she, { pos: { x, y, z }, facing: look * RAD, doing: 'sit', job: 'sit', seat, pose, holds })); };
    const stands = (id: string, she: boolean, deg: number, q0: number, look: number, pose: Pose | Bend, staff = false, y = FLOOR): void => { this.all.push(guest(id, she, { pos: { ...round(deg, q0), y }, facing: look * RAD, pose, staff })); };
    // the band first, on its stage; its own directions: +x to its left as it looks at the floor
    const up = FLOOR + BAND.high, m = round(BAND.deg, BAND.r), look = BAND.deg + 180, on = (x: number, z: number): { x: number; z: number } => ({ x: m.x + Math.cos(look * RAD) * x + Math.sin(look * RAD) * z, z: m.z - Math.sin(look * RAD) * x + Math.cos(look * RAD) * z }), man = (id: string, x: number, z: number, t: number, pose: Bend, seat?: number): void => { const o = on(x, z); if (seat) sits(id, false, o.x, o.z, look + t, pose, seat, up); else this.all.push(guest(id, false, { pos: { ...o, y: up }, facing: (look + t) * RAD, pose })); };
    man('piano', -3.95, -.25, 90, keys, .48); man('bass', 3.1, -1.12, 0, bass); for (const [i, x] of [-.55, .55, 1.65].entries()) man(`horn-${i}`, x, .4, 0, blows);
    // supper: three chairs in five are taken, by two and two
    const poses = ['chats', 'eat', 'hears', 'cup', 'chats', 'eat'] as const;
    TABLES.forEach((d, i) => { if (phone && i % 2) return; seats(d).forEach((c, k) => { if (hash2(i * 4 + k, 12) > .62) return; const pose = poses[(i + k * 2) % poses.length]!; sits(`sits-${i}-${k}`, (i + k) % 2 === 0, c.x, c.z, c.look, pose, SEAT.high, FLOOR, pose === 'eat' ? ['bowl', 'sticks'] : []); }); });
    for (const [i, d] of [207, 232].entries()) stands(`bar-${i}`, false, d, 15.5, d + 180, i ? 'over' : 'pot', true); for (const [i, [d, she]] of ([[203, true], [214, false], [222, true], [238, false]] as const).entries()) stands(`at-bar-${i}`, she, d, BAR.r - .95, i % 2 ? d - 70 : d + 20, i % 2 ? 'cup' : 'tells');
    for (const [i, [d, q0, she, t, pose]] of ([[96, 16.2, false, 180, 'behind'], [84, 16.2, false, 180, 'behind'], [287, 12.6, true, 60, 'hears'], [289.5, 12.7, false, 240, 'tells'], [75, 12.7, false, 180, 'cup'], [183, 14.6, true, 200, 'tells'], [186, 15.1, false, 30, 'hears']] as const).entries()) stands(`stands-${i}`, she, d, q0, d + t, pose, i < 2);
    for (const [i, [a, b]] of ([[292, 418], [104, 178], [188, 250]] as const).entries()) if (!phone || i < 2) this.waiters.push({ is: guest(`waiter-${i}`, i === 1, { staff: true, pose: tray }), from: a, to: b, at: a + (b - a) * hash2(i, 31), way: i % 2 ? -1 : 1, rests: 0, tray: new Matrix4() });
    this.trays = this.waiters.map((w) => { const s = new Shape(); turned(s, [0, 0, 0], [[0, 0], [.17, .004], [.185, .02], [.17, .012], [0, .008]], GOLD, 18); for (const [x, z] of [[-.07, .05], [.06, .07], [.02, -.07]] as const) turned(s, [x, .012, z], [[.028, 0], [.005, .008], [.005, .07], [.03, .1], [.027, .15]], { scan: 'plain', tint: [.62, .5, .26], wet: 1 }, 7); return { shape: s, at: (_: number, m4: Matrix4): void => { m4.copy(w.tray); } }; });
    for (const { he, she } of this.pairs) this.all.push(he, she); for (const { is } of this.waiters) this.all.push(is); this.now(0, null);
  }
  /** `hero`: couples swing out of his way, and a waiter waits for him */
  now(dt: number, hero: Vec | null): readonly Live[] {
    this.t += dt; const near = (x: number, z: number): number => (hero && Math.abs(hero.y - FLOOR) < 2 ? Math.hypot(hero.x - x, hero.z - z) : 99);
    for (const c of this.pairs) {
      const r = TONIGHT.on && c.r > 7 ? 8.35 : c.r, goes = TONIGHT.on ? -.4 : c.goes, bar = this.t / BARS + c.phase, f = bar % 1, surge = 1 + .7 * Math.cos(f * Math.PI * 2); let o = round(c.at, r + c.out); const d = near(o.x, o.z), his = hero ? Math.hypot(hero.x - A.x, hero.z - A.z) : 0;
      // (outwards if he stands inside their ring, inwards otherwise; and they turn where they are until he is by)
      const to = d < 1.7 ? (his < r ? 1 : -1) * Math.min(1.3, 1.75 - d + Math.abs(c.out) * .5) : 0; c.out += (Math.max(4.95 - r, Math.min(9.5 - r, to)) - c.out) * Math.min(1, dt * 2.6);
      if (d > 1.2) c.at -= goes * surge * dt / r / RAD; c.turn += Math.PI / BARS * dt * (1 + .35 * Math.cos(f * Math.PI * 2)); o = round(c.at, r + c.out);
      const x = Math.sin(c.turn) * APART / 2, z = Math.cos(c.turn) * APART / 2; Object.assign(c.he.pos, { x: o.x - x, z: o.z - z }); Object.assign(c.she.pos, { x: o.x + x, z: o.z + z }); c.he.facing = c.turn; c.she.facing = c.turn + Math.PI;
    }
    for (const w of this.waiters) {
      const { is } = w, o = round(w.at, LANE), waits = near(o.x, o.z) < 1.3, last = Math.floor((w.at - w.from) / 14.5); let goes = 0;
      if (w.rests > 0) w.rests -= dt; else if (!waits) { goes = WALKS; w.at += w.way * WALKS * dt / LANE / RAD; if (w.at > w.to || w.at < w.from) { w.at = Math.min(w.to, Math.max(w.from, w.at)); w.way = w.way > 0 ? -1 : 1; w.rests = 3.5; } else if (Math.floor((w.at - w.from) / 14.5) !== last && hash2(last, Math.floor(this.t)) < .45) w.rests = 2.8; }
      const n = round(w.at, LANE), along = w.at * RAD + Math.PI / 2 * w.way, want = goes ? along : w.at * RAD; let turn = want - is.facing; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); is.facing += turn * Math.min(1, dt * 5);
      Object.assign(is.pos, n); Object.assign(is.vel, { x: Math.sin(along) * goes, z: Math.cos(along) * goes }); const s = Math.sin(is.facing), k = Math.cos(is.facing); w.tray.makeRotationY(is.facing).setPosition(n.x + k * .24 + s * .22, FLOOR + 1.25, n.z - s * .24 + k * .22);
    }
    return this.here;
  }
}
