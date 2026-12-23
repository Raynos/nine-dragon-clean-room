// The minds of the rare ones (story-v2/bosses-and-zone.md, "Fourteen rares"), each hung on its variant.
//
//   Next Week   he knocks, offers to carry the bags, and runs with them. He throws them behind him as he goes, and has breath for three.
//               Then he stands there and pants. He goes away from you, and down if there is a down. With no way left he lashes out with his strap.
//   The Conductor   he asks for a ticket. Whoever has none fights him until his train comes, and each time his punch goes through the ticket the
//                   train is so much nearer. Then he gets on it, with the fare. He keeps close, as in a carriage: a step back and he has to come after you.
import { M } from '../metrics';
import type { Foe } from './foe';
import type { Act, Grip, Mind, Shown } from './mind';

const DT = M.tick;
export const WEEK = {
  /** he runs so fast (m/s); you run after him and sprint past him */ pace: 6.4,
  /** he thinks about his way so often (s), looks so far ahead for it (m), and stays so near where he belongs (m) */ thinks: 0.3, ahead: 4, home: 17,
  /** bags in a breath, and s that he stands and pants after the last one; what a cut does to him then */ bags: 3, pants: 2.2, soft: 1.25,
  /** you are further behind than this (m): he waits, for he likes to be run after */ waits: 11,
  /** nearer than this (m) with no way on, he turns round */ corner: 3.4,
} as const;

export class NextWeek implements Mind {
  readonly look: Shown = { stance: 'run' }; readonly dogged = true; readonly restless = true;
  /** bags thrown in this breath, and s that he still pants */ bags = 0; pants = 0;
  private t = 0; private way: { x: number; z: number } | null = null; private saw: Act | null = null;
  constructor(private readonly f: Foe, private readonly b: Grip) {}
  get winded(): boolean { return this.pants > 0; }
  tick(): void {
    const { f } = this; this.pants = Math.max(0, this.pants - DT);
    if (this.saw && f.act !== this.saw) { if (this.saw.a.id === 'bag' && this.saw.tell.struck && ++this.bags >= WEEK.bags) { this.bags = 0; this.pants = WEEK.pants; } this.saw = null; }
    this.saw = f.act; this.look.stance = this.pants > 0 ? 'spent' : 'run';
  }
  /** the way that takes him furthest from him, down rather than up; null: there is none */
  private away(): { x: number; z: number } | null {
    const { f } = this, h = f.fight.hero.pos, d = Math.hypot(h.x - f.pos.x, h.z - f.pos.z); let best: { x: number; z: number } | null = null, most = d < 6 ? d + 0.4 : -Infinity;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), p = f.nav.nearest({ x: f.pos.x + x * WEEK.ahead, y: f.pos.y, z: f.pos.z + z * WEEK.ahead }, 0.8); if (!p || !f.nav.lineClear(f.pos, p)) continue;
      const far = Math.hypot(p.x - h.x, p.z - h.z), out = Math.max(0, Math.hypot(p.x - f.home.x, p.z - f.home.z) - WEEK.home), k = far + (f.pos.y - p.y) * 1.5 - out * 2 + (this.way ? (x * this.way.x + z * this.way.z) * 1.2 : 0); if (k > most) { most = k; best = { x, z }; }
    }
    return best;
  }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, d = Math.hypot(h.x - f.pos.x, h.z - f.pos.z);
    if (this.pants > 0) { b.face(h, 2); return true; }
    if ((this.t -= DT) <= 0) { this.t = WEEK.thinks; this.way = this.away(); }
    if (!this.way && d < WEEK.corner) { b.face(h, 8); b.ask('strap'); return true; }
    if (d > 2.6 && b.ready('bag') && b.ask('bag', { far: true })) { b.face(h, 12); return true; }
    if (d > WEEK.waits) { b.face(h, 6); return true; }
    const { way } = this; if (!way) { b.face(h, 6); return true; }
    b.face({ x: f.pos.x + way.x * 3, y: f.pos.y, z: f.pos.z + way.z * 3 }, 9); if (!b.step(way.x, way.z, WEEK.pace)) this.t = 0;
    return true;
  }
  blow(w: { amount: number }) { return this.pants > 0 ? { amount: w.amount * WEEK.soft } : null; }
}

export const FARE = {
  /** coins for a ticket, and what he takes for himself if he is still up when his train comes: never more than there is */ coins: 40,
  /** s until his train, and how much nearer it is with each hole in the ticket */ train: 42, hole: 6,
  /** he keeps so near (m), goes so fast after whoever steps back (m/s) and round him (m/s) */ near: 1.7, after: 4.6, round: 1.5,
} as const;
export class Conductor implements Mind {
  readonly look: Shown = { stance: 'guard' }; readonly dogged = true; readonly restless = true;
  /** s until his train; it does not run before the fight has begun */ train: number = FARE.train; runs = false; holes = 0;
  private side = 1; private turn = 0;
  constructor(private readonly f: Foe, private readonly b: Grip) {
    f.fight.on((e) => { if (e.type === 'hurt' && e.tell?.foe === f && this.runs && e.tell.attack.id !== 'bag') { this.holes++; this.train = Math.max(0, this.train - FARE.hole); } }, f);
  }
  /** it stands in the station: he has to go */
  get called(): boolean { return this.runs && this.train <= 0; }
  tick(): void { if (this.runs) this.train = Math.max(0, this.train - DT); this.look.stance = this.called ? 'run' : 'guard'; }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, x = h.x - f.pos.x, z = h.z - f.pos.z, d = Math.hypot(x, z) || 1; b.face(h, 9); if (this.called) return true;
    if (b.ask('punch') || b.ask('bag')) return true;
    if (d > FARE.near + 0.5) { b.go(h, FARE.after); return true; }
    if ((this.turn -= DT) <= 0) { this.turn = 1.6; this.side = -this.side; } if (!b.step((z / d) * this.side, (-x / d) * this.side, FARE.round)) this.side = -this.side; return true;
  }
}
