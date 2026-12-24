// The coffin (M8): four people, 120 kilos, and Ren Tao has the front left corner.
//
//   const coffin = new Coffin(place, at, yaw);   then once a tick, before the hero's own tick: coffin.tick(hero, c, look)
//
// He steers. The front goes where he takes it and the back end follows as a cart's does, so a corner wants a wide turn: cut
// it, and the box knocks on the wall. Under a beam he has to let it down (hold `interact`), and the others with him. When one
// of the others slips there is no word on the screen: the whole weight leans on to his corner, he plants (`parry`) and holds.
// If he doesn't, his corner touches the ground. Then the singing stops, they get it up, and go on. Nobody fails a funeral:
// the mission may ask how often it was down.
import type { Controls, Look, MoveAction } from '../actors/mover';
import type { Vec } from '../core/hook';
import type { Place } from '../core/place';
import { clamp, lerp } from '../core/rng';
import { M } from '../metrics';
import type { Carrier } from './carry';
import { K } from './numbers';

export type CoffinEvent = { type: 'knock'; hard: number } | { type: 'slip'; who: number } | { type: 'planted' } | { type: 'steady' } | { type: 'down'; why: 'knock' | 'slip' | 'beam' } | { type: 'up' } | { type: 'lift' } | { type: 'step' };
/** the four, and what each does now. 0 front left (Tao), 1 front right, 2 back left, 3 back right */
export interface Bearer { at: Vec; facing: number; low: number; brace: number; heavy: number; pace: number }

/** the camera for it: high enough to see his own corner, the lid and the lane ahead over the two behind him */
export const COFFIN_SHOT = { rise: 0.75, tilt: -0.25, boom: 1.05, side: -0.75 };

