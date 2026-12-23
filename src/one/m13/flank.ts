// The company's guard who goes round him (missions/m11-m15.md, M13, 3. Showtime). The plain baton guard stands where he is seen and waits for his turn; in the
// projector's beam somebody has to raise an arm behind him, or four thousand people have nothing to shout about. Same man, same stick, same two blows.
import { clamp } from '../../core/rng';
import { flat } from '../../foes/field';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Grip, Mind, OwnKind, Shown } from '../../foes/mind';

export const FLANK = { /** how far off he goes round, and where he steps in (m) */ round: 3, near: 2, /** he strikes from so far off the middle of the picture (rad): his left, or his back */ left: 1.65, back: 2.9, /** and stands off after a blow (s) */ rest: 1.7 } as const;
class Flanker implements Mind {
  /** nobody has to look at him first: that is what the crowd is for */
  readonly looms = 3.6; readonly look: Shown = { stance: 'guard' }; private free = 0;
  constructor(private readonly f: Foe, private readonly b: Grip) {}
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, now = f.fight.time, d = flat(f.pos, h) || 0.01, front = f.fight.look.yaw + Math.PI, is = Math.atan2(f.pos.x - h.x, f.pos.z - h.z), turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
    b.face(h, 7); if (d > 7) { b.go(f.fight.heroGround, f.kind.speed); return true; }
    // (always round by his left: the crowd has no word for the right)
    const off = turn(is - front), want = f.id % 2 ? FLANK.left : FLANK.back, there = off > want - 0.35 || off < -2.6, rests = now < this.free;
    if (!there || rests) { const way = off < -1.2 ? -1 : 1, k = there ? 0 : way, out = clamp((FLANK.round - d) * 1.5, -1, 1), x = (h.x - f.pos.x) / d, z = (h.z - f.pos.z) / d; b.step(-z * k - x * out, x * k - z * out, k ? f.kind.speed : 1.4 * Math.abs(out)); return true; }
    if (d > FLANK.near) b.go(h, f.kind.speed * 0.8); if (d < 2.6) { if (!b.ask('high')) b.ask('swing'); } return true;
  }
  strike(): boolean { this.free = this.f.fight.time + FLANK.rest; return false; }
}
const baton = OWN.baton;
export const flanker: OwnKind = { ...baton, mind: (f, b) => new Flanker(f, b) };
