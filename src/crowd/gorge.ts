// The people of the test street that is framed like the approved picture 02b (look/stand/gorge.ts): a cook, some who eat, some
// who have stopped to talk, walkers with bags and umbrellas all the way back, small ones on the bridges, and in the middle
// a woman who looks up. Everybody has a place or a lane of their own, so nobody has to think and nobody meets.
//
//   const people = await gorgePeople(scene, camera);   // then, before every picture:
//   people.frame(dt, seconds);
import * as THREE from 'three/webgpu';
import { Rng } from '../core/rng';
import type { Vec } from '../core/hook';
import type { RGB } from '../town/clothes';
import { mirrored } from '../town/figures';
import type { Job } from '../town/jobs';
import type { StreetVoiceId } from '../town/lines';
import { FloorShade } from './floor-shade';
import { setWet } from '../hero/materials';
import { POWER, SHOPS, SKY } from './sky';
import type { Pose } from './poses';
import type { Shape } from './shapes';
import { Room, type Comer } from './room';
import { Things, type Thing } from './things';
import { CrowdView, type Live } from './view';
import { HER, nightDye, nightRoster } from './wardrobe';
import type { Dye } from '../town/clothes';

/** what stands and hangs in the street, as gorge.ts lists it: the bridges are read out of it */
export type Box = readonly [low: readonly [number, number, number], high: readonly [number, number, number]];
export interface GorgeOptions { boxes?: readonly Box[]; /** from the middle of the street to its walls (m): read out of the boxes, if it is not said */ half?: number; bodies?: number; /** walkers, in the lanes */ walkers?: number; seed?: string; /** TSL: the power of the shops at a place (sky.ts, POWER) */ power?: unknown; /** everybody in these colours, and no light but the street's own: to see whether that light reaches them */ plain?: Dye }
export interface GorgePeople { view: CrowdView; people: readonly Live[]; /** everybody's own steps, and out of his way: `frame` does it too */ step(dt: number, seconds: number, him?: Comer | null): void; /** `him`: whoever comes through, so that they make room */ frame(dt: number, seconds: number, him?: Comer | null): void; /** see-through things: they must not write slopes or speeds */ clear: readonly THREE.Material[] }

type Who = StreetVoiceId;
const hex = (h: number): RGB => new THREE.Color(h).toArray() as RGB;
/** umbrellas and bags: dark and wet, and a few that are seen from afar */
const CLOTH = [0x17181b, 0x1c2026, 0x23211d, 0x17181b, 0x2a2523, 0x1b2422].map(hex), BRIGHT = [0x8a2a1e, 0x9a6a26, 0x2a6f68, 0xa89c86, 0xb08c5c, 0xa8a294].map(hex);
const VOICES: readonly Who[] = ['shop', 'porter', 'tiles', 'skewer', 'bun', 'porter', 'shop', 'granny', 'tiles', 'porter', 'shop'];

