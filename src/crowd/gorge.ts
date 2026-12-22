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
import { SKY } from './sky';
import type { Pose } from './poses';
import type { Shape } from './shapes';
import { Things, type Thing } from './things';
import { CrowdView, type Live } from './view';
import { HER, nightDye, nightRoster } from './wardrobe';

/** what stands and hangs in the street, as gorge.ts lists it: the bridges are read out of it */
export type Box = readonly [low: readonly [number, number, number], high: readonly [number, number, number]];
export interface GorgeOptions { boxes?: readonly Box[]; bodies?: number; /** walkers, in the lanes */ walkers?: number; seed?: string }
export interface GorgePeople { view: CrowdView; people: readonly Live[]; frame(dt: number, seconds: number): void; /** see-through things: they must not write slopes or speeds */ clear: readonly THREE.Material[] }

type Who = StreetVoiceId;
const hex = (h: number): RGB => new THREE.Color(h).toArray() as RGB;
/** umbrellas and bags: dark and wet, and a few that are seen from afar */
const CLOTH = [0x17181b, 0x1c2026, 0x23211d, 0x17181b, 0x2a2523, 0x1b2422].map(hex), BRIGHT = [0x7a2018, 0x8a5a1c, 0x1f5a55, 0x8f8878].map(hex);
const VOICES: readonly Who[] = ['shop', 'porter', 'tiles', 'skewer', 'bun', 'porter', 'shop', 'granny', 'tiles', 'porter', 'shop'];

/** in this order: x, z, which way they face (degrees, 0 is towards the lens, 90 to the right of the picture) */
interface Place { at: readonly [number, number]; face: number; who: Who; pose?: Pose; job?: Job; seat?: number; holds?: readonly Thing[]; body?: string; /** coat, trim, legs */ wears?: readonly [number, number, number]; /** what they look at */ look?: readonly [number, number, number]; own?: number; y?: number }
const PLACES: readonly Place[] = [
  { at: [0.35, -4], face: 78, who: 'shop', pose: 'up', body: HER, wears: [0x3b3432, 0x9a5a30, 0x24252a], holds: ['sword'], look: [9, 4.5, -5.5] },
  // the kitchen on the left, and who eats there
  { at: [-7.32, -4.7], face: 84, who: 'skewer', job: 'cook', wears: [0x4c4238, 0x8a3a22, 0x282420], holds: ['pan', 'ladle'], look: [-6.6, 0.95, -4.6] },
  { at: [-3.45, -1.55], face: -90, who: 'porter', pose: 'eat', job: 'sit', seat: 0.47, holds: ['bowl', 'sticks'] },
  { at: [-3.45, -0.8], face: -96, who: 'shop', pose: 'eat', job: 'sit', seat: 0.47, holds: ['bowl', 'sticks'] },
  { at: [-3.25, -4], face: -90, who: 'tiles', pose: 'eat', job: 'sit', seat: 0.47, holds: ['bowl', 'sticks'] },
  // at the counter on the right, and whoever serves there
  { at: [5.15, -5.35], face: 82, who: 'porter', pose: 'bowl', holds: ['bowl', 'sticks', 'pack'], own: 0x26231f },
  { at: [4.7, -8.7], face: 95, who: 'tiles', pose: 'fold', look: [7.4, 1.4, -9] },
  // who has stopped for a word
  { at: [2.45, -9.1], face: 60, who: 'bun', pose: 'talk', holds: ['umbrella'], look: [3.4, 1.5, -8.6] },
  { at: [3.5, -8.75], face: -118, who: 'shop', pose: 'listen', look: [2.4, 1.5, -9.1] },
  { at: [-4.9, -9.6], face: 20, who: 'porter', pose: 'talk', look: [-4.5, 1.6, -8.5] },
  { at: [-4.35, -8.35], face: -160, who: 'skewer', pose: 'listen', look: [-4.9, 1.6, -9.6] },
  { at: [-5.35, -12.4], face: 60, who: 'tiles', pose: 'phone', holds: ['phone'] },
  { at: [4.95, -13.2], face: -30, who: 'shop', pose: 'talk', look: [4.4, 1.6, -12] },
  { at: [4.3, -12.1], face: 150, who: 'porter', pose: 'listen', look: [4.95, 1.6, -13.2] },
  { at: [5.35, -12.3], face: -115, who: 'granny', pose: 'listen', look: [4.6, 1.6, -12.6] },
  { at: [-5, -17.5], face: 70, who: 'bun', pose: 'talk', look: [-3.9, 1.5, -17.2] }, { at: [-3.95, -17.1], face: -110, who: 'granny', pose: 'listen', holds: ['bag'], look: [-5, 1.5, -17.5] },
  { at: [5.6, -20.5], face: -80, who: 'skewer', pose: 'fold' }, { at: [-5.8, -24], face: 95, who: 'porter', pose: 'phone', holds: ['phone'] },
  { at: [5.2, -29], face: -140, who: 'shop', pose: 'talk' }, { at: [4.5, -30.2], face: 40, who: 'tiles', pose: 'listen', holds: ['umbrella'] },
  { at: [-5.4, -36], face: 30, who: 'porter', pose: 'talk' }, { at: [-4.8, -34.9], face: -150, who: 'shop', pose: 'listen' }, { at: [6, -44], face: -90, who: 'tiles', pose: 'fold' }, { at: [-6, -52], face: 80, who: 'bun', pose: 'fold' },
];
/** x, and which way: -1 goes up the street, away from the lens; `out`: how far they keep from the lens as they pass it, so that no back fills the
 * picture. Nobody walks through whoever stands. `loop`: up the middle and down again, behind the woman, never as near as the lens */
