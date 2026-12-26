// The one cart that ever came up to West Market, with a family's whole home on it (event.ts): how it goes under his hands, what is still on it, and the
// neighbours who come out one after the other and put a hand to it. Plain numbers and no renderer. Metres along the road and out from its middle (where.ts).
import { clamp, hash2 } from '../../core/rng';
import type { Vec } from '../../core/hook';
import type { Live } from '../../crowd/view';
import type { RGB } from '../../town/clothes';
import { ROAD, east, outOf, spot } from './where';

const RAD = Math.PI / 180;
export const place = (s: number, q: number, up = 0.02): Vec => { const [x, y, z] = spot(s, q, up); return { x, y, z }; };
/** where the gang has it, and the family's door. (Beside the door, not before it: its own offer reaches 3 m) */
export const WAY = { from: 8, to: 68.2, q: -0.3 } as const;
/** twelve stages: at every second one somebody comes out and helps */
export const STAGES = 12, stageAt = (n: number): number => WAY.from + ((WAY.to - WAY.from) * n) / STAGES;
/** `reach`: m from him to its middle; `turn`: rad a second it can be brought round; `side`: m from the lane's middle it can go, and `gate`: at the painted one; `kilos`: what he pushes alone, and what each hand takes off that */
export const CART = { reach: 1.5, turn: 2, side: 1.9, gate: { s: 43.6, half: 1.5, side: 0.85 }, kilos: 86, hand: 9, wheel: 0.42, back: 0.7 } as const;
export const THINGS = 12;
const around = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
/** the way north along the road there, as a facing */
export const north = (s: number): number => { const a = place(s - 0.5, 0), b = place(s + 0.5, 0); return Math.atan2(b.x - a.x, b.z - a.z); };

export class Cart {
  s: number = WAY.from; q: number = WAY.q; yaw = 0; /** how far its wheels have gone (m) */ rolled = 0; speed = 0; /** what is still on it */ readonly on: boolean[] = Array.from({ length: THINGS }, () => true); readonly pos: Vec = { x: 0, y: ROAD, z: 0 }; readonly vel: Vec = { x: 0, y: 0, z: 0 };
  /** the farthest it has been: how many stages are behind it */ stage = 0;
  constructor() { this.stands(WAY.from, WAY.q); }
  get left(): number { return this.on.filter(Boolean).length; }
  stands(s: number, q: number, yaw = north(s)): void { this.s = s; this.q = q; this.yaw = yaw; this.speed = 0; Object.assign(this.pos, place(s, q)); this.vel.x = this.vel.z = 0; }
  begins(): void { this.on.fill(true); this.stage = 0; this.rolled = 0; this.stands(WAY.from, WAY.q); }
  /** he stands behind its handles there */
  get handles(): Vec { return { x: this.pos.x - Math.sin(this.yaw) * CART.reach, y: this.pos.y, z: this.pos.z - Math.cos(this.yaw) * CART.reach }; }
  /** under his hands: it comes round more slowly than he does, and stays on the road */
  pushed(him: Vec, facing: number, dt: number): void {
    const d = around(facing - this.yaw), yaw = this.yaw + Math.sign(d) * Math.min(Math.abs(d), CART.turn * dt), to = outOf(him.x + Math.sin(yaw) * CART.reach, him.z + Math.cos(yaw) * CART.reach), near = Math.abs(to.s - CART.gate.s) < CART.gate.half;
    const q = clamp(to.q, WAY.q - (near ? CART.gate.side : CART.side), WAY.q + (near ? CART.gate.side + 0.3 : CART.side)); this.goes(to.s, q, dt); this.yaw = Math.atan2(this.pos.x - him.x, this.pos.z - him.z); const n = Math.floor(((this.s - WAY.from) / (WAY.to - WAY.from)) * STAGES + 1e-6); if (n > this.stage) this.stage = Math.min(STAGES, n);
  }
  /** somebody has hold of it and drags it back down */
  dragged(dt: number): void { this.goes(Math.max(WAY.from, this.s - CART.back * dt), this.q, dt); }
  rests(): void { this.vel.x = this.vel.z = this.speed = 0; }
  private goes(s: number, q: number, dt: number): void {
    const { pos, vel } = this, x = pos.x, z = pos.z; Object.assign(pos, place(s, q)); const dx = pos.x - x, dz = pos.z - z, on = dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw); this.s = s; this.q = q; this.rolled += on; if (dt > 0) { vel.x = dx / dt; vel.z = dz / dt; this.speed = Math.hypot(vel.x, vel.z); }
  }
  /** the topmost thing that is still there comes off; its number, or -1 */
  loses(): number { const n = this.on.lastIndexOf(true); if (n >= 0) this.on[n] = false; return n; }
}

