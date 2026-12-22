// The senior has both arms and two of Zhen's cuts, and she puts one after the other without a breath between. Whoever cuts
// back after the first meets the second. After the second she has nothing left for a moment. Two of them stand shoulder to
// shoulder, so that neither has a side to go round to, and take turns.
import { angDiff, TAU } from '../../core/rng';
import { flat, pack, way } from '../field';
import type { Blow, Foe } from '../foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';
import { faced } from './student';

const GUARD = 1.1, BESIDE = 1.15, OPEN = 1.35;
/** whose turn it is between two, for each fight */
const turn = new WeakMap<object, Foe>();

class Senior implements Mind {
  readonly look: Shown = { stance: 'two_hands' };
  /** she has struck both: nothing is in the way for so long (s) */
  open = 0;
  get winded(): boolean { return this.open > 0; }
  constructor(private f: Foe, private b: Grip) {}
  tick(): void { this.open -= 1 / 60; }
  private get mate(): Foe | null { return pack(this.f, 'senior').sort((a, b) => a.id - b.id)[0] ?? null; }
  get paired(): boolean { const m = this.mate; return !!m && flat(m.pos, this.f.pos) < BESIDE + 0.6; }
  fight(): boolean {
    const { f, b, look } = this, h = f.fight.hero.pos, w = way(h, f.pos), m = this.mate;
    look.stance = this.open > 0 ? 'spent' : 'two_hands';
    b.face(h, 7);
    if (this.open > 0) return true;
    const by = turn.get(f.fight), mine = !m || !by || by === f || !by.alive || by.yielded || by.st === 'down' || by.st === 'broken';
    if (m && f.id > m.id) {
      // at the elder one's shoulder, on the side she is on already
      const a = Math.atan2(h.x - m.pos.x, h.z - m.pos.z) + TAU / 4, s = (f.pos.x - m.pos.x) * Math.sin(a) + (f.pos.z - m.pos.z) * Math.cos(a) < 0 ? -1 : 1, at = { x: m.pos.x + Math.sin(a) * BESIDE * s, y: m.pos.y, z: m.pos.z + Math.cos(a) * BESIDE * s }, off = flat(at, f.pos);
      if (mine && off < 0.7 && w.d < 2.8 && faced(f) && b.ask('first')) return true;
      if (off > 0.12) b.go(at, Math.min(f.kind.speed, 0.6 + off * 4));
      return true;
    }
    if (mine && w.d < 2.8 && faced(f) && b.ask('first')) return true;
    if (w.d > 2.3) b.go(f.fight.heroGround, w.d > 5 ? f.kind.speed : 2.4); else if (w.d < 1.5) b.step(w.x, w.z, 2);
    return true;
  }
  strike(act: Act): boolean {
    if (act.a.id === 'second' && act.t <= 0) { this.open = OPEN; const m = this.mate; if (m) turn.set(this.f.fight, m); else turn.delete(this.f.fight); }
    return false;
  }
  blow(b: Blow) {
    const { f } = this;
    if (this.open > 0) return { amount: b.amount * 1.5, poise: b.poise * 1.5 };
    if (b.heavy || b.bolt || b.drop || (f.st !== 'fight' && f.st !== 'attack')) return null;
    if (!this.paired && Math.abs(angDiff(f.facing, Math.atan2(-b.dx, -b.dz))) > GUARD) return null;
    f.fight.emit({ type: 'clang' });
    return { amount: b.amount * 0.2, poise: b.poise * 0.3, knock: 0, blocked: true };
  }
  last(): boolean { quits(this.f); return true; }
  /** she bows to whoever was better, and goes and stands out of the way */
  out(): void {
    const { f, b, look } = this, w = way(f.fight.hero.pos, f.pos);
    b.face(f.fight.hero.pos, 4);
    look.stance = f.stT < 2.2 ? 'bow' : 'stand';
    if (f.stT > 2.4 && w.d < 7) b.step(w.x, w.z, 1.4);
    b.move();
  }
}

export const kind: OwnKind = {
  id: 'senior', family: 'zhen', name: 'Senior', zh: '師姐', levels: [14, 20], outline: 'Tall in a long plain coat, the sword level above the head and pointing at you, the other hand held out in front.',
  asks: 'Do not answer the first cut. The second is coming; after that she is open, and only then.',
  hp: 1.15, speed: 5.2, keep: 2, poise: 3.5, radius: 0.36, height: 1.78,
  attacks: [
    { id: 'first', name: 'The first cut', strike: 'arc', from: [0, 3], wind: 0.8, recover: 0.02, cd: 2.2, mul: 0.75, reach: 2.2, arc: 120, lunge: 0.4, knock: 1, then: 'second' },
    { id: 'second', name: 'And the second', strike: 'arc', from: [0, 3.4], wind: 0.6, recover: 1.35, cd: 0, mul: 0.95, reach: 2.4, arc: 60, lunge: 0.35, knock: 6, chained: true },
  ],
  mind: (f, b) => new Senior(f, b),
};
