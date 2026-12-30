// All ten men clip on under the pylon. They come forward in four groups, leaving
// a clear strip of roof for Tao. Only those who have come forward can trade blows.
import type { Vec } from '../core/hook';
import { toCar } from '../core/rides';
import { clamp } from '../core/rng';
import { HATCH } from '../move/cars';
import type { Deck } from '../move/deck';
import type { Blow, Foe } from './foe';
import type { Grip } from './mind';

export const TEN = {
  waves: [2, 3, 2, 3], press: 2,
  /** s between the first two men, then between groups. The last two are veterans. */
  stream: .82, pause: .36, breath: 1.1, pair: 2.3,
  /** m from the player where the next pair step out of line */
  clear: 3.6,
  /** s of quiet to get the baton back up, of cover across the roof and of retreat */
  ready: 2.2, cross: 1.65, backstep: 1.15,
} as const;

/** Places on the car, in order of arrival. Leave room at whichever lamp Tao
 * caught. Take the places nearest the hatch first, then the open roof. */
export function landings(deck: Deck, hero: Vec): Vec[] {
  const h = toCar(deck.pose, hero);
  const places = Array.from({ length: 14 }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (deck.hx - .9), y: deck.y,
    z: (Math.floor(i / 2) / 3 - 1) * (deck.hz - 1.2),
  })).filter(p => Math.hypot(p.x - h.x, p.z - h.z) > 2.1);
  const next = (z: number) => places.sort((a, b) => Math.abs(a.z - z) - Math.abs(b.z - z)).shift()!;
  return [next(HATCH.z), next(HATCH.z), next(0), next(0), next(0), ...places.sort((a, b) => a.z - b.z).slice(-5)];
}

export interface Post {
  waits(f: Foe, b: Grip): boolean;
  moves(f: Foe, b: Grip): boolean;
  blocks(f: Foe, blow: Blow): boolean;
}

export class Pylon {
  readonly groups: Foe[][] = TEN.waves.map(() => []);
  private group = 0;
  private time = 0;
  private start = 0;
  private end = 1;
  private coming = false;
  private across = 0;
  private broke = false;

  constructor(private readonly deck: Deck, private readonly out: (f: Foe) => boolean, private readonly boots: (p: Vec) => void) {}

  tick(dt: number): void {
    this.time += dt;
    const live = this.groups[this.group].filter(f => !this.out(f));
    const next = this.groups[this.group + 1];
    // He can see and hear the next men step out before the last one goes over.
    const pressed = live.length <= 2 && live.some(f => f.broken || f.line?.held || f.hp <= f.maxHp * .4);
    if (next && !this.coming && (live.length <= 1 || pressed)) {
      this.coming = true;
      this.boots(next[0].pos);
    }
    if (next && !live.length) {
      this.group++;
      this.start = this.time + (this.group === 3 ? TEN.breath : TEN.pause);
      this.coming = false;
    }
    if (this.group === 3 && !this.broke) {
      const [lead, ...mates] = this.groups[3];
      if (lead.broken || lead.line?.held || this.out(lead)) {
        this.broke = true;
        // They will still fight, but won't haul themselves back up a second time.
        for (const m of mates) if (m.line && !m.line.held) m.line.climbs = false;
      }
    }
  }

  private step(f: Foe, b: Grip, x: number, z: number, pace: number): void {
    const { deck } = this, to = deck.point(clamp(x, .65 - deck.hx, deck.hx - .65), clamp(z, .8 - deck.hz, deck.hz - .8));
    const dx = to.x - f.pos.x, dz = to.z - f.pos.z, d = Math.hypot(dx, dz);
    if (d > .16) b.step(dx / d, dz / d, Math.min(pace, d * 3));
  }