/** the street these places were measured in: in a narrower one everybody by a wall keeps to the wall */
const HALF = 6.4;
/** in this order: x, z, which way they face (degrees, 0 is towards the lens, 90 to the right of the picture) */
export interface Place { kind?: 'child'; at: readonly [number, number]; face: number; who: Who; pose?: Pose; job?: Job; seat?: number; holds?: readonly Thing[]; body?: string; /** coat, trim, legs */ wears?: readonly [number, number, number]; /** what they look at */ look?: readonly [number, number, number]; own?: number; y?: number }
const PLACES: readonly Place[] = [
  { at: [0.3, -0.7], face: 70, who: 'shop', pose: 'up', body: HER, wears: [0x4e464a, 0x9a5430, 0x3c3c44], holds: ['sword'], look: [9, 4.5, -5.5] },
  // the kitchen on the left, and who eats there
  { at: [-7.32, -4.7], face: 84, who: 'skewer', job: 'cook', wears: [0x4c4238, 0x8a3a22, 0x282420], holds: ['pan', 'ladle'], look: [-6.6, 0.95, -4.6] },
  { at: [-3.45, -1.55], face: -90, who: 'porter', pose: 'eat', job: 'sit', seat: 0.47, holds: ['bowl', 'sticks'] },
  { at: [-3.45, -0.8], face: -96, who: 'shop', pose: 'eat', job: 'sit', seat: 0.47, holds: ['bowl', 'sticks'] },
  { at: [-3.25, -4], face: -90, who: 'tiles', pose: 'eat', job: 'sit', seat: 0.47, holds: ['bowl', 'sticks'] },
  { at: [-2.55, -4.55], face: -125, who: 'shop', kind: 'child', pose: 'pockets', look: [-3.3, 1.1, -4] },
  // between the lens and the first corner: each with something in their hands
  { at: [-1.45, -3.1], face: 24, who: 'porter', body: 'porter 8', pose: 'crate', holds: ['crate'], wears: [0x4a463c, 0x5a5148, 0x33353c] },
  { at: [-0.75, -5.6], face: 50, who: 'granny', job: 'sit', seat: 0.3, pose: 'wash', holds: ['tub'], look: [-0.2, 0.2, -5.2] },
  { at: [4.5, -1.3], face: 62, who: 'shop', body: 'shop 7', pose: 'pot', holds: ['stand'], look: [5.1, 0.9, -0.95], wears: [0x34363a, 0x3a3532, 0x4a4238] },
  { at: [4.7, -2.95], face: 68, who: 'porter', pose: 'bowl', holds: ['bowl', 'sticks', 'pack'], own: 0x3a3630, wears: [0x3f4650, 0x2c2f36, 0x34302c] },
  { at: [0.8, -4.6], face: 8, who: 'shop', pose: 'bowl', holds: ['bowl', 'sticks'], wears: [0x57504a, 0x8d8478, 0x3e3a38] },
  { at: [-1.2, -7.2], face: 172, who: 'shop', pose: 'fold', wears: [0xb8ac95, 0x6a5a48, 0x2f3238], look: [-3, 1.6, -9] },
  // at the counter on the right, and whoever serves there
  { at: [5.15, -5.35], face: 82, who: 'porter', pose: 'bowl', holds: ['bowl', 'sticks', 'pack'], own: 0x26231f },
  { at: [4.7, -8.7], face: 95, who: 'tiles', pose: 'fold', look: [7.4, 1.4, -9] },
  // who has stopped for a word
  { at: [4.5, -10.3], face: 60, who: 'bun', pose: 'talk', holds: ['umbrella'], look: [5.4, 1.5, -9.9] },
  { at: [5.4, -9.95], face: -118, who: 'shop', pose: 'listen', look: [4.4, 1.5, -10.3] },
  { at: [-4.9, -9.6], face: 20, who: 'porter', pose: 'talk', look: [-4.5, 1.6, -8.5] },
  { at: [-4.35, -8.35], face: -160, who: 'skewer', pose: 'listen', look: [-4.9, 1.6, -9.6] },
  { at: [-5.35, -12.4], face: 60, who: 'tiles', pose: 'phone', holds: ['phone'] },
  { at: [4.95, -13.2], face: -30, who: 'shop', pose: 'talk', look: [4.4, 1.6, -12] },
  { at: [4.5, -12.1], face: 150, who: 'porter', pose: 'listen', look: [4.95, 1.6, -13.2] },
  { at: [5.35, -12.3], face: -115, who: 'granny', pose: 'listen', look: [4.6, 1.6, -12.6] },
  { at: [-5, -17.5], face: 70, who: 'bun', pose: 'talk', look: [-3.9, 1.5, -17.2] }, { at: [-4.2, -17.1], face: -110, who: 'granny', pose: 'listen', holds: ['bag'], look: [-5, 1.5, -17.5] },
  { at: [5.6, -20.5], face: -80, who: 'skewer', pose: 'fold' }, { at: [-5.8, -24], face: 95, who: 'porter', pose: 'phone', holds: ['phone'] },
  { at: [5.2, -29], face: -140, who: 'shop', pose: 'talk' }, { at: [4.5, -30.2], face: 40, who: 'tiles', pose: 'listen', holds: ['umbrella'] },
  { at: [-5.4, -36], face: 30, who: 'porter', pose: 'talk' }, { at: [-4.8, -34.9], face: -150, who: 'shop', pose: 'listen' }, { at: [6, -44], face: -90, who: 'tiles', pose: 'fold' }, { at: [-6, -52], face: 80, who: 'bun', pose: 'fold' },
  // in doorways and under awnings, looking out at the rain
  { at: [-6.05, -14.6], face: 84, who: 'granny', pose: 'fold', look: [0, 2.2, -11] }, { at: [6.05, -16.3], face: -76, who: 'bun', pose: 'strap', holds: ['pack'], look: [0, 1.4, -13] }, { at: [-6.05, -20.8], face: 70, who: 'shop', pose: 'bowl', holds: ['bowl', 'sticks'] }, { at: [6.05, -25.2], face: -95, who: 'tiles', pose: 'pockets', look: [0, 1.8, -22] },
  // and across the way the others go: between two rows of walkers there is room for a word
  { at: [-1.7, -12.9], face: 88, who: 'porter', pose: 'talk', holds: ['bag'], look: [-0.9, 1.5, -12.8] }, { at: [-1.05, -12.7], face: -96, who: 'shop', pose: 'listen', holds: ['umbrella'], own: 0x8a3a30, look: [-1.6, 1.5, -12.9] },
  { at: [-1.3, -18.6], face: 76, who: 'skewer', pose: 'phone', holds: ['phone'] }, { at: [-1.5, -26.4], face: -80, who: 'bun', pose: 'crate', holds: ['crate'], look: [-6, 1.4, -26] },
];
/** Where people walk. x; which way: -1 goes up the street, away from the lens; `out`: how far they keep from the lens as they pass it, so that no
 * back fills the picture; `r`: up at one side and down at the other, turning at `near`, never as near as the lens. Whoever stands has the walls */
