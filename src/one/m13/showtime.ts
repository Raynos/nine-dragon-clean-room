// "Take three" (missions/m11-m15.md, M13, 3. Showtime): the rules of the fight in the projector's beam, with no renderer. Foreman Wu needs two minutes at the
// cabinet, and the company's guards come from both ends of the gantry. Four thousand people see only shadows, so they see an arm go up behind him before he
// does: they shout which side it comes from, and they are always right. Nobody shouts about what he can see for himself.
//
//   const show = new Showtime(game.fight, { at, ends, on });     show.tick(look.yaw) once a tick, after the fight's own;  show.state: 'on', 'won', 'lost'
import type { Tell } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Nav } from '../../foes/nav';
import { flanker } from './flank';
import { M } from '../../metrics';

const DT = M.tick;
export const SHOW = {
  /** Wu's two minutes (s), and the shot that puts out the lamp beside him */ secs: 120, shot: 96,
  /** no more than so many round him at once */ most: 4,
  /** what is further round than this from where he looks he doesn't see; from there on it is behind him (rad) */ sees: 0.85, behind: 2.2,
  /** a crowd shouts one thing at a time (s) */ apart: 0.5,
  /** he sees where he is first: no blow lands sooner (s) */ calm: 3.2,
  /** lost to them never, once, twice: so much is left of their blows */ eases: [1, 0.8, 0.6],
} as const;
/** the company's men who come up here */
export type Guard = 'baton' | 'flank' | 'shield';
export type Side = 'left' | 'behind' | 'head';
/** who comes when (s), from which end of the gantry; `drops`: from the catwalk over him */
export const COMES: readonly { at: number; who: readonly Guard[]; end: 0 | 1; drops?: true }[] = [
  { at: 1.6, who: ['baton', 'flank'], end: 0 }, { at: 12, who: ['flank'], end: 1 }, { at: 22, who: ['baton', 'flank'], end: 0 }, { at: 34, who: ['flank'], end: 1, drops: true }, { at: 44, who: ['shield', 'flank'], end: 0 },
  { at: 58, who: ['flank', 'baton'], end: 1 }, { at: 72, who: ['shield', 'flank'], end: 0 }, { at: 82, who: ['flank'], end: 1, drops: true }, { at: 94, who: ['baton', 'flank'], end: 0 }, { at: 106, who: ['shield', 'flank', 'flank'], end: 1 },
];
export type ShowEvent = { type: 'shout'; side: Side; foe: Foe } | { type: 'comes'; foe: Foe } | { type: 'shot' } | { type: 'done' } | { type: 'won' };
export interface ShowSetup { /** both ends of the gantry, and how high the catwalk is over him */ ends: readonly [Vec, Vec]; high?: number; tries?: number; level?: number; /** the ways over the boards, where the fight's own know none */ nav?: Nav; on?: (e: ShowEvent) => void }

/** From which side a blow comes that he can't see; null: he sees it, or it comes from the right, for which the crowd has no word. `yaw`: his lens's, which looks along (-sin, -cos) */
export function sideOf(him: Vec, from: Vec, yaw: number): Side | 'right' | null {
  if (from.y - him.y > 1.2) return 'head'; const off = angDiff(yaw + Math.PI, Math.atan2(from.x - him.x, from.z - him.z)), far = Math.abs(off);
  return far <= SHOW.sees ? null : far >= SHOW.behind ? 'behind' : off > 0 ? 'left' : 'right';
}