  post(group: number, index: number, order: number): Post {
    const men = this.groups[group], side = order % 2 ? 1 : -1;
    let guarded = -Infinity, retreat: number | null = null, passing = 0;
    return {
      waits: (f, b) => {
        if (group === this.group && this.time >= this.start + index * TEN.stream &&
            men.filter(m => !this.out(m) && !m.waits).length < TEN.press) {
          if (group === 2 && index === 0) this.across = this.time + TEN.cross;
          return false;
        }
        const h = toCar(this.deck.pose, f.fight.hero.pos);
        if (Math.abs(h.z) > 2.5) this.end = -Math.sign(h.z);
        const up = group === this.group || (group === this.group + 1 && this.coming);
        f.mind!.look!.stance = up ? 'guard' : 'wait';
        const z = up ? h.z + this.end * (TEN.clear + (index === 2 ? 1.2 : 0))
          : this.end * (this.deck.hz - .85 - Math.floor((9 - order) / 2) * 1.12);
        const x = side * (up ? 1.15 : 1.85), pace = up ? 3.8 : 3.1;
        // When the line changes ends, step out before reaching him. Keep
        // that side until past his shoulder, including during a sword cut
        // when the usual push between the two bodies is switched off.
        const at = toCar(this.deck.pose, f.pos), way = Math.sign(z - at.z), ahead = (h.z - at.z) * way;
        if (ahead > -.8 && ahead < 3.3 && (z - h.z) * way > 0 &&
            (passing || Math.abs(x - h.x) < 1 || Math.abs(at.x - h.x) < .9)) {
          if (!passing) passing = side * h.x + 1 < this.deck.hx - .65 ? side : -side;
          const lane = clamp(h.x + 1.08 * passing, .65 - this.deck.hx, this.deck.hx - .65);
          const through = ahead < .75 || Math.abs(at.x - lane) < .34;
          this.step(f, b, lane, h.z + way * (through ? 1.25 : -.85), pace);
          return true;
        }
        passing = 0;
        this.step(f, b, x, z, pace);
        return true;
      },
      moves: (f, b) => {
        const h = toCar(this.deck.pose, f.fight.hero.pos);
        if (group === 2 && this.time < this.across) {
          // The first baton sweeps across the approach. His mate follows in
          // the lee of it, leaving the other side open as they cross.
          const lead = men[0], l = toCar(this.deck.pose, lead.pos);
          if (lead.st !== 'fight' || this.out(lead)) { this.across = 0; return false; }
          b.face(f.fight.hero.pos, 1.8);
          f.mind!.look!.stance = 'guard';
          if (index === 0) this.step(f, b, side * 1.65 * (2 * (this.across - this.time) / TEN.cross - 1), h.z + this.end * 1.75, 3.4);
          else this.step(f, b, l.x, l.z + this.end * 1.05, 3.8);
          return true;
        }
        // He can't step back halfway through his own attack or while still
        // waiting. Give him the step when his feet are free again.
        if (group === 3 && index && this.broke) {
          retreat ??= this.time;
          if (this.time - retreat >= TEN.backstep) return false;
          b.face(f.fight.hero.pos, 5);
          f.mind!.look!.stance = 'wait';
          this.step(f, b, side * 1.8, h.z + this.end * 3, 2.3);
          return true;
        }
        return false;
      },
      blocks: (f, blow) => {
        // Once the guard is spent he needs quiet to raise it again. A string
        // of cuts, including while he reels, doesn't give him that time.
        const spent = this.time - guarded < TEN.ready;
        if (spent) guarded = this.time;
        if (f.st !== 'fight' || blow.heavy || blow.drop || blow.bolt || blow.finish) return false;
        if (group === 3 && this.broke) return false;
        const crossing = group === 2 && this.time < this.across && men[0].st === 'fight' && !this.out(men[0]);
        if (crossing && index) {
          // His partner can stop a cut only when he stands between them.
          const lead = men[0].pos, hero = f.fight.hero.pos, x = f.pos.x - lead.x, z = f.pos.z - lead.z;
          return (lead.x - hero.x) * blow.dx + (lead.z - hero.z) * blow.dz > 0 &&
            x * blow.dx + z * blow.dz > 0 && Math.abs(x * blow.dz - z * blow.dx) < .65;
        }
        if (!crossing && spent) return false;
        if (-(Math.sin(f.facing) * blow.dx + Math.cos(f.facing) * blow.dz) <= .3) return false;
        guarded = this.time;
        return true;
      },
    };
  }
}
