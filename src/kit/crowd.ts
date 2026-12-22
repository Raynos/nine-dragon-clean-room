// Plain bodies for the kit's rooms and whoever needs a line of people who walk, stand or fall (src/foes/plain): four draws for
// all of them, and four for their shadows, however many.
import { Body, type Dress } from '../foes/plain/body';
import { figure, type Figure } from '../foes/plain/figure';
import { Pool } from '../foes/plain/pool';

export interface One { x: number; y: number; z: number; facing: number; stance?: string; reel?: number; lie?: number; blow?: { id: string; u: number } | null; hidden?: boolean }

export class Crowd {
  private readonly pool = new Pool();
  private readonly bodies: { f: Figure; x: number; z: number }[] = [];
  get group() { return this.pool.group; }
  /** `who[i]` is one id of src/foes/plain (dress.ts), or a list to go round in, of ids and of dresses of the room's own */
  constructor(private readonly who: string | readonly (string | Dress)[]) {}
  private one(i: number): Figure { const w = typeof this.who === 'string' ? this.who : this.who[i % this.who.length]; return typeof w === 'string' ? figure(w) : new Body(w); }
  draw(all: readonly One[], dt: number): void {
    this.pool.begin();
    all.forEach((o, i) => {
      let b = this.bodies[i];
      if (!b) this.bodies[i] = b = { f: this.one(i), x: o.x, z: o.z };
      const vx = dt > 0 ? (o.x - b.x) / dt : 0, vz = dt > 0 ? (o.z - b.z) / dt : 0, s = Math.sin(o.facing), c = Math.cos(o.facing), far = Math.hypot(vx, vz) > 14;
      b.x = o.x; b.z = o.z;
      if (o.hidden) return;
      b.f.draw({ x: o.x, y: o.y, z: o.z, facing: o.facing, ahead: far ? 0 : vx * s + vz * c, aside: far ? 0 : vx * c - vz * s, grounded: true, stance: o.stance ?? 'ready', blow: o.blow ?? null, reel: o.reel ?? 0, lie: o.lie ?? 0, spent: false }, dt, this.pool);
    });
    this.pool.end();
  }
}
