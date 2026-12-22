// The lens of a lesson: beside the two of them, he on the left and whoever it is on the right, and the blow between them. It
// stands still while a blow lasts, or the stick would turn under his thumb, and comes round between blows. He may turn it
// away at any time; it comes back when he has let go for a while. Where there is no room beside them, as in the alley, it
// says so, and the fight's own framing has the picture. (The way of it is src/kit/bout-page.ts's.)
import type { SpringCamera } from '../../actors/camera';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import { angDiff, clamp } from '../../core/rng';
import type { Foe } from '../../foes/foe';

export const SIDE = {
  /** how far round from behind him (rad): a little less than square, so that he is the nearer */ round: 1.45,
  /** it comes round when it is so far off (rad), at this rate (a second) */ off: 0.35, rate: 2.2,
  /** he has the lens for so long after he let go of it (s) */ his: 0.8,
  /** there must be so much room beside them (m) */ room: 3.4,
  shot: { tilt: -0.02, rise: -0.15, side: 0 },
} as const;

export class Side {
  /** where the lens hangs: between the two */
  readonly at: Vec = { x: 0, y: 0, z: 0 };
  private want: number | null = null; private snap = true;
  constructor(private readonly cam: SpringCamera, private readonly fight: Fight) {}
  /** somewhere else, and at once */
  placed(): void { this.snap = true; this.want = null; }
  /** once a picture, before the camera's own. False: there is no room for it here */
  update(dt: number, feet: Vec, aspect: number, foe: Foe | null, busy: boolean, o: { /** more of them than one: farther off, and from higher up */ crowd?: boolean; /** he steps round somebody: it goes with him, and at once */ round?: boolean } = {}): boolean {
    const { cam, fight, at } = this, d = foe ? Math.hypot(foe.pos.x - feet.x, foe.pos.y - feet.y, foe.pos.z - feet.z) : 0;
    const k = this.snap ? 1 : 1 - Math.exp(-6 * dt), half = foe && d < (o.crowd ? 9.5 : 7) ? 0.5 : 0, over = foe ? Math.abs(foe.pos.y - feet.y) : 0;
    const mx = feet.x + (foe ? (foe.pos.x - feet.x) * half : 0), mz = feet.z + (foe ? (foe.pos.z - feet.z) * half : 0), my = feet.y + (foe ? (foe.pos.y - feet.y) * half : 0);
    at.x += (mx - at.x) * k; at.z += (mz - at.z) * k; at.y += (my - at.y) * k;
    if (foe && d > 0.3 && (this.snap || o.round || !(busy || foe.act || fight.fighter.act))) {
      const line = Math.atan2(foe.pos.x - feet.x, foe.pos.z - feet.z) + Math.PI;
      const ways = [SIDE.round, -SIDE.round].map((r) => line + r).filter((y) => this.open(y));
      // (once it stands somewhere it takes the nearer side, whoever has gone past whom)
      const near = this.snap ? ways[0] : ways.sort((a, b) => Math.abs(angDiff(cam.yaw, a)) - Math.abs(angDiff(cam.yaw, b)))[0];
      this.want = near === undefined ? null : this.want !== null && Math.abs(angDiff(this.want, near)) < SIDE.off ? this.want : near;
    }
    if (this.want === null) { this.snap = this.snap && !foe; return false; }
    if (this.snap) cam.yaw = this.want; else if (cam.handsOff > SIDE.his) cam.ease(angDiff(cam.yaw, this.want) * (1 - Math.exp(-SIDE.rate * (o.round ? 3 : 1) * dt)));
    const e = this.snap ? 1 : 1 - Math.exp(-3 * dt), to = { ...SIDE.shot, boom: (clamp(0.62 + d * 0.09, 0.75, 1.15) + clamp(over - 1, 0, 3) * 0.4) * (aspect < 1 ? 1.5 : 1) * (o.crowd ? 1.3 : 1), ...(o.crowd ? { tilt: -0.34, rise: 0.3 } : {}) };
    for (const a of ['tilt', 'boom', 'rise', 'side'] as const) cam.shot[a] += (to[a] - cam.shot[a]) * e;
    cam.shot.haste = this.snap ? 400 : over > 1 ? 4 : 1; // (at once where it is put down, and quick after a jump)
    fight.halfView = Math.PI; // (both are always in the picture: whoever it is may strike)
    this.snap = false;
    return true;
  }
  /** could it stand there, looking that way? */
  private open(yaw: number): boolean {
    const { at, fight } = this, eye = { x: at.x + Math.sin(yaw) * SIDE.room, y: at.y + 1.5, z: at.z + Math.cos(yaw) * SIDE.room };
    return fight.clear({ x: at.x, y: at.y + 1.3, z: at.z }, eye);
  }
}