const LANES: readonly { x: number; way: 1 | -1; pace: number; out: number; loop?: boolean }[] = [
  { x: -1.25, way: -1, pace: 1.12, out: -1.2 }, { x: 1.7, way: -1, pace: 1.24, out: 1.7 }, { x: -2.35, way: 1, pace: 1.02, out: -0.35 }, { x: 4.05, way: 1, pace: 0.94, out: 0.3 }, { x: 0.35, way: -1, pace: 1.18, out: 0, loop: true },
];
const NEAR = 9, FAR = -112, LONG = NEAR - FAR;

class Standing implements Live {
  readonly who: Live['who']; readonly pos: Vec; readonly vel: Vec = { x: 0, y: 0, z: 0 }; facing: number; doing: Live['doing'] = 'stand'; look: Vec | null; far = 0; readonly idle = true; act: Live['act'] = null; job: Job | null; readonly seat?: number;
  pose: Pose | null; holds: readonly Thing[]; own: RGB; body?: string; wears?: Live['wears'];
  constructor(p: Place, seed: number) {
    this.who = { id: `gorge/${p.body ?? seed}`, role: 'watcher', voice: p.who, seed, pace: 0, stops: [], walks: [] };
    this.pos = { x: p.at[0], y: p.y ?? 0, z: p.at[1] }; this.facing = (p.face * Math.PI) / 180; this.pose = p.pose ?? null; this.job = p.job ?? null; this.seat = p.seat; this.body = p.body; if (p.wears) { const [coat, trim, legs] = p.wears.map(hex); this.wears = { coat, trim, legs }; }
    this.holds = p.holds ?? []; this.own = hex(p.own ?? 0x1c1c1f); this.look = p.look ? { x: p.look[0], y: p.look[1], z: p.look[2] } : null;
  }
}
class Walking implements Live {
  readonly who: Live['who']; readonly pos: Vec = { x: 0, y: 0, z: 0 }; readonly vel: Vec = { x: 0, y: 0, z: 0 }; facing = 0; doing: Live['doing'] = 'walk'; look: Vec | null = { x: 0, y: 0, z: 0 }; far = 0; readonly idle = false; act: Live['act'] = null; job: Job | null = null;
  pose: Pose | null = null; holds: readonly Thing[] = []; own: RGB;
  private s: number; private readonly sway: number; private readonly beat: number;
  constructor(rng: Rng, seed: number, private readonly lane: (typeof LANES)[number], at: number) {
    this.who = { id: `gorge/walker-${seed}`, role: 'stroller', voice: VOICES[Math.floor(rng.next() * VOICES.length)], seed, pace: lane.pace, stops: [], walks: [] };
    this.s = at; this.sway = rng.range(0.08, 0.24); this.beat = rng.range(0, 40);
    const k = rng.next();
    if (k < 0.32) { this.pose = 'umbrella'; this.holds = ['umbrella']; } else if (k < 0.56) { this.pose = 'bag'; this.holds = ['bag']; } else if (k < 0.74) this.holds = ['pack'];
    this.own = rng.next() < 0.2 ? BRIGHT[Math.floor(rng.next() * BRIGHT.length)] : CLOTH[Math.floor(rng.next() * CLOTH.length)];
  }
  step(dt: number, t: number): void {
    const { lane } = this, pace = lane.pace;
    if (lane.loop) return this.round(dt, t);
    this.s = (this.s + pace * dt) % LONG;
    const z = lane.way < 0 ? NEAR - this.s : FAR + this.s, w = (t + this.beat) * 0.23, x = lane.x + Math.sin(w) * this.sway, vx = Math.cos(w) * 0.23 * this.sway;
    // (wide of the lens)
    const k = Math.min(1, Math.max(0, (z + 5) / 6)), round = lane.out * k * k * (3 - 2 * k), dr = lane.out * k * (1 - k) * lane.way * pace;
    this.vel.x = vx + dr; this.vel.z = lane.way * pace; this.pos.x = x + round; this.pos.z = z; this.facing = Math.atan2(this.vel.x, this.vel.z);
    this.eyes(w, lane.way);
  }
  /** up at one side of the middle, round, and down at the other */
  private round(dt: number, t: number): void {
    const { lane } = this, pace = lane.pace, near = -15, far = -100, r = 0.75, side = near - far, bow = Math.PI * r, all = 2 * (side + bow);
    const s = (this.s = (this.s + pace * dt) % all), w = (t + this.beat) * 0.23, { pos, vel } = this;
    if (s < side) { pos.x = lane.x + r; pos.z = near - s; vel.x = 0; vel.z = -pace; } else if (s < side + bow) { const a = (s - side) / r; pos.x = lane.x + Math.cos(a) * r; pos.z = far - Math.sin(a) * r; vel.x = -Math.sin(a) * pace; vel.z = -Math.cos(a) * pace; }
    else if (s < 2 * side + bow) { pos.x = lane.x - r; pos.z = far + s - side - bow; vel.x = 0; vel.z = pace; } else { const a = (s - 2 * side - bow) / r; pos.x = lane.x - Math.cos(a) * r; pos.z = near + Math.sin(a) * r; vel.x = Math.sin(a) * pace; vel.z = Math.cos(a) * pace; }
    this.facing = Math.atan2(vel.x, vel.z); this.eyes(w, vel.z / pace);
  }
  /** the way they go; and now and then a look at the shops */
  private eyes(w: number, ahead: number): void {
    const aside = Math.max(0, Math.sin(w * 1.9 + this.beat) - 0.55) * 14;
    this.look!.x = this.pos.x + (this.pos.x > 0 ? aside : -aside) + this.vel.x * 4; this.look!.y = 1.15 + aside * 0.03; this.look!.z = this.pos.z + ahead * 7;
  }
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

export async function gorgePeople(scene: THREE.Scene, camera: THREE.Camera, o: GorgeOptions = {}): Promise<GorgePeople> {
  const rng = new Rng(o.seed ?? 'gorge'), bodies = o.bodies ?? 24, shade = new FloorShade(), things = new Things();
  const view = new CrowdView(scene, camera, { bodies, roster: nightRoster(24), most: 40, dye: nightDye, night: true, shade, things, layer: 1 });
  // (a lens under the street is its mirror's)
  mirrored.value = 0;
  SKY.much.value = 1.5;
  const people: Live[] = PLACES.map((p, i) => new Standing(p, 300 + i * 17)), walkers: Walking[] = [];
  const share = [0.24, 0.24, 0.24, 0.2, 0.08], all = o.walkers ?? 46;
  LANES.forEach((lane, l) => {
    // spread along the lane, never closer than a few steps
    const n = Math.round(all * share[l]), gap = LONG / n;
    for (let i = 0; i < n; i++) walkers.push(new Walking(rng, 5000 + l * 100 + i, lane, ((i + rng.range(-0.32, 0.32)) * gap + LONG) % LONG));
  });
  people.push(...walkers);
  for (const w of walkers) w.step(0, 0);
  await view.make();
  if (o.boxes) view.fill(onBridges(o.boxes, rng));
  return {
    view, people, clear: [shade.material],
    frame(dt, seconds) { for (const w of walkers) w.step(dt, seconds); view.draw(dt, seconds, camera.position, people, null); },
  };
}
