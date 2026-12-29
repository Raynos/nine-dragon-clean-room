// One continuous trip. Only the initial position is supplied. Every step, fall,
// catch and return from then on goes through the pad and the live capsule.
import type { Vec } from '../../src/core/hook';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber, type MoveEvent } from '../../src/move/climber';
import type { Scene } from './edges-city';

export type Point = readonly [number, number, number];
export const at = ([x, y, z]: Point) => ({ x, y, z });
export const show = ({ x, y, z }: Vec) => [x, y, z].map(a => a.toFixed(2)).join(',');
type Flat = Pick<Vec, 'x' | 'z'>;
export const apart = (a: Flat, b: Flat) => Math.hypot(a.x - b.x, a.z - b.z);
export class Walk {
  readonly h: Climber;
  readonly look = { yaw: 0, pitch: 0 };
  readonly pad = new CodePad();
  readonly events: MoveEvent[] = [];
  readonly trace: string[] = [];
  readonly hooks: string[] = [];
  elapsed = 0;
  auto = false;
  ride?: () => void;
  private t = 0;

  constructor(readonly scene: Scene, readonly from: Vec, roams = true) {
    scene.catches.mend();
    this.h = new Climber(scene.place, from, 0, scene.catches);
    this.h.roams = roams;
    this.h.onMove = e => this.events.push(e);
  }
  end(): void {
    const { phys } = this.scene.place;
    phys.removeCapsule(this.h.cap);
    phys.step();
  }
  get pos() { return this.h.pos; }
  get safe() { return !this.auto && !this.h.dead && this.pos.y > -5; }
  step(dx = 0, dz = 0) {
    const { h, pad, look } = this;
    this.elapsed += M.tick / h.pace;
    pad.world(dx, dz, look);
    const was = h.st, rope = h.zip?.a.id;
    h.tick(pad, look);
    this.ride?.();
    this.scene.place.phys.step();
    pad.now += M.tick;
    // A free-roam rescue can begin on the same tick as a held jump. The
    // umbrella pose alone cannot distinguish that from the player's input.
    this.auto ||= h.flies || h['softly'] || h.easy;
    if (h.zip && rope !== h.zip.a.id) this.hooks.push(h.zip.a.id);
    if (process.env.EDGES_TRACE && (this.t++ % 6 === 0 || was !== h.st)) this.trace.push(show(h.pos) + (h.grounded ? 'g' : h.st));
  }
  stand(n = 10) { for (let k = 0; k < n && this.safe; k++) this.step(); }
  aim(p: Vec) {
    const eye = this.h.eye;
    this.look.yaw = Math.atan2(p.x - eye.x, p.z - eye.z) + Math.PI;
    this.look.pitch = Math.min(1.3, Math.max(-1.35, Math.atan2(p.y - eye.y, apart(eye, p))));
  }
  /** Run to the next corner. Both the floor and height matter on a switchback. */
  go(to: Point, near = .38, limit = 8, moved?: () => void) {
    const p = at(to), start = this.elapsed;
    this.look.pitch = 0;
    while (this.safe && this.elapsed - start < limit) {
      const d = apart(p, this.pos);
      if (d < near && Math.abs(p.y - this.pos.y) < .52 && this.h.grounded) return true;
      const scale = d < .1 ? 0 : Math.min(d < 1 ? .55 : 1, d) / d;
      this.step((p.x - this.pos.x) * scale, (p.z - this.pos.z) * scale);
      moved?.();
    }
    return false;
  }
  /** Aim for the iron on the page. A wrong ring or a cut short by an obstacle is a miss. */
  line(id: string, release = Infinity) {
    const a = this.scene.place.anchors.near(this.pos, this.h.hookReach + 2).find(a => a.id === id);
    if (!a) return false;
    this.aim(a);
    this.pad.press('grapple');
    this.step();
    this.pad.release('grapple');
    if (this.h.zip?.a.id !== id) return false;
    for (let i = 0; this.safe && this.h.zip && i < 180; i++) {
      if (this.h.zip.t >= release) {
        this.pad.press('jump'); this.step(); this.pad.release('jump');
        return !this.h.zip && !this.h.grounded && this.h.st !== 'vault';
      }
      this.step();
    }
    return release === Infinity && this.h.st === 'vault';
  }
}
