// Kites flown against each other: two stand at the cliff with a line each. A line cuts another only while the two are crossed, and only by running: he steers his kite over the other's line, then
// pulls. But pulling eats line, and on a short line he can't pull; so he gets out from under the other, lets it run out again, and comes back. Three flyers one after the other, each better.
//
// The rules only: what it looks like is kite-fight-look.ts, where it is flown is a place's own data (`kiteFights` of its Ground), and src/zone/open/kite-fights.ts plays it.
import type { Vec } from '../core/hook';
import { MEDALS, type Medal } from './hoist';

export { MEDALS, type Medal };
export interface KiteFightAt {
  id: string; name: string; word: string;
  /** where he stands, and looks out from; and the other one's place, to his right */ start: Vec; facing: number; rival: Vec;
  /** so many cut for each medal */ medals: Readonly<Record<Medal, number>>;
}
/** rad/s his kite goes across; how soon it does; rad from straight up, at the most. m of line, the least and the most; m/s in by pulling, and out by itself.
 *  `cuts`: how much of the other's string a metre of running line takes. s before the lines may touch, that a cut kite falls, and that the wind holds for each of the three: after that nobody has won */
export const KITES = { goes: .85, eases: 5, wide: .62, least: 8, most: 22, pulls: 8, runs: 3.6, cuts: .032, ready: 1.6, falls: 2.4, wind: 45 } as const;
/** the three who fly against him: how soon each pulls once the lines are crossed (s), how fast his kite goes, how hard his line cuts, and with how much line he comes (m) */
export const FLYERS = [{ late: .6, goes: .5, cuts: .75, from: 21 }, { late: .35, goes: .64, cuts: 1.05, from: 19 }, { late: .15, goes: .78, cuts: 1.3, from: 17 }] as const;
export const medalOf = (medals: KiteFightAt['medals'], cut: number | undefined): Medal | null => (cut === undefined ? null : [...MEDALS].reverse().find((m) => cut >= medals[m]) ?? null);

export class Kite { /** rad from straight up, to his right */ lean: number; /** m of line that is out */ line = 16; /** what is left of the string, 1 to 0 */ string = 1; /** m/s that the line runs, in or out */ running = 0; private speed = 0;
  constructor(/** m along the lip from the middle between the two */ readonly hand: number) { this.lean = Math.sign(hand) * .2; }
  tick(dt: number, side: number, pulls: boolean, goes: number): void {
    this.speed += (Math.max(-1, Math.min(1, side)) * goes - this.speed) * Math.min(1, dt * KITES.eases); this.lean += this.speed * dt; if (Math.abs(this.lean) > KITES.wide) { this.lean = Math.sign(this.lean) * KITES.wide; this.speed = 0; }
    const was = this.line; this.line = pulls ? Math.max(KITES.least, was - KITES.pulls * dt) : Math.min(KITES.most, was + KITES.runs * dt); this.running = Math.abs(this.line - was) / dt;
  }
  /** where it is in the plane both fly in: along the lip, and up the slant */ get at(): readonly [number, number] { return [this.hand + Math.sin(this.lean) * this.line, Math.cos(this.lean) * this.line]; }
}
/** do the two lines cross? Each runs straight from its hand at the bottom to its kite */
export function crossed(a: Kite, b: Kite): boolean {
  const [ax, ay] = a.at, [bx, by] = b.at, side = (x: number, y: number, hand: number, tx: number, ty: number): number => (tx - hand) * y - ty * (x - hand);
  return side(ax, ay, b.hand, bx, by) * side(a.hand, 0, b.hand, bx, by) < 0 && side(bx, by, a.hand, ax, ay) * side(b.hand, 0, a.hand, ax, ay) < 0;
}
export type Told = 'touch' | 'cut' | 'lost' | 'next' | 'over';
export class KiteFight {
  readonly his = new Kite(-1.8); rival = new Kite(1.8); /** how many he has cut */ cut = 0; over = false; crossed = false; /** s of this one; s since one of the two was cut */ t = 0; fell = 0; /** whose kite is falling */ falls: 'his' | 'rival' | null = null;
  private under = 0; private comes = false; /** s since the lines were last crossed: two that slip by a hair still hang in each other */ private apart = 9;
  constructor(private readonly dice: () => number) {}
  get flyer(): typeof FLYERS[number] { return FLYERS[Math.min(this.cut, FLYERS.length - 1)]!; }
  /** s that the wind holds yet */ get left(): number { return Math.max(0, KITES.wind - this.t); }
  /** @param side -1 to 1, his left to his right */
  tick(dt: number, side: number, pulls: boolean): Told | null {
    if (this.over) return null; this.t += dt; const { his, rival } = this;
    if (this.falls) {
      if ((this.fell += dt) < KITES.falls) return null; const lost = this.falls === 'his'; this.falls = null; this.fell = 0; if (lost || this.cut === FLYERS.length) { this.over = true; return 'over'; }
      // (the next one lets his kite up; his own string is waxed anew by half)
      this.rival = new Kite(1.8); this.comes = false; his.string = Math.min(1, his.string + .5); this.t = 0; this.under = 0; return 'next';
    }
    if (this.t > KITES.wind) { this.over = true; this.crossed = false; return 'over'; } his.tick(dt, side, pulls, KITES.goes); const f = this.flyer, mind = this.mind(dt, f); rival.tick(dt, mind.side, mind.pulls, f.goes);
    const was = this.crossed; this.apart = crossed(his, rival) ? 0 : this.apart + dt; this.crossed = this.t > KITES.ready && this.apart < .2; if (!this.crossed) return null;
    // (who pulls cuts; a line that only runs out saws a third as well)
    const saws = (k: Kite, pulling: boolean): number => k.running * (pulling ? 1 : .33) * KITES.cuts * dt; rival.string = Math.max(0, rival.string - saws(his, pulls)); his.string = Math.max(0, his.string - saws(rival, mind.pulls) * f.cuts);
    if (rival.string <= 0) { this.cut++; this.falls = 'rival'; this.crossed = false; return 'cut'; } if (his.string <= 0) { this.falls = 'his'; this.crossed = false; return 'lost'; } return was ? null : 'touch';
  }
  /** The other one: with enough line out he comes across; once they are crossed he pulls, a little late; on a short line he gets away to his own side */
  private mind(dt: number, f: typeof FLYERS[number]): { side: number; pulls: boolean } {
    const { his, rival } = this; this.under = this.crossed ? this.under + dt : 0; if (rival.line >= f.from) this.comes = true; else if (rival.line < KITES.least + 1) this.comes = false; const sway = Math.sin(this.t * 1.7) * .12 + (this.dice() - .5) * .1;
    if (!this.comes) return { side: (Math.min(KITES.wide, his.lean + .5) - rival.lean) * 4 + sway, pulls: false };
    return { side: (his.lean - .3 - rival.lean) * 4 + sway, pulls: this.crossed && this.under > f.late };
  }
}
