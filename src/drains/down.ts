// The first twenty-eight come down the shaft (row K14): twenty-four on the rungs in one string, hand over hand,
// and four in slings beside them. Rules and poses; src/crowd draws the bodies. For about four seconds all of them hang there.
import { Vector3 } from 'three/webgpu';
import { Rng } from '../core/rng';
import type { Vec } from '../core/hook';
import type { Bend } from '../crowd/poses';
import type { Live } from '../crowd/view';
import type { StreetVoiceId } from '../town/lines';
import { BOTTOM, DOOR, RUNGS, SHAFT, TOP } from './ground';

export const DOWN = {
  rungs: 24, slings: 4,
  /** m/s on the rungs and in the slings, and metres from one to the next */
  pace: 0.8, gap: 1.6,
  /** when the slings start (s), and seconds to turn round and step over the edge */
  slings_at: 20, over: 1.6,
  walk: 1.15,
} as const;
/** the middle of a body on the rungs is so far off the wall; a rung every so often (m) */
const OFF = 0.42, RUNG = 0.3, HOLD = RUNG * 2;
export const SLINGS: readonly { x: number; z: number }[] = [{ x: 46.8, z: 47 }, { x: 46.8, z: 54 }, { x: 49.6, z: 47.6 }, { x: 49.6, z: 53.4 }];
/** the ropes of the slings come over a beam up here */
export const BEAM = TOP + 6;
const VOICES: readonly StreetVoiceId[] = ['porter', 'shop', 'granny', 'tiles', 'bun', 'skewer'];

const to = new Vector3(), bend = new Vector3();
const ease = (v: number): number => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };
/** A limb's hold: fixed to its rung while he goes down past it, and let go for the next one below. Height over his feet */
function hold(y: number, middle: number, half: number): { up: number; free: number } {
  const g = 1 - (((((y + middle) / HOLD + half) % 1) + 1) % 1), k = (g - 0.72) / 0.28;
  return k <= 0 ? { up: middle + (g - 0.5) * HOLD, free: 0 } : { up: middle + (0.22 - ease(k) * 0.72) * HOLD, free: Math.sin(Math.PI * k) };
}
/** Down a ladder, facing it, by his own height and not by the clock: the hands stay where the rungs are. */
export const climbing = (height: () => number, on: () => number): Bend => (d) => {
  const k = on(); if (k <= 0) return;
  const { rig } = d, y = height(), s = rig.m.H / 1.7;
  d.hips.z += (0.02 - 0.05) * k; d.hips.y -= 0.05 * s * k; d.solve();
  for (const side of ['L', 'R'] as const) {
    const x = side === 'L' ? 1 : -1, half = side === 'L' ? 0 : 0.5, h = hold(y, 1.42 * s, half), f = hold(y, 0.34 * s, half + 0.5);
    d.reach('arm' + side, 'fore' + side, 'hand' + side, to.set(0.19 * x, h.up, OFF - 0.05 - 0.1 * h.free), bend.set(0.7 * x, -1, -0.4)); d.solve();
    d.reach('thigh' + side, 'shin' + side, 'foot' + side, to.set(0.12 * x, f.up, OFF - 0.17 - 0.1 * f.free), bend.set(0.35 * x, 0.3, 1)); d.solve();
    d.aim('foot' + side, 'toe' + side, 0.03 * x, -0.12, 1); d.solve();
  }
};