const VOICES = ['porter', 'shop', 'tiles', 'bun', 'porter', 'granny'] as const, COATS: readonly RGB[] = [[0.3, 0.12, 0.05], [0.05, 0.17, 0.16], [0.36, 0.25, 0.09], [0.2, 0.06, 0.05], [0.09, 0.2, 0.12], [0.3, 0.2, 0.14]];
/** where each has a hand on it: m to its side and along it */
const HOLDS = [[-0.92, -0.35], [0.92, -0.35], [-0.92, 0.4], [0.92, 0.4], [-0.55, -1.25], [0.55, -1.25]] as const;
/** One of the neighbours. Out of a door, to the cart, along with it; away to the wall while they fight round it, and back. Nobody can hurt them */
export class Neighbour implements Live {
  readonly who: Live['who']; readonly pos: Vec; readonly vel: Vec = { x: 0, y: 0, z: 0 }; facing = 0; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = 0; readonly idle = true; act: Live['act'] = null; job: Live['job'] = null; pose: Live['pose'] = null; holds: Live['holds'] = []; seat?: number; readonly wears: NonNullable<Live['wears']>;
  /** out on the road; has a hand on it */ out = false; hand = false; private to: Vec | null = null; private turns = 0; private after: Live['pose'] = null;
  constructor(readonly n: number) {
    const coat = COATS[n % COATS.length]!; this.who = { id: `west-market/cart/${n}`, role: 'watcher', voice: VOICES[n % VOICES.length]!, seed: 6100 + n * 53, pace: 0, stops: [], walks: [] };
    this.pos = place(WAY.from, -5); this.wears = { coat, trim: coat.map((v) => v * 0.45) as unknown as RGB, legs: [[0.045, 0.045, 0.05], [0.1, 0.075, 0.05], [0.06, 0.07, 0.08]][n % 3] as unknown as RGB };
  }
  /** from the houses beside the cart */
  comes(cart: Cart): void { this.out = true; this.hand = false; this.to = null; Object.assign(this.pos, place(cart.s + 2 + (this.n % 2) * 2.4, -7.4)); this.facing = east(cart.s) * RAD; }
  put(at: Vec, facing: number): void { Object.assign(this.pos, at); this.facing = this.turns = facing; this.to = null; this.vel.x = this.vel.z = 0; }
  stands(at: Vec, facing: number, pose: Live['pose']): void { this.to = { ...at }; this.turns = facing; this.after = pose; this.hand = false; }
  tick(dt: number, cart: Cart, fights: boolean, ends = false): void {
    if (!this.out) return; const { pos, vel } = this, [side, along] = HOLDS[this.n % HOLDS.length]!, s = Math.sin(cart.yaw), c = Math.cos(cart.yaw); let to: Vec, want: number, fast = 2.6;
    if (ends && this.to) { to = this.to; want = this.turns; }
    else if (fights) { to = place(cart.s - 1.2 + this.n * 0.8 + hash2(this.n, 3) * 0.4, -6.6); want = Math.atan2(cart.pos.x - pos.x, cart.pos.z - pos.z); this.hand = false; }
    else { to = { x: cart.pos.x + c * side + s * along, y: cart.pos.y, z: cart.pos.z - s * side + c * along }; want = cart.yaw; fast = Math.max(2.8, cart.speed * 1.7); }
    const dx = to.x - pos.x, dz = to.z - pos.z, d = Math.hypot(dx, dz), step = Math.min(d, fast * dt), x = pos.x, z = pos.z; if (d > 1e-4) { pos.x += (dx / d) * step; pos.z += (dz / d) * step; } pos.y = outOf(pos.x, pos.z).q < -4 ? place(cart.s, -5).y : ROAD + 0.02;
    if (!fights && !ends) this.hand = d < 0.35; vel.x = dt ? (pos.x - x) / dt : 0; vel.z = dt ? (pos.z - z) / dt : 0; const pace = Math.hypot(vel.x, vel.z); if (pace < 0.2) vel.x = vel.z = 0; this.doing = pace > 0.2 ? 'walk' : 'stand';
    const turn = around((pace > 0.4 && !this.hand ? Math.atan2(vel.x, vel.z) : want) - this.facing); this.facing += Math.sign(turn) * Math.min(Math.abs(turn), 6 * dt); this.pose = this.hand ? 'push' : ends && d < 0.1 ? this.after : fights && pace < 0.2 ? 'fold' : null; this.look = fights ? cart.pos : null;
  }
}
