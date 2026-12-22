// A student of Zhen's school. She makes them train with the left arm tied, until the right one knows what to do. Each has
// been given one of her cuts and no other. They wait for you to turn round. Nobody dies of this: when he is beaten he sits
// down and holds his wrist.
import { angDiff, TAU } from '../../core/rng';
import { way } from '../field';
import type { Blow, Foe } from '../foe';
import { quits, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

const CUTS = ['rising', 'level', 'falling'] as const;
/** is he where the hero can see him */
export const faced = (f: Foe): boolean => { const w = way(f.fight.hero.pos, f.pos); return Math.abs(angDiff(f.fight.look.yaw + Math.PI, Math.atan2(w.x, w.z))) < 1.15; };

class Student implements Mind {
  readonly look: Shown = { stance: 'one_hand' };
  readonly cut: (typeof CUTS)[number];
  constructor(private f: Foe, private b: Grip) { this.cut = CUTS[(f.id ?? 0) % 3]; }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, w = way(h, f.pos);
    b.face(h, 5);
    if (!faced(f)) {
      // he goes round to where you can see him, and keeps off till then
      const s = Math.sign(angDiff(f.fight.look.yaw + Math.PI, Math.atan2(w.x, w.z))) || 1, out = w.d < 3 ? 0.7 : w.d > 4 ? -0.4 : 0;
      b.step(-w.z * s + w.x * out, w.x * s + w.z * out, 4);
      return true;
    }
    if (w.d < 2.6 && b.ask(this.cut)) return true;
    if (w.d > 2.2) b.go(f.fight.heroGround, w.d > 5 ? f.kind.speed : 2.6);
    else b.step(-w.z, w.x, 1.1);
    return true;
  }
  /** the sword covers the front of him and his right. There is nothing on the left */
  blow(b: Blow) {
    const { f } = this, from = Math.atan2(-b.dx, -b.dz);
    if (Math.abs(angDiff(f.facing + TAU / 4, from)) < 1) return { amount: b.amount * 1.7, poise: b.poise * 2 };
    if (b.heavy || b.bolt || b.drop || f.st !== 'fight' || Math.abs(angDiff(f.facing, from)) > 1.6) return null;
    f.fight.emit({ type: 'clang' });
    return { amount: b.amount * 0.3, poise: b.poise * 0.5, knock: 1, blocked: true };
  }
  last(): boolean { quits(this.f); return true; }
  out(): void { this.look.stance = this.f.stT > 0.5 ? 'wrist' : 'one_hand'; this.b.face(this.f.fight.hero.pos, 3); this.b.move(); }
}

export const kind: OwnKind = {
  id: 'student', family: 'zhen', name: 'Student', zh: '師弟', levels: [14, 20], outline: 'Slight and upright, one sleeve strapped flat behind the back, the sword in the one hand straight up before the face.',
  asks: 'The tied arm is the open side. Go round to it; the sword is on the other.',
  hp: 0.9, speed: 5.2, keep: 2, poise: 2.5, radius: 0.35, height: 1.7,
  attacks: [
    { id: 'rising', name: 'Zhen\'s rising cut', strike: 'arc', from: [0, 2.8], wind: 0.8, recover: 0.9, cd: 1.7, mul: 1, reach: 2.1, arc: 60, lunge: 0.7, knock: 3 },
    { id: 'level', name: 'Zhen\'s level cut', strike: 'arc', from: [0, 2.8], wind: 0.8, recover: 0.9, cd: 1.7, mul: 0.9, reach: 2, arc: 160, lunge: 0.5, knock: 3 },
    { id: 'falling', name: 'Zhen\'s falling cut', strike: 'arc', from: [0, 2.8], wind: 0.9, recover: 1, cd: 1.8, mul: 1.2, reach: 2.3, arc: 34, lunge: 0.8, knock: 3 },
  ],
  mind: (f, b) => new Student(f, b),
};
