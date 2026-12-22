// The train goes over: everybody looks up, the hero too, and whoever is in the middle of a fight drops their guard for a
// second. Those who live under it do not look at every one of them, and it does this to a fight once.
import type { Ride, Rides } from '../core/rides';
import type { Vec } from '../core/hook';
import { nearestOf } from '../core/levels';
import { M } from '../metrics';
import type { Game } from './game';
import { handCity } from './where';

/** it goes over a street from this near (m), and is heard over a fight from this near; this fast or faster (m/s), and this far over their feet; and is gone again at so far (m) */
const OVER = 28, FIGHT = 44, RUNS = 5, ABOVE = [2.5, 20] as const, GONE = 62;
/** heads follow it for so long; a foe's guard is down for so long, after the time it takes them to hear it (s) */
const LOOKS = 3.4, GAPES = 1.1, HEARS = 0.35;
/** who lives under it looks up at one in so many seconds */
const USED_TO = 75;
/** a fight that goes on for so long beside the line (s, m) gets its train: one that nobody can see is sent for */
const SENT = 3, BESIDE = 48;
/** The first time on Train Street a train stands in the hole of the tower at its far end, and then comes over: it is sent for on
 *  the way there (from so near, m), waits for them no longer than this, and lets them look for so long (s) */
const FIRST = { street: 'train-street', stop: 'through-tower-station', steps: ['See what Auntie Seven sells', 'Go to the broken clock tower', 'Follow Train Street to the tower'], near: 95, waits: 45, shows: 3 } as const;

export class Passing {
  /** where the train is while heads follow it: one and the same point, moved along */
  readonly at: Vec = { x: 0, y: 0, z: 0 };
  /** heads are up for so much longer (s) */
  left = 0;
  private near = false;
  private looked = -Infinity;
  private fight = 0;
  private calm = 0;
  private done = false;
  private gape = 0;
  constructor(private readonly g: Game, private readonly rides: Rides) {}
  /** what the hero looks up at */
  get look(): Vec | null { return this.left > 0 ? this.at : null; }

  /** the car nearest to somebody, and how far off it is on the map: a line that crosses itself has cars on two levels */
  private car(r: Ride, h: Vec): { p: Vec; d: number } { const all = r.cars.map((c) => c.pose), p = all[Math.max(0, nearestOf(h, all))]; return { p, d: Math.hypot(p.x - h.x, p.z - h.z) }; }

  tick(): void {
    const { g } = this, h = g.fight.hero.pos, r = this.rides.rides.find((x) => x.spec.kind === 'rail' && x.spec.skin === 'train');
    if (!r) return;
    this.first(r, h);
    const c = this.car(r, h), up = c.p.y - h.y;
    Object.assign(this.at, { x: c.p.x, y: c.p.y + 1.5, z: c.p.z });
    this.left -= M.tick;
    if (g.fight.fighting) { this.fight += M.tick; this.calm = 0; } else if ((this.calm += M.tick) > 4) { this.fight = 0; this.done = false; }
    if (c.d > GONE) this.near = false;
    if (this.gape > 0 && (this.gape -= M.tick) <= 0) for (const f of g.fight.foes) f.gape(this.at, GAPES);
    if (!this.near && r.aboard === null && r.v > RUNS && c.d < OVER && up > ABOVE[0] && up < ABOVE[1]) {
      this.near = true;
      g.train(c.p);
      if (!this.fight && g.time - this.looked > USED_TO) this.heads();
    }
    // (they are at blows by then: in the first seconds of a fight it would be lost on everybody)
    if (this.fight > SENT + 1 && !this.done && r.aboard === null && r.v > RUNS && c.d < FIGHT && up > ABOVE[0] && up < ABOVE[1]) { this.done = true; this.gape = HEARS; this.heads(); }
    if (this.fight > SENT && !this.done && !this.near) this.send(r, h);
  }
  /** s that it has stood there for them, and that they have been in its street; null: it has been */
  private stood: number | null = 0;
  private there = 0;
  private first(r: Ride, h: Vec): void {
    const { g } = this, t = g.log.tracked();
    if (this.stood === null || !t || g.riding || g.fight.fighting || !(FIRST.steps as readonly string[]).includes(t.step.text)) return;
    const name = handCity()?.places.find((p) => p.id === FIRST.stop)?.name, i = r.spec.stops.findIndex((s) => s.id === name);
    if (i < 0) { this.stood = null; return; }
    const at = r.spec.stops[i].at, off = Math.hypot(at.x - h.x, at.y - h.y, at.z - h.z);
    if (off > FIRST.near + 60) return;
    const on = g.street === FIRST.street;
    if (r.at !== i) {
      // (it is the first stop of the line: whatever stands there leaves this way)
      if (!this.there) for (let before = 100; before < 420 && !(r.to === i && r.eta(i) < 14); before += 40) if (r.bring(i, before, h, 90)) break;
    } else if (on ? (this.there += M.tick) < FIRST.shows : (this.stood += M.tick) < FIRST.waits) r.dwell({ least: 1.5 });
    else { r.dwell({ most: 0.4 }); this.stood = null; return; }
    if (on && r.at !== i) this.there += M.tick;
    if (this.there > 25) this.stood = null;
  }
  private heads(): void { this.looked = this.g.time; this.left = LOOKS; this.g.startle(this.at, LOOKS); }
  private tried = 0;
  private send(r: Ride, h: Vec): void {
    if ((this.tried -= M.tick) > 0) return;
    this.tried = 0.5;
    // (beside the line, or it would be heard by nobody)
    let at = Infinity;
    for (let s = 0; s < r.track.length; s += 6) { const p = r.track.at(s); if (p.y > h.y + ABOVE[0] && p.y < h.y + ABOVE[1]) at = Math.min(at, Math.hypot(p.x - h.x, p.z - h.z)); }
    if (at > BESIDE || this.car(r, h).d < 100) return;
    const stop = nearestOf(h, r.spec.stops.map((s) => s.at));
    for (let before = 130; before < 320; before += 30) if (r.bring(stop, before, h, 90)) return;
  }
}