export interface Lane { x: number; way: 1 | -1; pace: number; out: number; share: number; r?: number; near?: number; /** where they turn at the other end */ far?: number; /** the round draws in between these two places to so much of its width; before them it goes about something that stands in the middle, where whoever walks beside another falls in behind on the way back */ slim?: readonly [from: number, to: number, by: number] }
const lanes = (half: number): readonly Lane[] => [
  { x: 2.07, way: -1, pace: 1.24, out: 0, share: 0.46, r: 0.5, near: -1.6 },
  { x: 3.52 - half, way: -1, pace: 1.27, out: 0, share: 0.32, r: 0.55, near: -8.7 }, { x: 0.15, way: -1, pace: 1.34, out: 0, share: 0.22, r: 0.55, near: -9.5 },
];
/** once along it (m) */
export const length = (l: Lane): number => (l.r ? 2 * ((l.near ?? 0) - (l.far ?? -100) + Math.PI * l.r) : LONG);
const NEAR = 9, FAR = -112, LONG = NEAR - FAR;

export class Standing implements Live {
  readonly who: Live['who']; readonly pos: Vec; readonly vel: Vec = { x: 0, y: 0, z: 0 }; facing: number; doing: Live['doing'] = 'stand'; look: Vec | null; far = 0; readonly idle = true; act: Live['act'] = null; job: Job | null; readonly seat?: number;
  pose: Pose | null; holds: readonly Thing[]; own: RGB; body?: string; wears?: Live['wears'];
  constructor(p: Place, seed: number, /** the walls are so much nearer */ nearer: number) {
    const by = (x: number): number => (Math.abs(x) < 2 ? x : x - Math.sign(x) * nearer);
    this.who = { id: `gorge/${p.body ?? seed}`, role: 'watcher', kind: p.kind, voice: p.who, seed, pace: 0, stops: [], walks: [] };
    this.pos = { x: by(p.at[0]), y: p.y ?? 0, z: p.at[1] }; this.facing = (p.face * Math.PI) / 180; this.pose = p.pose ?? null; this.job = p.job ?? null; this.seat = p.seat; this.body = p.body; if (p.wears) { const [coat, trim, legs] = p.wears.map(hex); this.wears = { coat, trim, legs }; }
    this.holds = p.holds ?? []; this.own = hex(p.own ?? 0x1c1c1f); this.look = p.look ? { x: by(p.look[0]), y: p.look[1], z: p.look[2] } : null;
  }
}
export class Walking implements Live {
  readonly who: Live['who']; readonly pos: Vec = { x: 0, y: 0, z: 0 }; readonly vel: Vec = { x: 0, y: 0, z: 0 }; facing = 0; doing: Live['doing'] = 'walk'; look: Vec | null = { x: 0, y: 0, z: 0 }; far = 0; readonly idle = false; act: Live['act'] = null; job: Job | null = null;
  pose: Pose | null = null; holds: readonly Thing[] = []; own: RGB; body?: string; wears?: Live['wears'];
  /** beside somebody, so far to the outside of the round they both go (m) */ beside = 0; /** ... all the way round, and not only where there is room: hand in hand, or in talk */ always = false;
  private s: number; private readonly sway: number; private readonly beat: number;
  constructor(rng: Rng, seed: number, private readonly lane: Lane, at: number) {
    this.who = { id: `gorge/walker-${seed}`, role: 'stroller', voice: VOICES[Math.floor(rng.next() * VOICES.length)], seed, pace: lane.pace, stops: [], walks: [] };
    this.s = at; this.sway = rng.range(0.06, 0.18); this.beat = rng.range(0, 40);
    const k = rng.next();
    if (k < 0.28) { this.pose = 'umbrella'; this.holds = ['umbrella']; } else if (k < 0.45) { this.pose = 'bag'; this.holds = ['bag']; } else if (k < 0.62) { this.pose = 'strap'; this.holds = ['pack']; } else if (k < 0.8) this.pose = 'pockets'; else if (k < 0.92) this.pose = 'rain'; else this.pose = 'strap';
    // (one in nine is a child, close behind whoever goes before)
    if (seed % 9 === 4) { this.who.kind = 'child'; this.pose = seed % 2 ? 'pockets' : null; this.holds = []; }
    this.own = rng.next() < 0.42 ? BRIGHT[Math.floor(rng.next() * BRIGHT.length)] : CLOTH[Math.floor(rng.next() * CLOTH.length)];
  }
  step(dt: number, t: number): void {
    const { lane } = this, pace = lane.pace;
    if (lane.r) return this.round(dt, t, lane.r, lane.near ?? 0);
    this.s = (this.s + pace * dt) % LONG;
    const z = lane.way < 0 ? NEAR - this.s : FAR + this.s, w = (t + this.beat) * 0.23, x = lane.x + Math.sin(w) * this.sway, vx = Math.cos(w) * 0.23 * this.sway;
    // (wide of the lens)
    const k = Math.min(1, Math.max(0, (z + 5) / 6)), round = lane.out * k * k * (3 - 2 * k), dr = lane.out * k * (1 - k) * lane.way * pace;
    this.vel.x = vx + dr; this.vel.z = lane.way * pace; this.pos.x = x + round; this.pos.z = z; this.facing = Math.atan2(this.vel.x, this.vel.z);
    this.eyes(w, lane.way);
  }
  /** up at one side of the middle, round, and down at the other */
  private round(dt: number, t: number, r: number, near: number): void {
    const { lane } = this, pace = lane.pace, far = lane.far ?? -100, side = near - far, bow = Math.PI * r, all = 2 * (side + bow);
    const s = (this.s = (this.s + pace * dt) % all), w = (t + this.beat) * 0.23, { pos, vel } = this;
    if (s < side) { pos.x = lane.x + r; pos.z = near - s; vel.x = 0; vel.z = -pace; } else if (s < side + bow) { const a = (s - side) / r; pos.x = lane.x + Math.cos(a) * r; pos.z = far - Math.sin(a) * r; vel.x = -Math.sin(a) * pace; vel.z = -Math.cos(a) * pace; }
    else if (s < 2 * side + bow) { pos.x = lane.x - r; pos.z = far + s - side - bow; vel.x = 0; vel.z = pace; } else { const a = (s - 2 * side - bow) / r; pos.x = lane.x - Math.cos(a) * r; pos.z = near + Math.sin(a) * r; vel.x = Math.sin(a) * pace; vel.z = Math.cos(a) * pace; }
    if (lane.slim) {
      const [a, b, by] = lane.slim, k = Math.min(1, Math.max(0, (a - pos.z) / (a - b))), e = k * k * (3 - 2 * k), ahead = -vel.z / pace, aside = this.beside * (this.always ? 1 : Math.max(e, (1 + ahead) / 2)), off = pos.x - lane.x + ahead * aside, w = 1 + (by - 1) * e;
      vel.x = vel.x * w + (off * (by - 1) * 6 * k * (1 - k) * vel.z) / (b - a); pos.x = lane.x + off * w + (this.always ? ahead * aside * (1 - w) : 0); pos.z += (vel.x / pace) * aside;
    } else if (this.beside) { pos.x -= (vel.z / pace) * this.beside; pos.z += (vel.x / pace) * this.beside; }
    this.facing = Math.atan2(vel.x, vel.z); this.eyes(w, vel.z / pace);
  }
  /** the way they go; and now and then a look at the shops */
  private eyes(w: number, ahead: number): void {
    const aside = Math.max(0, Math.sin(w * 1.9 + this.beat) - 0.55) * 14;
    this.look!.x = this.pos.x + (this.pos.x > 0 ? aside : -aside) + this.vel.x * 4; this.look!.y = 1.15 + aside * 0.03; this.look!.z = this.pos.z + ahead * 7;
  }
}

