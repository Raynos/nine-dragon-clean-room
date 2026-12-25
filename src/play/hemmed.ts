// He has got on to a ledge or into a gap that nobody thought of, and gets no further: he walks, turns and leaps, and stays where he is. Rescue (src/core/rescue.ts) helps by itself only where
// he can't move at all, and rightly so: nobody is to be somewhere else all of a sudden. Here a word in the prompt's box says that the menu has a way out.
// And whoever hangs by his hands from an edge and stays there is told how to climb up, where there is room, and how to let go: his way lay under it, and nobody had said how (Sparrow Town,
// 24 December 2026). In a fight as well, and at once if he strikes: hanging there he strikes only the air, and somebody is after him.
// And whoever stands in water under a bank he can only leap up is told so, once, until he is out (bath.ts).
import type { MoveState } from '../actors/mover';
import type { Vec } from '../core/hook';

/** s that he has tried to get away; m he may have come from where he began, and it still counts as the same spot; s the word stands; s until it may come again */
export const TRIES = 6, /** s that he hangs there */ HANGS = 3, /** s that he is in the water */ BATHES = 3, SPOT = 1.5, STAYS = 10, AGAIN = 60;
/** as he turns: a push more than this far from the first one (the cosine of 60 degrees). Whoever only walks against a door for long isn't stuck */
const TURNED = .5;
/** on foot and in a leap. While he hangs, climbs, rides a rope, swims or glides he is on his way, and the word is still */
const FREE: ReadonlySet<MoveState> = new Set<MoveState>(['move', 'dodge', 'airdash', 'wallrun']);
export interface Hemmed { pos: Vec; st: MoveState; push: { x: number; z: number }; jumps: number; /** the edge he hangs from, and whether he has room to stand on it */ lip?: { stand: object | null } | null }

export class Stuck {
  /** what stands in the box now */ now: { id: string; way: 'menu' | 'dodge' | 'jump'; say: string; /** and the other thing he can do */ or?: { way: 'dodge'; say: string } } | null = null;
  private from: Vec | null = null; private first: { x: number; z: number } | null = null; private jumps = 0;
  private tried = 0; private turned = false; private up = 0; private quiet = 0; private hung = 0; private bathes = 0;
  /** `dt`: s. `calm`: nobody fights him, and he is in nobody's hands (a scene, a talk, a ride). `menu`: it has "Unstuck" here. `own`: he is in nobody's hands, fight or not. `strikes`: he does so now. `banks`: he is in such a water, and this says whether an edge is before him */
  tick(dt: number, { pos, st, push, jumps, lip }: Hemmed, calm: boolean, menu = true, own = calm, strikes = false, banks: (() => boolean) | null = null): void {
    this.hung = st === 'hang' && own ? strikes ? Math.max(HANGS, this.hung) + dt : this.hung + dt : 0;
    if (this.hung > HANGS) { const off = { way: 'dodge', say: 'Let go' } as const; this.now = lip?.stand ? { id: 'hangs', way: 'jump', say: 'Climb up', or: off } : { id: 'hangs', ...off }; this.up = 0; return; } if (this.now?.id === 'hangs') this.now = null;
    if (!banks) { this.bathes = 0; if (this.now?.id === 'bath') this.now = null; } else if (own) {
      this.bathes += dt; if (this.now?.id === 'bath') return; if (this.bathes > BATHES) { this.bathes -= .25; if (banks()) { this.now = { id: 'bath', way: 'jump', say: 'Climb out' }; this.up = 0; return; } }
    }
    this.quiet -= dt; if (this.now && (this.up += dt) > STAYS) this.now = null;
    const { from } = this, leapt = jumps !== this.jumps; this.jumps = jumps;
    if (!from || Math.hypot(pos.x - from.x, pos.y - from.y, pos.z - from.z) > SPOT) { this.from = { ...pos }; this.first = null; this.tried = 0; this.turned = false; this.now = null; return; }
    if (!calm || !menu || !FREE.has(st)) { this.now = null; return; }
    const far = Math.hypot(push.x, push.z); if (far > .3) {
      const to = { x: push.x / far, z: push.z / far }; this.tried += dt; if (!this.first) this.first = to; else if (this.first.x * to.x + this.first.z * to.z < TURNED) this.turned = true;
    }
    if (leapt) this.turned = true;
    if (this.tried < TRIES || !this.turned || this.now || this.quiet > 0) return;
    this.now = { id: 'stuck', way: 'menu', say: 'Stuck? Unstuck is in the menu' }; this.up = 0; this.quiet = AGAIN; this.tried = 0;
  }
}
