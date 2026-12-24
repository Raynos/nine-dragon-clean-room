// The docker carries ninety kilos up stairs for a living, and he comes shoulder first. Too close and he backs away for a
// run-up. Once he runs he cannot turn and cannot stop: he takes his own friends with him, and a wall takes him.
import { flat, way } from '../field';
import type { Blow, Foe } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

const RUN = 4;

class Docker implements Mind {
  readonly look: Shown = { stance: 'broad' };
  swivel = 3;
  private bowled = new Set<Foe>();
  private went = 0;
  private side = 1;
  constructor(private f: Foe, private b: Grip) {}
  fight(): boolean {
    const { f, b } = this, h = f.fight.heroGround, w = way(h, f.pos), clear = f.nav.lineClear(f.pos, h);
    this.look.stance = 'broad';
    b.face(f.fight.hero.pos, 4);
    if (w.d >= RUN && clear && b.ask('charge')) return true;
    if (w.d < 1.9 && b.ask('heave')) return true;
    // (no straight way to run, over steps or round a corner: he comes nearer until there is one. He kept his six metres for good, two steps above the hero)
    if (w.d > 9 || !clear) b.go(h, f.kind.speed);
    // wants his run-up
    else if (w.d < RUN + 1.5 && b.ready('charge')) { if (!b.step(w.x, w.z, f.kind.speed) && !b.step(w.z * this.side, -w.x * this.side, f.kind.speed)) this.side = -this.side; }
    else if (!b.step(w.z * this.side, -w.x * this.side, 1.6)) this.side = -this.side;
    return true;
  }
  during(act: Act): void { if (act.a.id === 'charge') { this.look.stance = 'charge'; this.bowled.clear(); this.went = 0; } }
  strike(act: Act): boolean {
    const { f, b } = this, { a, tell, dir } = act;
    if (a.id !== 'charge') return false;
    const step = a.speed! / 60, was = this.went ? flat(f.pos, tell.at) : 0;
    // (he moved less than he ran: something solid has him)
    if (act.t > 0.12 && was - this.went < step * 0.35) {
      act.over = true;
      f.crack(2.4);
      f.fight.emit({ type: 'clang' });
      return true;
    }
    this.went = Math.max(1e-3, was);
    if (act.t > a.far! / a.speed!) { act.over = true; act.dashed = act.t; f.vel.x *= 0.4; f.vel.z *= 0.4; return true; }
    b.shove(dir.x * a.speed!, dir.z * a.speed!);
    if (!act.hit) act.hit = b.sweep({ ...a, arc: 360 }, tell, f.pos, a.reach);
    for (const o of f.fight.foes) {
      if (o === f || this.bowled.has(o) || !o.alive || o.yielded || flat(o.pos, f.pos) > a.reach + o.kind.radius || Math.abs(o.pos.y - f.pos.y) > 1) continue;
      this.bowled.add(o);
      o.hurl(dir.x * 7, dir.z * 7, 4);
    }
    act.dashed = act.t;
    return true;
  }
  /** running, a cut does not turn him */
  blow(b: Blow) {
    const run = this.f.act?.a.id === 'charge';
    return b.heavy && !run ? null : { knock: run ? 0 : b.knock * 0.4, poise: run ? 0 : b.poise };
  }
}

export const kind: OwnKind = {
  id: 'docker', family: 'gang', name: 'Docker', zh: '咕喱', levels: [3, 15], outline: 'Very wide, short neck, a folded sack on one shoulder and a hook at the belt. Bent double when he runs.',
  asks: 'He cannot turn once he runs. Stand in front of a wall, and step out of the way.',
  hp: 1.5, speed: 3.4, keep: 6, poise: 5, radius: 0.5, height: 1.8, heavy: true,
  attacks: [
    { id: 'charge', name: 'Shoulder charge', strike: 'dash', from: [RUN, 13], wind: 1.15, lock: 0.4, recover: 1.3, cd: 3.2, mul: 1.7, reach: 0.75, speed: 11.5, far: 14, knock: 12, heavy: true },
    { id: 'heave', name: 'Heave', strike: 'arc', from: [0, 2], wind: 0.8, recover: 0.9, cd: 3.5, mul: 0.6, reach: 1.7, arc: 90, knock: 12 },
  ],
  mind: (f, b) => new Docker(f, b),
};