/** everybody's own steps, and then out of his way. `most`: how far from the middle there is room (m) */
export function stepping(people: readonly Live[], walkers: readonly Walking[], most: number): GorgePeople['step'] {
  const room = new Room(most), walks = new Set<Live>(walkers);
  return (dt, seconds, him) => { for (const w of walkers) w.step(dt, seconds); room.update(dt, him ?? null, people, (a) => !walks.has(a)); };
}

/** the small ones on the bridges: walking over, standing at the rail */
function onBridges(boxes: readonly Box[], rng: Rng): Shape[] {
  const out: Shape[] = [];
  for (const [low, high] of boxes) {
    // (a bridge goes from wall to wall and is not much thicker than its deck)
    if (low[0] !== -16 || high[0] !== 16 || high[1] - low[1] > 1.5) continue;
    const y = high[1] - 0.4 + 0.22, z = (low[2] + high[2]) / 2, n = z > -60 ? 7 : z > -110 ? 4 : 0;
    for (let i = 0; i < n; i++) {
      const walks = rng.next() < 0.7, right = rng.next() < 0.5, d = nightDye(Math.floor(rng.next() * 1e6)), span = walks ? rng.range(6, 10) : 0;
      out.push({ x: walks ? (right ? -5.5 : 5.5) + rng.range(-0.4, 0.4) : rng.range(-6, 6), y, z: z + (walks ? rng.range(-0.55, 0.55) : 0.75), facing: walks ? (right ? Math.PI / 2 : -Math.PI / 2) : rng.range(-0.5, 0.5), span, pace: walks ? rng.range(0.8, 1.3) : 0, phase: rng.next(), size: rng.range(0.94, 1.04), coat: d.coat, legs: d.legs, light: 1 });
    }
  }
  return out;
}

