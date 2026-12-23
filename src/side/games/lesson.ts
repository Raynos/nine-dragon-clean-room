// A lesson with a sword, for somebody who is very good and has one fault. Each lesson is that fault: he moves too soon, he grips too
// hard, he looks at his own hand.
import { at, face, off, show, towards, wall, type GameKind, type Man, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Vec } from '../../core/hook';
import type { Ask } from '../../play/ask';

interface Data { who: { id: string; dress: string }; fault: 'soon' | 'grip' | 'eyes'; times: number; say?: string; cue?: string; /** half the ground (m), its walls round it; he comes to lie no nearer to them than 1.5 */ room?: number }
const N = guess('lesson'), NEAR = N.near, LEAN = N.lean, WHITE = N.white, LOOK = N.look;
class Lesson extends Game {
  private he: Vec = at(0, -2.4); private facing = 0; private t = 0; private n = 0; private side = 1; private from: Vec | null = null; private down = 0; private white = false; private wait = 1.4; private readonly ask: Ask; private him: Vec;
  constructor(private readonly d: Data) { super(); this.start = at(0, 2); this.him = this.start; this.ask = { button: 'attack', ...(d.say && { say: d.say }) }; const r = d.room ?? 7.5; this.solids.push(wall(0, -r, r, 0.3, 1), wall(0, r, r, 0.3, 1), wall(-r, 0, 0.3, r, 1), wall(r, 0, 0.3, r, 1)); }
  private aside(from: Vec, p: Vec): number { return (p.x - from.x) * Math.cos(this.facing) - (p.z - from.z) * Math.sin(this.facing); }
  tick(w: World): void {
    if (this.over) return;
    this.t += w.dt; this.him = { ...w.him };
    if (this.down > 0) { if ((this.down -= w.dt) <= 0) { this.t = 0; if (this.n >= this.d.times) this.over = true; } return; }
    const d = off(this.he, w.him);
    if (this.d.fault === 'soon') return this.soon(w, d);
    if (d > NEAR && !this.white) { this.he = towards(this.he, { ...w.him, y: 0 }, 2.6 * w.dt); }
    if (this.d.fault === 'grip') this.grip(w, d); else this.eyes(w, d);
  }
  /** he leans, and goes there, whatever anybody else has done by then */
  private soon(w: World, d: number): void {
    if (!this.from) {
      this.facing = face(this.he, w.him);
      if (d > 3.2) { this.he = towards(this.he, { ...w.him, y: 0 }, 2.6 * w.dt); this.t = 0; return; }
      if (this.t > this.wait) { this.from = { ...w.him }; this.side = -this.side; this.t = 0; }
      return;
    }
    // (hit while he leans, he only learns to be hit)
    if (w.hands.held('attack') && d < 3) { this.tries++; this.from = null; this.t = 0; w.sound('stick', this.he); return; }
    if (this.t < LEAN) return;
    const went = this.aside(this.from, w.him) * -this.side;
    this.from = null; this.t = 0;
    if (went > 0.7) { this.n++; this.down = 1.6; this.he = towards(this.he, at(this.he.x + Math.sin(this.facing) * 2.4 + Math.cos(this.facing) * this.side * 1.2, this.he.z + Math.cos(this.facing) * 2.4 - Math.sin(this.facing) * this.side * 1.2), 2.4); const most = (this.d.room ?? 7.5) - 1.5, keep = (v: number): number => Math.max(-most, Math.min(most, v)); this.he = at(keep(this.he.x), keep(this.he.z)); w.sound('thud', this.he); this.said(w); } else { this.tries++; w.sound('stick', w.him); }
  }
  private said(w: World): void { if (this.n === 1 && this.d.cue) w.cue(this.d.cue); }
  private grip(w: World, d: number): void {
    this.facing = face(this.he, w.him);
    if (this.t > (this.white ? WHITE : this.wait)) { this.white = !this.white; this.t = 0; }
    if (d > NEAR + 0.6) return this.dark();
    this.light(this.ask);
    if (this.heard(w) !== 'done') return;
    this.dark();
    if (this.white) { this.n++; this.white = false; this.down = 1.3; w.sound('clang', this.he); this.said(w); } else { this.tries++; this.t = 0; w.sound('stick', this.he); }
  }
  private eyes(w: World, d: number): void {
    if (this.t > LOOK) { this.t = 0; this.side = -this.side; }
    this.facing += Math.sin(face(this.he, w.him) - this.facing) * Math.min(1, w.dt * 0.9);
    if (d > NEAR + 0.6) return this.dark();
    this.light(this.ask);
    if (this.heard(w) !== 'done') return;
    this.dark();
    if (this.aside(this.he, w.him) * this.side < -0.35) { this.n++; this.t = 0; this.side = -this.side; w.sound('stick', this.he); this.down = 0.5; this.said(w); } else { this.tries++; w.sound('clang', this.he); }
  }
  show(): Show {
    const { he, side, d } = this, f = this.facing, right = (x: number, z: number, y: number): Vec => at(he.x + Math.cos(f) * x + Math.sin(f) * z, he.z - Math.sin(f) * x + Math.cos(f) * z, y), fell = this.down > 0 && d.fault === 'soon', lean = this.from ? Math.min(1, this.t / 0.3) * side : 0;
    const man: Man = { id: d.who.id, at: at(he.x + Math.cos(f) * lean * 0.45, he.z - Math.sin(f) * lean * 0.45), facing: f, dress: d.who.dress, lie: fell ? 1 : 0 }, hand = right((d.fault === 'eyes' ? side : 1) * 0.42 + lean * 0.5, 0.45, 1.15), lost = this.down > 0 && d.fault === 'grip';
    return show({
      men: [man], things: [...this.solids.map((s) => ({ at: { x: s.x, y: s.y, z: s.z }, size: [s.hx * 2, s.hy * 2, s.hz * 2] as const, hue: 0x8a7d6a })), ...(fell ? [] : [{ at: hand, size: [0.13, 0.13, 0.13] as const, hue: d.fault === 'grip' && this.white ? 0xffffff : 0xb98060, glow: d.fault === 'grip' && this.white }])],
      lines: fell ? [] : [{ from: lost ? right(1.4, 0.4, 0.05) : hand, to: lost ? right(2, 1.1, 0.05) : right((d.fault === 'eyes' ? side : 1) * 0.42 + lean * 1.4, 1.35, 1.35), hue: 0x7a5230, thick: 0.045 }, ...(d.fault === 'eyes' ? [{ from: right(0, 0.15, 1.6), to: right(side * 1.5, 1, 1.35), hue: 0xffe2a0, thick: 0.02 }] : []), ...(this.from ? [{ from: right(0, 0.4, 0.04), to: right(side * 1.5, 1, 0.04), hue: 0xffb03b, thick: 0.06 }] : [])], light: 0.95,
    });
  }
  wise(him: Vec): Wise {
    if (this.down > 0) return {};
    const f = this.facing, { he, side } = this;
    if (this.d.fault === 'soon') return this.from ? { to: at(this.from.x - Math.cos(f) * side * 1.4, this.from.z + Math.sin(f) * side * 1.4) } : off(him, at(0, 0)) > 4 ? { to: at(0, 0) } : {};
    if (this.d.fault === 'grip') return { press: this.white && this.t > 0.3 };
    const to = at(he.x - Math.cos(f) * side * 1.3 + Math.sin(f) * 0.9, he.z + Math.sin(f) * side * 1.3 + Math.cos(f) * 0.9);
    return this.aside(he, him) * side < -0.6 && off(he, him) < NEAR && this.t < LOOK - 0.3 ? { press: true } : { to };
  }
}
export default { kind: 'lesson', make: (d) => new Lesson(d), faults: (d) => (['soon', 'grip', 'eyes'].includes(d.fault) ? [] : [`"${d.fault}" is no fault there is a lesson for`]) } satisfies GameKind<Data>;
