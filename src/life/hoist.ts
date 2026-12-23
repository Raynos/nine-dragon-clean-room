// A tray on a rope, and somebody at a window over it who waits for his bowl. He holds the button and pulls; he lets go, and the tray runs on by itself and comes
// to rest. At the window it is taken. Too low, and he pulls once more; too high, and it sinks back by itself, which costs time; into the pulley, and it tips over.
// What is on the tray says how it runs on: soup is heavy and stops soon, buns are light and fly. So many until the clock is out.
// The rules only: what it looks like is hoist-look.ts, where it hangs is a place's own data (`hoists` of its Ground), and src/zone/open/hoists.ts plays it.
import type { Vec } from '../core/hook';

export type Medal = 'bronze' | 'silver' | 'gold';
export const MEDALS: readonly Medal[] = ['bronze', 'silver', 'gold'];
/** what a tray may carry: `runs`: how fast it stops by itself once he lets go, m/s per s */
export const LOADS = { soup: { name: 'Soup', runs: 7.5 }, rice: { name: 'Rice', runs: 5 }, buns: { name: 'Buns', runs: 3.4 } } as const;
export type Load = keyof typeof LOADS;
export interface HoistAt {
  id: string; name: string; word: string; /** where he pulls, and how he faces */ start: Vec; facing: number;
  /** the tray's place on the ground, and how far over it the window and the pulley are (m) */ tray: Vec; window: number; pulley: number;
  /** the post that holds the pulley: so far past the tray (m), and from how high over the tray's ground */ post: { far: number; from: number }; /** where the lens stands, and what it looks at */ eye: Vec; to: Vec; /** what comes up, one after the other */ loads: readonly Load[];
  /** s until the clock is out */ secs: number; /** so many bowls for each */ medals: Readonly<Record<Medal, number>>;
}
/** m to each side of the window's middle from which a hand reaches the tray; no faster than this there (m/s); m/s per s that his arms give, and the fastest he pulls;
 *  how fast it sinks from above, and how fast an empty tray comes down (m/s); s that a hand needs, that a new bowl needs, and that a tipped one costs */
export const HOIST = { reach: 0.5, slow: 1.1, pull: 5, fast: 5.2, sinks: 1, down: 9, takes: 0.3, loads: 0.35, tips: 1.8 } as const;
export type Tells = 'loaded' | 'taken' | 'tipped' | 'over';
type Does = 'loads' | 'hangs' | 'taken' | 'down' | 'tipped';

export const medalOf = (medals: HoistAt['medals'], bowls: number | undefined): Medal | null => (bowls === undefined ? null : [...MEDALS].reverse().find((m) => bowls >= medals[m]) ?? null);

export class Hoist {
  /** m the tray is over its ground, and how fast it goes */ high = 0; speed = 0; /** s that are left */ left: number; given = 0; spilt = 0; load: Load; does: Does = 'loads'; private t = 0; private n = 0; /** the button that began it has come up once */ private up = false; /** it has been over the window: it sinks back */ private above = false;
  constructor(readonly at: Pick<HoistAt, 'window' | 'pulley' | 'secs'>, /** what comes, one after the other, and then from the start again */ private readonly loads: readonly Load[]) { this.left = at.secs; this.load = loads[0]!; }
  get over(): boolean { return this.left <= 0; }
  /** where the tray is against the window: below 0 under it, over 0 above, 0 in reach */
  get off(): number { const d = this.high - this.at.window; return Math.abs(d) <= HOIST.reach ? 0 : d; }
  /** One tick, with the button down or not. The clock runs from the first pull */
  tick(dt: number, down: boolean): Tells | null {
    if (this.over) return null; if (!down) this.up = true; const pulls = down && this.up; if (this.n || pulls || this.high > 0) this.left = Math.max(0, this.left - dt);
    /* (a bowl a hand has hold of when the clock runs out still counts) */ if (this.left <= 0) { if (this.does === 'taken') this.given++; return 'over'; }
    this.t += dt;
    switch (this.does) {
      case 'loads': if (this.t < HOIST.loads && this.n) return null; this.to('hangs'); this.above = false; return 'loaded';
      case 'taken': if (this.t < HOIST.takes) return null; this.given++; this.to('down'); return 'taken';
      case 'tipped': this.falls(dt); if (this.t < HOIST.tips || this.high > 0) return null; this.next(); return null;
      case 'down': this.falls(dt); if (this.high <= 0) this.next(); return null;
      default: return this.hangs(dt, pulls);
    }
  }
  private hangs(dt: number, pulls: boolean): Tells | null {
    const { window, pulley } = this.at; this.speed = pulls ? Math.min(HOIST.fast, Math.max(0, this.speed) + HOIST.pull * dt) : this.speed > 0 ? Math.max(0, this.speed - LOADS[this.load].runs * dt) : this.above ? -HOIST.sinks : 0;
    this.high = Math.max(0, this.high + this.speed * dt); this.above = this.high > window + HOIST.reach * 0.5 || (this.above && this.high > window - HOIST.reach);
    if (this.high >= pulley) { this.high = pulley; this.speed = 0; this.spilt++; this.to('tipped'); return 'tipped'; }
    if (!pulls && this.off === 0 && Math.abs(this.speed) <= HOIST.slow) { this.speed = 0; this.to('taken'); } return null;
  }
  private falls(dt: number): void { this.high = Math.max(0, this.high - HOIST.down * dt); this.speed = 0; }
  private to(does: Does): void { this.does = does; this.t = 0; }
  private next(): void { this.n++; this.load = this.loads[this.n % this.loads.length]!; this.to('loads'); }
}