const DT = M.tick;
const damp = (a: number, b: number, r: number) => a + (b - a) * (1 - Math.exp(-r * DT));
const turnTo = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class Coffin {
  /** the middle of the front end, on the ground, and the way it goes: forward is (sin, cos) */
  x: number; z: number; yaw: number;
  speed = 0; private side = 0;
  /** 0 on the shoulder, 1 let down to the hip */
  low = 0;
  /** m that they still go stooped after a beam has knocked it down: they know now that it is there */ private stoop = 0;
  /** the slip: seconds since the foot went, and who; null: nobody */
  slip: { t: number; who: number; planted: number; held: number } | null = null;
  /** seconds until it is up again */
  downT = 0;
  downs = 0; knocks = 0;
  /** how much it leans on to his corner, 0 to 1 */
  lean = 0;
  /** they stand still by themselves: a scene has them, or the last lift */
  wait = false;
  onEvent: ((e: CoffinEvent) => void) | null = null;
  readonly bearers: Bearer[] = [0, 1, 2, 3].map(() => ({ at: { x: 0, y: 0, z: 0 }, facing: 0, low: 0, brace: 0, heavy: 0.32, pace: 0 }));
  private sinceKnock = 9;
  private readonly heights = [0, 0, 0, 0];
  constructor(private readonly place: Place, at: Vec, yaw: number) {
    this.x = at.x; this.z = at.z; this.yaw = yaw;
    for (let i = 0; i < 4; i++) this.heights[i] = at.y;
    this.stand(1);
  }
  /** how high its foot is over the ground they stand on */
  get high(): number { return lerp(K.coffinHigh, K.coffinLow, this.low) - (this.downT > 0 ? K.coffinLow * 0.0 : 0); }
  /** where the box is: its middle, its turn, how it leans along and across. For the drawing */
  get box(): { x: number; y: number; z: number; yaw: number; along: number; across: number } {
    const h = this.heights, f = (h[0] + h[1]) / 2, b = (h[2] + h[3]) / 2, s = Math.sin(this.yaw), c = Math.cos(this.yaw), L = K.coffinLong;
    // his corner sinks when the weight is on it, all the way when it is down
    const sink = this.downT > 0 ? Math.min(1, this.downT * 3, (K.coffinUp - this.downT) * 8 + 0.3) * this.high * 0.82 : this.lean * 0.2;
    return { x: this.x - s * L / 2, y: (f + b) / 2 + this.high + K.coffinTall / 2 - sink / 2, z: this.z - c * L / 2, yaw: this.yaw, along: Math.atan2(f - b - sink / 2, L), across: Math.atan2(sink / 2 + (h[1] - h[0] + h[3] - h[2]) / 2, K.coffinWide) };
  }
  /** Somebody's foot goes. No word is shown */
  slipNow(who = 3): void { if (!this.slip && this.downT <= 0) { this.slip = { t: 0, who, planted: -1, held: 0 }; this.onEvent?.({ type: 'slip', who }); } }
  /** his corner touches the ground */
  private drop(why: 'knock' | 'slip' | 'beam'): void {
    if (why === 'beam') this.stoop = 1.5; this.slip = null; this.downT = K.coffinUp; this.downs++; this.speed = this.side = 0;
    this.onEvent?.({ type: 'down', why });
  }

  tick(hero: Carrier, c: Controls & { isHeld(a: MoveAction | 'interact'): boolean }, look: Look): void {
    this.sinceKnock += DT;
    const L = K.coffinLong, s0 = Math.sin(this.yaw), c0 = Math.cos(this.yaw);
    // the stick, in the world
    const sy = Math.sin(look.yaw), cy = Math.cos(look.yaw), wx = -sy * c.move.y + cy * c.move.x, wz = -cy * c.move.y - sy * c.move.x;
    let ahead = clamp(wx * s0 + wz * c0, -0.45, 1), across = clamp(wx * c0 - wz * s0, -1, 1);
    let let_ = c.isHeld('interact') ? 1 : 0;
    const still = this.wait || this.downT > 0 || !!this.slip;
    if (still) ahead = across = 0;
    if (this.downT > 0) { this.downT -= DT; let_ = 1; if (this.downT <= 0) { this.downT = 0; this.onEvent?.({ type: 'up' }); } }
    if (this.slip) this.tickSlip(c); else this.lean = damp(this.lean, 0, 6);
    // up again only where there is room for it
    if (this.stoop > 0) let_ = 1; if (!let_ && this.low > 0.02 && this.roofOver(K.coffinHigh)) let_ = 1;
    this.low = damp(this.low, let_, 5);

    this.speed += clamp(ahead * K.coffinPace * (1 - 0.35 * this.low) - this.speed, -K.coffinStart * 1.6 * DT, K.coffinStart * DT);
    this.side += clamp(across * K.coffinSide - this.side, -2.2 * DT, 2.2 * DT);
    // the front goes where he takes it; the back end comes after it
    let nx = this.x + (s0 * this.speed + c0 * this.side) * DT, nz = this.z + (c0 * this.speed - s0 * this.side) * DT;
    const bx = this.x - s0 * L, bz = this.z - c0 * L, back = this.speed < 0 ? this.speed : 0;
    let yaw = Math.atan2(nx - bx - s0 * back * DT, nz - bz - c0 * back * DT);
    const hit = this.blocked(nx, nz, yaw);
    if (hit) {
      const hard = Math.hypot(this.speed, this.side) / K.coffinPace;
      // along the wall if it can: only its side way, only ahead, or ahead and a little off it
      // its long side against a corner: the two at the back step aside with it, or whoever cut the turn and pushed on stood there for good
      const aside = hit === 'side' && ahead > 0.1 ? [0.35, -0.35].find((o) => { const a = Math.max(0.25, this.speed * 0.6), x = this.x + (s0 * a + c0 * o) * DT, z = this.z + (c0 * a - s0 * o) * DT; if (this.blocked(x, z, this.yaw)) return false; nx = x; nz = z; yaw = this.yaw; return true; }) : undefined;
      const slide = aside !== undefined || [[0, this.side], [this.speed * 0.6, 0], [this.speed * 0.6, 0.2], [this.speed * 0.6, -0.2]].find(([a, o]) => {
        const x = this.x + (s0 * a + c0 * o) * DT, z = this.z + (c0 * a - s0 * o) * DT, y = Math.atan2(x - bx, z - bz);
        if (Math.abs(a) + Math.abs(o) < 0.03 || this.blocked(x, z, y)) return false;
        nx = x; nz = z; yaw = y; return true;
      });
      if (!slide) { nx = this.x; nz = this.z; yaw = this.yaw; this.speed *= 0.2; this.side *= 0.2; }
      if (hard > 0.3 && this.sinceKnock > 1.1) {
        this.sinceKnock = 0; this.knocks++; this.onEvent?.({ type: 'knock', hard });
        // a beam in its way at full pace: it goes off his shoulder
        if (hit === 'over' && hard > 0.75) return this.drop('beam');
      }
    }
    const moved = Math.hypot(nx - this.x, nz - this.z) / DT;
    this.x = nx; this.z = nz; this.yaw = yaw; this.stoop = Math.max(0, this.stoop - moved * DT);
    this.stand(0);
    hero.rooted = true;
    const me = this.bearers[0];
    hero.carry({ ...me.at }, turnTo(hero.facing, me.facing));
    hero.vel.x = Math.sin(this.yaw) * moved * Math.sign(this.speed || 1); hero.vel.z = Math.cos(this.yaw) * moved * Math.sign(this.speed || 1); hero.vel.y = 0;
    const slipT = this.slip ? clamp(this.slip.t / K.coffinSlip, 0, 1) : 0;
    this.bearers.forEach((b, i) => {
      b.pace = moved * Math.sign(this.speed || 1); b.low = this.low;
      b.brace = damp(b.brace, this.downT > 0 ? 0.7 : i === 0 ? (this.slip && this.slip.planted >= 0 ? 1 : slipT * 0.45) : this.slip?.who === i ? 0.8 : 0, 14);
      b.heavy = damp(b.heavy, i === 0 ? 0.35 + 0.65 * this.lean : this.slip ? 0.15 : 0.35, 8);
    });
  }
  private tickSlip(c: Controls): void {
    const s = this.slip!;
    s.t += DT;
    this.lean = damp(this.lean, s.planted >= 0 ? 0.55 + 0.05 * Math.sin(s.t * 23) : 0.25 + 0.75 * clamp(s.t / K.coffinSlip, 0, 1), 10);
    // (a hand already on the button from before is no plant: he has to feel it come)
    if (s.planted < 0 && c.consume('parry' as MoveAction) && s.t > 0.08) { s.planted = s.t; this.onEvent?.({ type: 'planted' }); }
    if (s.planted >= 0) {
      if (!c.isHeld('parry' as MoveAction)) return this.drop('slip');
      s.held += DT;
      if (s.held >= K.coffinHold) { this.slip = null; this.onEvent?.({ type: 'steady' }); }
    } else if (s.t >= K.coffinSlip) this.drop('slip');
  }
  /** the four on the ground, each at a corner */
  private stand(first: number): void {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), L = K.coffinLong, W = K.coffinWide / 2 + 0.13;
    this.bearers.forEach((b, i) => {
      // (left of the way it goes is (cos, -sin))
      const back = i > 1 ? L - 0.25 : 0.25, out = i % 2 ? -W : W, x = this.x - s * back + c * out, z = this.z - c * back - s * out;
      const f = this.place.phys.cast(x, this.heights[i] + 0.9, z, 0, -1, 0, 2.6), y = f && f.ny > 0.6 ? this.heights[i] + 0.9 - f.t : this.heights[i];
      if (!first && Math.abs(y - this.heights[i]) > 0.09 && i === 0) this.onEvent?.({ type: 'step' });
      this.heights[i] = first ? y : damp(this.heights[i], y, 16);
      b.at.x = x; b.at.y = this.heights[i]; b.at.z = z; b.facing = this.yaw;
    });
  }
  /** the box and the four against the walls ('side'), or a beam against its lid ('over') */
  private blocked(x: number, z: number, yaw: number): 'side' | 'over' | null {
    const s = Math.sin(yaw), c = Math.cos(yaw), L = K.coffinLong, W = K.coffinWide / 2, phys = this.place.phys, h = this.heights;
    const front = (h[0] + h[1]) / 2, rear = (h[2] + h[3]) / 2;
    for (const [out, drop, kind] of [[W + 0.3, 0.9, 'side'], [-W - 0.3, 0.9, 'side'], [0, this.high + K.coffinTall - 0.06, 'over'], [W, this.high + K.coffinTall - 0.06, 'over'], [-W, this.high + K.coffinTall - 0.06, 'over']] as const) {
      const ax = x + s * 0.12 + c * out, az = z + c * 0.12 - s * out, bx = x - s * (L + 0.12) + c * out, bz = z - c * (L + 0.12) - s * out;
      const d = Math.hypot(bx - ax, rear - front, bz - az), t = phys.cast(ax, front + drop, az, (bx - ax) / d, (rear - front) / d, (bz - az) / d, d);
      const u = phys.cast(bx, rear + drop, bz, (ax - bx) / d, (front - rear) / d, (az - bz) / d, d);
      if (t || u) return kind;
    }
    for (const [at, y] of [[0.14, front], [-L - 0.14, rear]] as const) {
      const ax = x + s * at + c * (W + 0.3), az = z + c * at - s * (W + 0.3), w = 2 * W + 0.6;
      if (phys.cast(ax, y + 0.9, az, -c, 0, s, w)) return 'side';
      if (phys.cast(ax, y + this.high + K.coffinTall - 0.06, az, -c, 0, s, w)) return 'over';
    }
    return null;
  }
  private roofOver(high: number): boolean {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), L = K.coffinLong, h = this.heights;
    /* (closer together than any beam is thick: one between two looks knocked it down) */ const n = Math.ceil((L + 0.3) / 0.15); for (let i = 0; i <= n; i++) { const b = (i / n) * (L + 0.3) - 0.15, y = lerp((h[0] + h[1]) / 2, (h[2] + h[3]) / 2, i / n); if (this.place.phys.cast(this.x - s * b, y + 0.9, this.z - c * b, 0, 1, 0, high + K.coffinTall - 0.82)) return true; }
    return false;
  }
}
