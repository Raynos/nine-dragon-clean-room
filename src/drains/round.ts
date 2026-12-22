// The first look at a fork on a tall screen (row K14). A phone held upright sees a third of what a wide screen does, and at a fork
// neither mouth would be in the picture. So the lens steps back on the way in; and when he stands there it looks to one side and
// to the other, once. It never takes the picture from a thumb, and never turns it under a man who walks.
import type { Vec } from '../core/hook';
import { ROOMS, TOP } from './ground';

/** how far back it steps (1 is as ever), how far it turns to each side at either fork (rad), how long that takes (s) */
export const ROUND = { back: 1.7, turn: [0.24, 0.8], takes: 4.5, waits: 0.35 } as const;

export class Round {
  private at = -1; private t = -1; private still = 0; private readonly seen = new Set<number>();
  /** `boom`: what the arm is to be; `turn`: how far to turn it now (rad) */
  readonly out = { boom: 1, turn: 0 };
  tick(dt: number, p: Readonly<Vec>, speed: number, handsOff: number, tall: boolean): { boom: number; turn: number } {
    const { out } = this, s = ROOMS.start, h = ROOMS.hub, level = Math.abs(p.y - TOP) < 1;
    this.at = !tall || !level ? -1 : p.x > s.x0 && p.x < s.x1 && p.z > -2.5 && p.z < s.z1 ? 0 : p.x > h.x0 && p.x < h.x1 && p.z > h.z0 - 3 && p.z < h.z1 ? 1 : -1;
    out.boom += ((this.at < 0 ? 1 : ROUND.back) - out.boom) * (1 - Math.exp(-2.2 * dt)); out.turn = 0;
    this.still = speed < 0.4 && handsOff > ROUND.waits ? this.still + dt : 0;
    const there = this.at === 0 ? p.z > 1.5 : p.z > h.z0 + 2.5;
    if (this.t < 0) { if (this.at >= 0 && there && this.still > ROUND.waits && !this.seen.has(this.at)) { this.seen.add(this.at); this.t = 0; } return out; }
    // (whoever walks on or turns it himself has it at once, where it is)
    if (this.at < 0 || !this.still) { this.t = -1; return out; }
    const a = ROUND.turn[this.at], way = (t: number): number => a * Math.sin((2 * Math.PI * t) / ROUND.takes), next = Math.min(ROUND.takes, this.t + dt);
    out.turn = way(next) - way(this.t); this.t = next < ROUND.takes ? next : -1;
    return out;
  }
}
