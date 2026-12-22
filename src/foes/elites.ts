// Two strong ones of the stair street who fight in a way of their own, not only with more health (variants.ts gives them their names and blows).
//   Toll Collector   an arm in plate. From the front a light cut does nothing much. Heavy blows, blows turned aside and walls he runs into crack the plate;
//                    at the third crack it falls off, and then he is another man: quick, two blows on end, and nothing left to hide behind.
//   Stair Marshal    a shield, and a beat: he comes on in steps, and after the third he sweeps. Whoever is at his feet by then is under it, and for a moment
//                    the shield stands open. From half his health on a thrust follows the sweep, straight down the middle.
import { angDiff, TAU } from '../core/rng';
import { M } from '../metrics';
import type { Attack } from './data';
import type { Blow, Foe } from './foe';
import type { Act, Grip, Mind, Shown } from './mind';

const DT = M.tick;
export const TOLL = {
  /** cracks until the plate falls; what a light cut on it still does; half its width (rad) */
  cracks: 3, through: 0.12, cover: 155 / 360 * TAU / 2,
  /** s: open after a charge that hit nobody, after one into a wall, and when the plate falls */
  missed: 1.5, wall: 2.4, falls: 2.4,
  /** how fast he is without it (m/s), and what a cut does to him then */
  quick: 5.2, bare: 1.15,
} as const;
/** without the plate: one blow, and another out of it */
const BARE: readonly Attack[] = [
  { id: 'hook', name: 'Bare hook', strike: 'arc', from: [0, 3.3], wind: 0.7, recover: 0.2, cd: 1.5, mul: 0.8, reach: 2.4, arc: 115, lunge: 1.1, knock: 2, then: 'back' },
  { id: 'back', name: 'And back', strike: 'arc', from: [0, 3.3], wind: 0.5, recover: 0.75, cd: 0, mul: 0.9, reach: 2.4, arc: 130, lunge: 0.9, knock: 5, chained: true },
];
const from = (f: Foe, b: Blow): number => Math.abs(angDiff(f.facing, Math.atan2(-b.dx, -b.dz)));

export class Collector implements Mind {
  readonly look: Shown = { stance: 'guard', k: 1 }; readonly restless = true;
  cracks = 0; open = 0; private cracking = false; private saw: Act | null = null;
  constructor(private readonly f: Foe, private readonly b: Grip) {}
  get plated(): boolean { return this.cracks < TOLL.cracks; }
  tick(): void {
    const { f } = this; this.open = Math.max(0, this.open - DT);
    if (this.saw && f.act !== this.saw) {
      const { a, hit, dir, tell } = this.saw; this.saw = null;
      if (a.id === 'toll_rush' && tell.struck && !hit) {
        // he ran past, or into something: his arm is behind him
        const at = { ...f.pos, y: f.pos.y + 1 }, wall = !f.fight.clear(at, { x: at.x + dir.x * 1.3, y: at.y, z: at.z + dir.z * 1.3 }, 0);
        this.open = wall ? TOLL.wall : TOLL.missed; if (wall) this.crack();
      }
    }
    this.saw = f.act; this.look.stance = this.plated && this.open <= 0 ? 'guard' : 'fight'; this.look.k = 1 - this.cracks / TOLL.cracks; this.look.spent = !this.plated;
  }
  /** while his arm hangs behind him he only looks round */
  fight(): boolean { if (this.open <= 0) return false; this.b.face(this.f.fight.hero.pos, 0.8); return true; }
  private crack(): void {
    const { f } = this; if (!this.plated) return;
    this.cracks++; f.fight.emit({ type: 'clang' }); if (this.plated) return;
    this.open = 0; f.change(BARE, TOLL.quick, 0); f.reel(TOLL.falls, true);
  }
  parried(near: boolean): void { if (near) this.crack(); }
  blow(b: Blow) {
    const { f } = this; if (!this.plated) return { amount: b.amount * TOLL.bare };
    if (b.drop || this.open > 0 || f.st === 'stagger' || f.st === 'broken' || from(f, b) > TOLL.cover) return null;
    if (b.heavy) { this.cracking = true; return { amount: b.amount * 0.5, knock: 0 }; }
    f.fight.emit({ type: 'clang' }); return { amount: b.amount * TOLL.through, poise: b.poise * 0.3, knock: 0, blocked: true };
  }
  struck(): void { if (this.cracking) { this.cracking = false; this.crack(); } }
}

