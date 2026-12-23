// Eleven red lights behind him (M13, 7): one of them carries a lamp and looks for him, the others shoot at what the lamp has found. The rules only, without a
// picture: the lamp comes after him, and once it has been on him for a second a line is drawn to where he will be; a moment later they fire down it. Whoever has
// turned off the line by then, or is under a bridge, isn't hit, and the lamp has to look for him again.
import type { Vec } from '../../core/hook';

/** `calm`: they only follow at first (s). `light`: how fast the lamp comes in the air and on the ground (m/s: he is faster than it on foot), how wide it is (m), how long it needs (s).
 * `line`: from the line to the shots (s), and how far from it is a miss (m). `cost`: of his health. `rest`: until it looks again (s) */
export const HUNT = { reds: 11, calm: 3.4, light: { air: 13.2, foot: 4.3, wide: 2.6, sure: 0.8 }, line: 0.95, off: 2.4, cost: 0.16, rest: 0.9, behind: 15 } as const;
export interface Prey { pos: Vec; vel: Vec; /** on his feet */ grounded: boolean; /** under a bridge: nobody sees him from above */ under: boolean }
export type Heard = 'found' | 'hit' | 'missed' | 'lost';
export class Hunt {
  t = 0; /** 0 to 1: how sure the lamp is */ hot = 0; /** the middle of its light, or null while it rests */ spot: Vec | null = null; /** where they are going to shoot, and in how long */ aim: { at: Vec; left: number } | null = null; hits = 0; misses = 0; private rests: number = HUNT.calm;
  constructor(private readonly on: (what: Heard) => void = () => {}) {}
  /** they have lost him: a new landing, or a new beginning */
  loses(rest: number = HUNT.rest): void { this.spot = null; this.aim = null; this.hot = 0; this.rests = Math.max(this.rests, rest); }
  /** gives back how much of his health this tick cost him */
  tick(dt: number, h: Prey): number {
    this.t += dt; const { light } = HUNT;
    if (h.under && (this.spot || this.aim)) { if (this.aim) this.misses++; this.loses(); this.on('lost'); return 0; }
    if (this.aim) {
      if ((this.aim.left -= dt) > 0) return 0; const { at } = this.aim, hit = Math.hypot(at.x - h.pos.x, at.y - h.pos.y, at.z - h.pos.z) < HUNT.off; if (hit) this.hits++; else this.misses++; this.loses(); this.on(hit ? 'hit' : 'missed'); return hit ? HUNT.cost : 0;
    }
    if (this.rests > 0) { this.rests -= dt; return 0; }
    // (it begins behind him, and comes along the way that he goes)
    if (!this.spot) { const v = Math.hypot(h.vel.x, h.vel.z) || 1; this.spot = { x: h.pos.x - (h.vel.x / v) * 7, y: h.pos.y, z: h.pos.z - (h.vel.z / v) * 7 }; if (v === 1) this.spot.z += 7; }
    const s = this.spot, x = h.pos.x - s.x, z = h.pos.z - s.z, d = Math.hypot(x, z), step = Math.min(d, (h.grounded ? light.foot : light.air) * dt); if (d > 1e-3) { s.x += (x / d) * step; s.z += (z / d) * step; } s.y = h.pos.y;
    this.hot = Math.max(0, Math.min(1, this.hot + (d < light.wide ? dt / light.sure : -dt / 0.6)));
    if (this.hot >= 1) { const k = HUNT.line; this.aim = { left: k, at: { x: h.pos.x + h.vel.x * k, y: h.pos.y + (h.grounded ? 0 : h.vel.y * k), z: h.pos.z + h.vel.z * k } }; this.on('found'); }
    return 0;
  }
}