export class Showtime {
  state: 'on' | 'won' | 'lost' = 'on'; t = 0; readonly men: Foe[] = [];
  private next = 0; private quiet = 0; private shot = false; private done = false; private readonly seen = new WeakSet<Tell>(); private readonly waits: { who: Guard; end: 0 | 1; drops: boolean }[] = []; private readonly above = new Set<Foe>();
  constructor(readonly fight: Fight, readonly o: ShowSetup) {}
  /** how far Wu is, 0 to 1 */
  get far(): number { return Math.min(1, this.t / SHOW.secs); }
  private tell(e: ShowEvent): void { this.o.on?.(e); }
  private get up(): Foe[] { return this.men.filter((f) => f.alive && !f.gone && !f.yielded); }
  /** (the tests bring one man alone with it) */
  comes(kind: Guard, end: 0 | 1, drops: boolean): void {
    const { hero } = this.fight, e = this.o.ends[end], mid = this.o.ends[1 - end], l = Math.hypot(mid.x - e.x, mid.z - e.z) || 1, k = this.men.length % 2 ? 0.7 : -0.7, side = { x: (-(mid.z - e.z) / l) * k, z: ((mid.x - e.x) / l) * k };
    // (whoever drops lands two metres beside him, on the side of his own end)
    const at = drops ? { x: hero.pos.x + ((e.x - hero.pos.x) / (Math.hypot(e.x - hero.pos.x, e.z - hero.pos.z) || 1)) * 2.2, y: e.y + (this.o.high ?? 4.5), z: hero.pos.z + ((e.z - hero.pos.z) / (Math.hypot(e.x - hero.pos.x, e.z - hero.pos.z) || 1)) * 2.2 } : { x: e.x + side.x, y: e.y, z: e.z + side.z };
    const own = kind === 'flank' ? flanker : OWN[kind], ease = SHOW.eases[Math.min(this.o.tries ?? 0, 2)], f = this.fight.spawn('cleaver_boy', this.o.level ?? 13, at, { own: { ...own, attacks: own.attacks.map((a) => ({ ...a, mul: a.mul * ease, /* (true of all six: the test presses it 0.25 s after the sign) */ does: 'parry' as const })) }, committed: true, ...(this.o.nav ? { nav: this.o.nav } : {}) }); f.wake(); this.men.push(f); this.tell({ type: 'comes', foe: f }); if (drops) this.above.add(f);
  }
  private shout(side: Side, foe: Foe): void { this.quiet = SHOW.apart; this.tell({ type: 'shout', side, foe }); }

  tick(yaw: number): void {
    if (this.state !== 'on') return; const { fight } = this, him = fight.hero.pos; this.t += DT; this.quiet -= DT;
    while (this.next < COMES.length && COMES[this.next].at <= this.t) { const c = COMES[this.next++]; for (const who of c.who) this.waits.push({ who, end: c.end, drops: !!c.drops }); }
    if (this.waits.length && this.up.length < SHOW.most) { const w = this.waits.shift()!; this.comes(w.who, w.end, w.drops); }
    if (!this.shot && this.t >= SHOW.shot) { this.shot = true; this.tell({ type: 'shot' }); }
    if (!this.done && this.t >= SHOW.secs) { this.done = true; this.tell({ type: 'done' }); }
    // (whoever drops from the catwalk is announced as he lets go; an arm that goes up out of his sight, as it goes up)
    for (const f of this.above) { this.above.delete(f); this.shout('head', f); }
    if (this.quiet <= 0) {
      const act = this.up.map((f) => ({ f, a: f.act })).filter(({ a }) => a && !a.tell.done && !a.tell.struck && !a.a.feint && !this.seen.has(a.tell)).sort((p, q) => p.a!.tell.strikeAt - q.a!.tell.strikeAt);
      for (const { f, a } of act) { const side = sideOf(him, f.pos, yaw); if (side === null) continue; this.seen.add(a!.tell); if (side !== 'right') { this.shout(side, f); break; } }
    }
    if (fight.fighter.down || !fight.fighter.alive) this.state = 'lost'; else if (this.done && !this.waits.length && this.next >= COMES.length && !this.up.length) { this.state = 'won'; this.tell({ type: 'won' }); }
  }
  /** all of them go with the beat */
  stop(): void { for (const f of this.men) if (!f.gone) this.fight.remove(f); }
}
