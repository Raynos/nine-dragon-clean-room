// The lens in a room of 3 by 4 m. It stays inside: as far behind him as there is room, up to the wall or the ceiling. Only when he has his back to a wall there
// is too little for that; then it goes through, for nothing holds it (the walls are a platform, and `riding` lets it), and that wall is not drawn (shell.ts).
import type { SpringCamera } from '../../actors/camera';
import { M } from '../../metrics';
import { clamp } from '../../core/rng';
import { into, type RoomCard } from './card';
import type { Vec } from '../../core/hook';

/** m from him, wide and upright, and never less than `least`; m it keeps off a wall; m higher than in the street; how far he may look down and up, and how when he comes in (rad); how fast it comes back from there (1/s) */
export const IN = { wide: 2.9, tall: 3.6, least: 1.7, off: 0.22, rise: 0.12, down: -0.62, up: 0.12, first: -0.2, back: 6 } as const;
/** m from a place in the room that way (a unit vector in the city's metres) to a wall or the ceiling, less what the lens keeps off it */
export function freeTo(c: RoomCard, from: Vec, way: Vec): number {
  const p = into(c, from), q = into(c, { x: from.x + way.x, y: from.y + way.y, z: from.z + way.z }), [w, d, h] = c.size, to = (at: number, by: number, lo: number, hi: number): number => (by > 1e-4 ? (hi - IN.off - at) / by : by < -1e-4 ? (lo + IN.off - at) / by : Infinity);
  return Math.max(0, Math.min(to(p.x, q.x - p.x, -w / 2, w / 2), to(p.y, q.y - p.y, 0, h), to(p.z, q.z - p.z, -d / 2, d / 2)));
}
export class RoomLens {
  private on = false; private far: number = IN.wide; private readonly says = { boom: 1, rise: IN.rise };
  constructor(private readonly cam: SpringCamera) {}
  /** what it asks for in each picture (Running.shot) */
  shot(aspect: number): { readonly boom: number; readonly rise: number } { this.says.boom = Math.min(this.far, aspect < 1 ? IN.tall : IN.wide) / (aspect < 1 ? M.boomTall : M.boomWide); return this.says; }
  /** once a tick */
  update(dt: number, inside: { card: RoomCard; him: Vec } | null): void {
    const { cam } = this; if (!inside) { if (this.on) { this.on = false; cam.riding = false; } return; }
    if (!this.on) { cam.pitch = IN.first; this.far = IN.least; } this.on = true; cam.riding = true;
    const { card, him } = inside, flat = Math.cos(cam.pitch), free = freeTo(card, { x: him.x, y: him.y + 1.6, z: him.z }, { x: Math.sin(cam.yaw) * flat, y: -Math.sin(cam.pitch), z: Math.cos(cam.yaw) * flat }) / /* (looking down it is let out by so much) */ (1 + clamp(-cam.pitch, 0, 1) * 0.28); this.far += (Math.max(IN.least, Math.min(IN.tall, free)) - this.far) * (1 - Math.exp(-9 * dt));
    const pitch = clamp(cam.pitch, IN.down, IN.up); cam.pitch += (pitch - cam.pitch) * (1 - Math.exp(-IN.back * dt));
  }
}