/** where the houses on the left begin, beside the kitchen: the big boxes there, whichever comes nearest */
function walls(boxes: readonly Box[] = []): number | undefined {
  const x = boxes.filter(([low, high]) => high[0] < -3 && high[0] > -10 && high[0] - low[0] > 10 && low[1] < 5 && low[2] < -5 && high[2] > -5).map(([, high]) => -high[0]);
  return x.length ? Math.min(...x) : undefined;
}

export async function gorgePeople(scene: THREE.Scene, camera: THREE.Camera, o: GorgeOptions = {}): Promise<GorgePeople> {
  const rng = new Rng(o.seed ?? 'gorge'), half = o.half ?? walls(o.boxes) ?? HALF, bodies = o.bodies ?? 24, shade = new FloorShade(), things = new Things();
  if (o.power) POWER.at = o.power;
  const view = new CrowdView(scene, camera, { bodies, roster: nightRoster(24), most: 40, dye: o.plain ? () => o.plain! : nightDye, night: true, shade, things, layer: 1 });
  // (a lens under the street is its mirror's)
  mirrored.value = 0;
  SKY.much.value = o.plain ? 0 : 1.5; SHOPS.much.value = o.plain ? 0 : 3; SHOPS.half.value = half; setWet(0.75);
  const { people, walkers } = gorgeCrowd(rng, half, o.walkers);
  await view.make();
  if (o.boxes) view.fill(onBridges(o.boxes, rng));
  const step = stepping(people, walkers, half - 1.4);
  return { view, people, clear: [shade.material], step, frame(dt, seconds, him) { step(dt, seconds, him); view.draw(dt, seconds, camera.position, people, null); } };
}
/** who is in the street, and nothing to see of them yet. `all`: how many walk */
export function gorgeCrowd(rng: Rng, half = HALF, all = 66): { people: Live[]; walkers: Walking[] } {
  const people: Live[] = PLACES.map((p, i) => new Standing(p, 300 + i * 17, HALF - half)), walkers: Walking[] = [];
  lanes(half).forEach((lane, l) => {
    // spread along the lane, never closer than a few steps
    const n = Math.round(all * lane.share), long = length(lane), gap = long / n;
    for (let i = 0; i < n; i++) walkers.push(new Walking(rng, 5000 + l * 100 + i, lane, ((i + rng.range(-0.32, 0.32)) * gap + long) % long));
  });
  people.push(...walkers);
  for (const w of walkers) w.step(0, 0);
  return { people, walkers };
}
