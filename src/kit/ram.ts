// The sergeant with the ram-shield (M6, step 12, on the stair). Nothing goes through the front of it. He takes a run-up and comes down
// the line in one go, and there are two answers: Stop him, and the shield goes wide; or Slide under, and cut his heel from behind,
// and he sits down. Whoever only steps aside has his back for a moment. Cost: a sum in a tick, no rays.
//
//   fight.spawn('cleaver_boy', level, at, { own: ram(), committed: true })
import { angDiff } from '../core/rng';
import type { Attack } from '../foes/data';
import { way } from '../foes/field';
import type { Blow, Foe } from '../foes/foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../foes/mind';
import { M } from '../metrics';

export const RAM = {
  /** the shield is wide for so long after a Stop, and after a run that met nobody (s) */ stopped: 2.6, past: 1.5,
  /** a cut in the heel sets him down for so long, and this is what a cut does there (s) */ sits: 2, heel: 1.5,
  /** the run itself takes so long, and is so fast (s, m/s) */ runs: 0.7, speed: 9,
  /** the shield covers so far to either side (rad) */ cover: 1.25,
  /** nearer than this he goes back for a run-up, at this pace (m, m/s) */ near: 3.2, back: 1.5,
} as const;
/** (the blow lands as he arrives, so whoever sees him come has the whole run to answer it in) */
const RUN: Attack = { id: 'ram', name: 'The ram', strike: 'arc', from: [2.8, 7.5], wind: 1.65, lock: 0.7, recover: 1, cd: 3.4, mul: 1.6, reach: 1.7, arc: 80, knock: 10 };
const SHOVE: Attack = { id: 'shove', name: 'Shove', strike: 'arc', from: [0, 2.2], wind: 0.75, recover: 0.8, cd: 2.6, mul: 0.7, reach: 1.7, arc: 90, lunge: 0.5, knock: 9 };

export class Ram implements Mind {
  readonly look: Shown = { stance: 'shield', k: 1 }; readonly swivel = 5;
  /** s for which the shield is out of the way */ open = 0; /** s for which he sits */ sits = 0;
  /** how often he was stopped, and cut in the heel */ stops = 0; heels = 0;
  private ran = false; private met = false; private heel = false; private readonly line = { x: 0, z: 1 };
  constructor(readonly f: Foe, private readonly b: Grip) {}
  get winded(): boolean { return this.open > 0; }
  tick(): void {
    const { f } = this, act = f.act; this.open = Math.max(0, this.open - M.tick); this.sits = Math.max(0, this.sits - M.tick);
    if (this.sits > 0 && f.st === 'down') f.hold(0.05);
    if (act?.a.id === 'ram') { this.ran = true; if (act.hit) this.met = true; }
    // (nobody stood in his way: until he has turned round, his back is there for the taking)
    else if (this.ran) { this.ran = false; if (!this.met) { this.open = Math.max(this.open, RAM.past); this.heel = true; } this.met = false; }
    if (this.open <= 0) this.heel = false;
    this.look.k = this.open > 0 || f.st === 'stagger' || f.st === 'broken' || f.st === 'down' ? 0 : 1;
  }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, w = way(f.pos, h);
    if (this.open > 0) return true;
    b.face(h, 2.4);
    if (w.d >= 2.8 && b.ask('ram')) return true;
    if (w.d < 2.1 && b.ask('shove')) return true;
    if (w.d < RAM.near && b.ready('ram')) b.step(-w.x, -w.z, RAM.back); else if (w.d > 6) b.go(h, f.kind.speed); else if (w.d > 2.4 && !b.ready('ram')) b.go(h, 1.4);
    return true;
  }
  /** head down, shield up, and then all of it in one go, along the line he had when he set off */
  during(act: Act, left: number): void {
    if (act.a.id !== 'ram') return; const { f, b, line } = this, h = f.fight.hero.pos;
    if (left > RAM.runs) { line.x = Math.sin(f.facing); line.z = Math.cos(f.facing); return; }
    const x = h.x - f.pos.x, z = h.z - f.pos.z, ahead = x * line.x + z * line.z, off = Math.abs(x * line.z - z * line.x);
    if (off > 0.9 || ahead > 1.15 || ahead < -0.3) b.step(line.x, line.z, RAM.speed);
    Object.assign(act.tell.at, f.pos);
  }
  /** Tao went under it */
  under(): void { this.open = Math.max(this.open, RAM.stopped); this.heel = true; this.ran = false; this.f.reel(0.5, true); }
  /** his run, or his shove, met a blade that held: a Stop, or a parry in time */
  parried(near: boolean): void { if (!near) return; const run = this.ran || this.f.act?.a.id === 'ram'; this.open = Math.max(this.open, run ? RAM.stopped : RAM.past); this.ran = false; if (run) this.stops++; }
  blow(b: Blow): (Partial<Blow> & { blocked?: boolean }) | null {
    const { f } = this, front = Math.abs(angDiff(f.facing, Math.atan2(-b.dx, -b.dz))) < RAM.cover;
    if (this.heel && !front && !b.bolt) { this.heel = false; this.heels++; this.sits = RAM.sits; this.open = RAM.sits + 0.6; this.b.enter('down'); f.vel.x = f.vel.z = 0; return { amount: b.amount * RAM.heel, knock: 0 }; }
    if (!front || b.drop || b.finish || this.open > 0 || f.st === 'stagger' || f.st === 'broken' || f.st === 'down' || f.st === 'air') return null;
    f.fight.emit({ type: 'clang' });
    return { amount: 0, poise: b.heavy ? 0.6 : 0.1, knock: 0, blocked: true };
  }
}
const minds = new WeakMap<Foe, Ram>();
export const ramOf = (f: Foe): Ram | undefined => minds.get(f);
/** `hp`: how much of him there is, for his level. (His id is the shield's: that is the body he has, and the others lock on to him) */
export const ram = (hp = 1.1): OwnKind => ({
  id: 'shield', family: 'company', name: 'Sergeant', zh: '巡場長', levels: [6, 20], strong: true, outline: 'A head taller than the shields beside him, and his has a steel nose on it.',
  asks: 'Stop his run, or slide under it and cut his heel.',
  hp, speed: 3.4, keep: 3, poise: 8, radius: 0.46, height: 1.92, attacks: [RUN, SHOVE], mind: (f: Foe, b: Grip) => { const m = new Ram(f, b); minds.set(f, m); return m; },
} as OwnKind);