type Phase = 'waits' | 'over' | 'hangs' | 'walks' | 'through';
class Comer implements Live {
  readonly who: Live['who']; readonly pos: Vec; readonly vel: Vec = { x: 0, y: 0, z: 0 }; facing = Math.PI / 2; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = 0; readonly idle = true; act: Live['act'] = null;
  job: Live['job'] = null; seat?: number; pose: Bend | null; phase: Phase = 'waits';
  /** 0 to 1: how much of the climber's pose is on */
  grip = 0; t = 0; private leg = 0;
  constructor(readonly n: number, readonly sling: { x: number; z: number } | null, rng: Rng) {
    this.who = { id: `drain-${n}`, role: 'stroller', voice: VOICES[n % VOICES.length], seed: 900 + n * 13, pace: 1, stops: [], walks: [] };
    this.pos = sling ? { x: sling.x, y: TOP + 2, z: sling.z } : { x: SHAFT.x0 - 1 - n * 0.85, y: TOP, z: RUNGS.z + rng.range(-0.12, 0.12) };
    if (sling) { this.job = 'sit'; this.seat = 0.46; this.facing = sling.z > RUNGS.z ? Math.PI : 0; }
    this.pose = sling ? null : climbing(() => this.pos.y, () => this.grip);
  }
  get hangs(): boolean { return this.phase === 'hangs' || this.phase === 'over'; }
  /** `ahead`: seconds until his turn */
  tick(dt: number, ahead: number): void {
    const { pos, vel, sling } = this; vel.x = vel.z = 0;
    if (this.phase === 'waits') {
      if (!sling) { const x = SHAFT.x0 - 0.55 - Math.max(0, ahead) * (0.85 * DOWN.pace) / DOWN.gap, d = x - pos.x; pos.x = x; vel.x = d / dt; }
      if (ahead > 0) return; this.phase = sling ? 'hangs' : 'over'; this.t = 0;
    }
    if (this.phase === 'over') {
      // he turns his back to the drop, and goes over the edge
      this.t += dt; const k = this.t / DOWN.over, turn = ease(k * 2), out = ease((k - 0.3) / 0.7);
      this.facing = Math.PI / 2 + Math.PI * turn; pos.x = SHAFT.x0 - 0.55 + (0.55 + OFF) * out; pos.y = TOP - DOWN.pace * DOWN.over * out * out; pos.z += (RUNGS.z - pos.z) * out; this.grip = ease((k - 0.45) / 0.45);
      if (k >= 1) { this.phase = 'hangs'; this.facing = -Math.PI / 2; this.grip = 1; pos.x = SHAFT.x0 + OFF; pos.z = RUNGS.z; }
      return;
    }
    if (this.phase === 'hangs') {
      pos.y -= DOWN.pace * dt; if (pos.y > BOTTOM + (sling ? 0 : 0.3)) return;
      pos.y = BOTTOM; this.job = null; this.phase = 'walks'; this.leg = 0;
    }
    if (this.phase === 'walks') {
      // off the rungs to the side, round the water, and out to the iron door
      const way = sling ? [{ x: SHAFT.x1 - 0.8, z: RUNGS.z }, DOOR] : [{ x: SHAFT.x0 + 0.8, z: 47.7 }, { x: 46.6, z: 47.7 }, { x: SHAFT.x1 - 0.8, z: RUNGS.z }, DOOR], g = way[this.leg], dx = g.x - pos.x, dz = g.z - pos.z, far = Math.hypot(dx, dz);
      this.grip = Math.max(0, this.grip - dt * 2.5);
      if (far < 0.1) { if (++this.leg === way.length) this.phase = 'through'; return; }
      vel.x = (dx / far) * DOWN.walk; vel.z = (dz / far) * DOWN.walk; pos.x += vel.x * dt; pos.z += vel.z * dt; this.facing = Math.atan2(vel.x, vel.z);
    }
  }
}

export class Descent {
  readonly people: readonly Comer[]; t = -1;
  constructor(seed = 'first down') {
    const rng = new Rng(seed);
    this.people = [...Array.from({ length: DOWN.rungs }, (_, n) => new Comer(n, null, rng)), ...SLINGS.map((s, i) => new Comer(DOWN.rungs + i, s, rng))];
  }
  get running(): boolean { return this.t >= 0; }
  start(): void { if (!this.running) this.t = 0; }
  tick(dt: number): void {
    if (!this.running) return; this.t += dt;
    for (const c of this.people) c.tick(dt, (c.sling ? DOWN.slings_at + (c.n - DOWN.rungs) * 0.8 : c.n * DOWN.gap / DOWN.pace) - this.t);
  }
  /** on a rung or in a sling now; and behind the iron door */
  get hanging(): number { return this.people.filter((c) => c.hangs).length; }
  get through(): number { return this.people.filter((c) => c.phase === 'through').length; }
  /** who is to be drawn */
  *shown(): Generator<Live> { if (this.running) for (const c of this.people) if (c.phase !== 'through' && !(c.sling && c.phase === 'waits')) yield c; }
}
