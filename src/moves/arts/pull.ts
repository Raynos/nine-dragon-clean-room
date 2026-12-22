// The Pull (Old Sze, M15): the hook goes into somebody whose blow is on its way, and what ties them to him ties him to them. He
// comes past on the line as they come on, and it takes their feet round after him.
import type { Tell } from '../../combat/events';
import type { Foe } from '../../foes/foe';
import { free } from '../ground';
import { DT, mindOf, type Art, type Moves, type Press } from '../moves';

export const PULL = {
  /** from how near to how far (m, to the middle of them), and how long before the blow (s) */
  from: 1.8, to: 9, before: 0.9,
  /** how far past them he comes down (m), and his pace on the line (m/s) */
  past: 1.7, pace: 19, secs: [0.2, 0.5],
  /** how long nothing guards them (s) */
  open: 1,
} as const;

export class Pull implements Art {
  readonly id = 'pull'; readonly button = 'grapple';
  run: { foe: Foe; tell: Tell; x: number; z: number; far: number; t: number; secs: number; faced: number } | null = null;
  /** whoever he went past, and for how long yet they look the wrong way */
  private lost: { foe: Foe; faced: number; left: number } | null = null;
  constructor(private readonly m: Moves) {}
  get busy(): boolean { return this.run !== null; }
  private get blow(): Tell | null { return this.m.coming((t, left) => { const d = this.m.to(t.foe).d; return left > 0 && left < PULL.before && d > PULL.from && d < PULL.to && t.attack.strike !== 'shot' && this.m.fight.inView(t.foe); }); }
  chance(): boolean { return this.m.ready && this.blow !== null; }
  hands(p: Press): void {
    if (this.run) return this.go();
    const { fight } = this.m, { hero: h, fighter } = fight;
    if (!this.m.ready || !this.m.knows.does('pull')) return;
    const tell = this.blow;
    if (!tell) return;
    const to = this.m.to(tell.foe);
    // (to their left of the straight line, so that he goes by and not through; the floor has to be there)
    for (const side of [0.16, -0.16]) {
      const far = to.d + PULL.past, yaw = to.yaw + side;
      if (!free(fight.phys, h.pos, yaw, far)) continue;
      if (!this.m.pressed(p.c, 'grapple')) return;
      fighter.act = null; fighter.parrying = 0; fighter.counter = 0;
      this.run = { foe: tell.foe, tell, x: Math.sin(yaw), z: Math.cos(yaw), far, t: 0, secs: Math.min(PULL.secs[1], Math.max(PULL.secs[0], far / PULL.pace)), faced: tell.foe.facing };
      return this.go();
    }
  }
  private go(): void {
    const r = this.run!, { hero: h, fighter } = this.m.fight;
    if (!fighter.alive || h.st !== 'move') { this.run = null; return; }
    if (r.t >= r.secs - 1e-6) {
      this.run = null;
      h.drive(0, 0); h.facing = this.m.to(r.foe).yaw;
      if (r.foe.open) { r.foe.hold(PULL.open); mindOf(r.foe).turned?.(PULL.open); this.lost = { foe: r.foe, faced: r.faced, left: PULL.open }; }
      this.m.did('pull', r.foe);
      return;
    }
    const v = r.far / r.secs;
    h.drive(r.x * v, r.z * v); h.facing = Math.atan2(r.x, r.z); r.t += DT;
  }
  /** they are looking at where he was, and the line has them */
  after(): void {
    if (this.run) this.run.foe.facing = this.run.faced;
    const l = this.lost;
    if (l) { l.foe.facing = l.faced; if ((l.left -= DT) <= 0 || !l.foe.open) this.lost = null; }
  }
  /** the blow goes to where he was: he is on the line, and past it */
  meets(tell: Tell): boolean { if (!this.run) return false; this.m.fight.emit({ type: 'evade', tell, slip: tell === this.run.tell }); return true; }
}
