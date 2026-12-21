// The Courier, looked at: while the character screen is open the world waits, and they stand where they are, turned to
// the player, in what they wear. It is the game's own picture seen through a window in the screen, so whatever is bought
// or lit is on them here too, and nothing is drawn twice.
import type { Vec } from '../core/hook';
import type { Physics } from '../core/physics';
import { TAU } from '../core/rng';
import type { SceneLens } from '../scene/player';

/** hat and all (m) */
const TALL = 2.05;
/** what of the window's height they fill */
const FILL = 0.84;
/** half the lens, where there is room to step back that far (radians); the furthest and the nearest it stands (m) */
const HALF = 0.3, FAR = 6.5, NEAR = 2.6;
/** they look a little past the player */
const ASKEW = 0.32;

/** where in the page the window is (CSS pixels) */
export interface Pane { left: number; top: number; width: number; height: number }

export class Portrait {
  /** null: nobody looks */
  pane: (() => Pane) | null = null;
  /** the player turns them round (radians) */
  turn = 0;
  /** where they stand: on the floor, also when the screen was opened in the middle of a jump */
  readonly feet: Vec = { x: 0, y: 0, z: 0 };
  private round = 0;
  private room = FAR;

  open(pane: () => Pane, feet: Vec, facing: number, grounded: boolean, sun: Vec, phys: Physics): void {
    this.pane = pane; this.turn = 0;
    const down = grounded ? null : phys.cast(feet.x, feet.y + 0.5, feet.z, 0, -1, 0, 60);
    Object.assign(this.feet, feet, down ? { y: feet.y + 0.5 - down.t } : {});
    // from where: there is room, the sun is on their face, there is something to see behind them, and they need not turn far
    const { x, y, z } = this.feet, flat = Math.hypot(sun.x, sun.z) || 1;
    const clear = (a: number, up: number, most: number): number => phys.cast(x, y + up, z, Math.sin(a), 0, Math.cos(a), most)?.t ?? most;
    let best = -Infinity;
    for (let n = 0; n < 24; n++) {
      const a = facing + (n / 24) * TAU, room = Math.min(...[-0.12, 0, 0.12].flatMap((o) => [0.9, 1.7].map((up) => clear(a + o, up, FAR + 0.4)))) - 0.4;
      const lit = (Math.sin(a) * sun.x + Math.cos(a) * sun.z) / flat, behind = clear(a + Math.PI, 1.4, 24) / 24;
      const score = 2 * Math.min(1, room / 4.5) + 0.6 * lit + 0.5 * behind + 0.25 * Math.cos(a - facing);
      if (score > best) { best = score; this.round = a; this.room = Math.max(1.2, room); }
    }
  }
  close(): void { this.pane = null; }
  get facing(): number { return this.round + ASKEW + this.turn; }

  /** `w`, `h`: the page's size */
  lens(w: number, h: number): SceneLens {
    const p = this.pane!(), high = (TALL * h) / (FILL * Math.max(60, p.height)), wide = Math.max(high, (1.5 * h) / Math.max(60, p.width));
    const off = Math.max(1.2, Math.min(this.room, Math.max(NEAR, wide / 2 / Math.tan(HALF)))), half = Math.min(0.9, Math.atan(wide / 2 / off)), t = Math.tan(half);
    const nx = ((p.left + p.width / 2) / w) * 2 - 1, ny = 1 - ((p.top + p.height / 2) / h) * 2, a = this.round, mid = this.feet.y + TALL / 2;
    return {
      eye: { x: this.feet.x + Math.sin(a) * off, y: mid + 0.1, z: this.feet.z + Math.cos(a) * off },
      look: { yaw: a + Math.atan((nx * t * w) / h), pitch: -Math.atan(0.1 / off) - Math.atan(ny * t) },
      roll: 0, fov: (2 * half * 180) / Math.PI, heroShown: true,
    };
  }
}
