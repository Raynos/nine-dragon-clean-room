// The lens in a room of 3 by 4 m. It goes through the room's walls (they are a platform, and `riding` lets it), and the wall it stands behind is not drawn
// (shell.ts). So he can turn it all the way round, as in the street. It only comes nearer than there, and doesn't sink under the floor or over the ceiling.
import type { SpringCamera } from '../../actors/camera';
import { M } from '../../metrics';
import { clamp } from '../../core/rng';

/** m from him, wide and upright; how far he may look down and up (rad); how fast it comes back from there (1/s) */
export const IN = { wide: 3.4, tall: 4.4, down: -0.62, up: 0.12, back: 6 } as const;
const SHOTS = { wide: { boom: IN.wide / M.boomWide }, tall: { boom: IN.tall / M.boomTall } } as const;
export class RoomLens {
  private on = false;
  constructor(private readonly cam: SpringCamera) {}
  /** what it asks for in each picture (Running.shot) */
  shot(aspect: number): { readonly boom: number } { return aspect < 1 ? SHOTS.tall : SHOTS.wide; }
  /** once a tick */
  update(dt: number, inside: boolean): void {
    const { cam } = this; if (!inside) { if (this.on) { this.on = false; cam.riding = false; } return; }
    this.on = true; cam.riding = true; const pitch = clamp(cam.pitch, IN.down, IN.up); cam.pitch += (pitch - cam.pitch) * (1 - Math.exp(-IN.back * dt));
  }
}
