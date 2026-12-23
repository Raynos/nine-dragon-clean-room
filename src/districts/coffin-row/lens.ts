// D8, Coffin Row: the lens in homes of 2.6 m. A room that small has no place for it. So it stands out over the gorge and looks in, as into a doll's house: the wall it looks through is not drawn from outside, and is ground that the
// lens does not keep out of (the homes are platforms, and `riding` lets it through those). The city's own roads and struts still stop it.
import type { SpringCamera } from '../../actors/camera';
import { M } from '../../metrics';
import { clamp } from '../../core/rng';

/** how far it stands off (m), wide and upright; how far the player may turn it from square on, and look down and up (rad); and how fast it comes back when he leaves it alone (1/s) */
export const DOLL = { wide: 4.7, tall: 6, round: 0.75, down: -0.5, up: 0.2, rest: -0.1, /** while something hangs right before the home he is in: from under it, looking up */ low: { down: 0.04, up: 0.3, rest: 0.14 }, after: 1.2, back: 1.4, go: 5 } as const;
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class DollLens {
  /** 0 his own lens, 1 the one that looks in */ k = 0;
  /** `out`: the yaw from which it looks square at the rock */ constructor(private readonly cam: SpringCamera, private readonly out: number) {}
  /** what it asks of the camera's shot; the caller adds it */
  boom(aspect: number): number { const [far, own] = aspect < 1 ? [DOLL.tall, M.boomTall] : [DOLL.wide, M.boomWide]; return 1 + (far / own - 1) * this.k; }
  /** before the camera's own update, once a picture */
  update(dt: number, inside: boolean, low = false): void {
    const { cam } = this; this.k += ((inside ? 1 : 0) - this.k) * (1 - Math.exp(-DOLL.go * dt)); if (!inside && this.k < 0.02) this.k = 0; cam.riding = inside;
    if (!inside) return;
    const off = turn(cam.yaw - this.out), most = clamp(off, -DOLL.round, DOLL.round), left = cam.handsOff > DOLL.after ? 1 - Math.exp(-DOLL.back * dt) : 0;
    cam.ease((most - off) * (1 - Math.exp(-9 * dt)) - most * left);
    const at = low ? DOLL.low : DOLL, pitch = clamp(cam.pitch, at.down, at.up); cam.pitch += (pitch - cam.pitch) * (1 - Math.exp(-9 * dt)) + (at.rest - pitch) * left;
  }
}