export const MARSHAL = {
  /** he steps, and stands: s each, m/s while he steps; the sweep is after so many */
  step: 0.34, stands: 0.26, pace: 4.2, steps: 3, cover: 170 / 360 * TAU / 2, through: 0.08,
  /** s that the shield stands open after a sweep, and after one that was turned aside; how fast he turns behind it (rad/s) */
  open: 1.7, turned: 2.2, turns: 1.5,
  /** from this share of his health on the thrust follows the sweep */
  half: 0.5,
} as const;
export class Marshal implements Mind {
  readonly look: Shown = { stance: 'guard', k: 1 }; readonly restless = true;
  open = 0; /** steps taken since his last blow */ steps = 0; private t = 0; private thrust = false; private saw: Act | null = null;
  constructor(private readonly f: Foe, private readonly b: Grip) {}
  get swivel(): number { return 2.4; }
  tick(): void {
    const { f } = this; this.open = Math.max(0, this.open - DT);
    if (this.saw && f.act !== this.saw) {
      const { a, tell } = this.saw; this.saw = null; this.steps = 0; this.t = 0;
      if (tell.struck && a.id === 'shield_line') { this.thrust = f.hp < f.maxHp * MARSHAL.half; if (!this.thrust) this.open = Math.max(this.open, MARSHAL.open); }
      else if (tell.struck && a.id === 'lunge') { this.thrust = false; this.open = Math.max(this.open, MARSHAL.open); }
    }
    this.saw = f.act; this.look.stance = this.open > 0 ? 'fight' : 'guard'; this.look.k = this.open > 0 ? 0 : 1;
  }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, d = Math.hypot(h.x - f.pos.x, h.z - f.pos.z);
    b.face(h, this.open > 0 ? 0.7 : this.thrust ? 9 : MARSHAL.turns);
    if (this.open > 0) return true;
    if (this.thrust) { b.rest('lunge', 0); if (d > 6 || (this.t += DT) > 1.5) { this.thrust = false; this.open = MARSHAL.open; } else b.ask('lunge', { far: true }); return true; }
    // out of his step: he runs until he is near enough to begin
    if (d > 8) { this.steps = 0; b.go(f.fight.heroGround, f.kind.speed); return true; }
    if (this.steps >= MARSHAL.steps) { if (d < 5.6) b.ask('shield_line', { far: true }); else this.steps--; return true; }
    // whoever stays at his feet, or behind him, gets the short cut
    if (d < 1.9 && this.steps > 0 && b.ask('slash')) return true;
    this.t += DT;
    if (this.t < MARSHAL.step) { if (d > 2.2) b.go(f.fight.heroGround, MARSHAL.pace); }
    else if (this.t >= MARSHAL.step + MARSHAL.stands) { this.t = 0; this.steps++; }
    return true;
  }
  parried(near: boolean): void { if (near) this.open = MARSHAL.turned; }
  blow(b: Blow) {
    const { f } = this;
    if (b.drop || this.open > 0 || f.st === 'stagger' || f.st === 'broken' || f.act?.tell.struck || from(f, b) > MARSHAL.cover) return null;
    f.fight.emit({ type: 'clang' }); return { amount: b.amount * (b.heavy ? 0.3 : MARSHAL.through), poise: b.poise * (b.heavy ? 0.8 : 0.3), knock: 0, blocked: true };
  }
}
