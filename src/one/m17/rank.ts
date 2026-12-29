// The rank of shields on the footbridge (missions/m16-m20.md, M17, 6): Kang's job, and Kang's move. Three of them fill the two metres, and he stands in the way with
// eleven people behind him who have no shoes. They come on all the time, and every few seconds they push with everything they have. Plant his feet and hold, and the
// push stops there and throws them back a step; don't, and he goes back, and the people behind him bunch up and somebody cries out. No renderer.
//
//   const rank = new Rank(fight, { at: (s) => place on the way, from, he, folk, end, on });   rank.tick();   rank.state: 'on', 'over' (all are across), 'lost'
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import { foeHit } from '../../combat/balance';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import type { Nav } from '../../foes/nav';
import type { Act, Grip, Mind, OwnKind, Shown } from '../../foes/mind';
import { M } from '../../metrics';
import { Moves } from '../../moves/moves';
import type { MoveLayer } from '../../moves/layer';

const DT = M.tick, LIVE = 0.1;
export const RANK = {
  /** m from him when they press against him; how fast they come on, and from further off (m/s) */ keep: 1.45, pace: 1.1, comes: 2.6, /** and so far back he can drive them, and no farther (m) */ least: 3,
  /** s between two pushes, from and to; how far one throws him back (m), in so long (s); how far a stopped one throws them */ rests: [1.5, 2.3], push: 3, secs: 0.42, back: 1.2,
  /** what a push costs him, of his health */ share: 0.085,
  /** the people behind him: how fast they walk (m/s), how near one is to the next (m), so near he may come before they bunch up, and so many cries are too many */ walk: 0.58, next: 0.95, near: 1.3, cries: 5, /** s between two of them, as long as it is tight */ again: 2.2,
  /** lost never, once, twice: so much further apart are the pushes */ eases: [1, 1.2, 1.45],
} as const;
const SHOVE: Attack = { id: 'shove', name: 'All together', does: 'parry', strike: 'arc', from: [0, 2.6], wind: 0.85, lock: 0.2, recover: 0.5, cd: 0.05, mul: 0.2, reach: 2.5, arc: 160, knock: 2, heavy: true };
export type RankEvent = { type: 'shove' | 'held' | 'pushed' | 'cry' | 'over' | 'stops' };
export interface RankSetup { /** the floor they stand on, where the fight's own ways know none */ nav?: Nav; /** the way, by metres from its beginning */ at(s: number): { at: Vec; yaw: number }; /** where the rank, he and the last of the people begin, and where the people are across (m along the way) */ from: number; he: number; last: number; end: number; many: number; level?: number; tries?: number; on?(e: RankEvent): void }

class Front implements Mind {
  readonly look: Shown = { stance: 'shield', k: 0 }; readonly dogged = true; readonly stays = true; readonly looms = 6; private wait: number = 2.2; private saw: Act | null = null;
  constructor(readonly f: Foe, readonly b: Grip, readonly w: Rank) {}
  tick(): void { const { f } = this; if (f.st === 'broken' || f.st === 'down' || f.st === 'stagger') this.b.enter('fight'); if (f.act !== this.saw) { this.saw = f.act; if (f.act) this.w.tell('shove'); } }
  fight(): boolean {
    const { w, b, f } = this, { hero, rng } = f.fight; b.face(hero.pos, 9); if (w.state !== 'on') return true; this.wait -= DT; const gap = w.his - w.s;
    if (this.wait <= 0 && gap < 2.3 && b.ask('shove', { far: true })) { this.wait = rng.range(...RANK.rests) * w.ease; return true; } if (gap > RANK.keep) w.s += Math.min(gap - RANK.keep, (gap > 4 ? RANK.comes : RANK.pace) * DT); return true;
  }
  strike(act: Act): boolean {
    const { f, w } = this, { fighter } = f.fight, was = act.hit; if (!act.hit) act.hit = this.b.sweep({ ...act.a, mul: (RANK.share * fighter.maxHp * 1000) / foeHit(f.level, fighter.level, 1000) }, act.tell, f.pos, act.a.reach);
    if (act.hit && !was && f.act === act) w.shoves(); if (act.t >= LIVE) act.over = true; return true;
  }
  parried(near: boolean): void { if (!near) return; this.b.drop(); this.b.enter('fight'); this.w.held(); }
  blow(_b: Blow) { return { amount: 0, poise: 0, knock: 0, blocked: true }; }
  slips(): boolean { return false; }
  last(): boolean { return true; }
}
export class Rank {
  state: 'on' | 'over' | 'lost' = 'on'; readonly foe: Foe; /** m along the way: the shields, and he */ s: number; his: number; /** the people, the last of them first */ readonly folk: number[]; cries = 0; pushed = 0; stopped = 0; readonly ease: number;
  private readonly before: MoveLayer | null; private readonly moves: Moves; private back = 0; private quiet = 0;
  constructor(readonly fight: Fight, readonly o: RankSetup) {
    this.s = o.from; this.his = o.he; this.ease = RANK.eases[Math.min(o.tries ?? 0, RANK.eases.length - 1)]!; this.folk = Array.from({ length: o.many }, (_, i) => o.last + i * RANK.next); this.before = fight.moves; const had = (fight.moves as { knows?: { does(id: string): boolean } } | null)?.knows;
    this.moves = new Moves(fight, { does: (id) => id === 'stop' || !!had?.does(id) }); fight.moves = this.moves; const own = { id: 'rank', name: 'The rank', family: 'company', zh: '盾', levels: [1, 20], outline: '', asks: '', speed: 1, keep: RANK.keep, poise: 999, radius: 0.5, height: 1.8, attacks: [SHOVE], hp: 8, mind: (f: Foe, b: Grip) => new Front(f, b, this) } as unknown as OwnKind;
    this.foe = fight.spawn('cleaver_boy', o.level ?? 17, o.at(this.s).at, { own, committed: true, ...(o.nav ? { nav: o.nav } : {}) }); this.foe.wake();
  }
  tell(type: RankEvent['type']): void { this.o.on?.({ type }); }
  /** he has planted his feet: they bounce off */ held(): void { this.stopped++; this.back = RANK.back; this.tell('held'); }
  /** he goes back, and whoever is behind him feels it */
  shoves(): void { this.pushed++; this.tell('pushed'); this.fight.fighter.step(this.o.at(this.his).yaw, RANK.push, RANK.secs); }
  /** m along the way of a place on it: the nearest */
  along(p: Vec): number { let best = this.his, d = Infinity; for (let s = this.his - 3; s <= this.his + 3; s += 0.1) { const q = this.o.at(s).at, e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (e < d) { d = e; best = s; } } return best; }
  /** the people who are over, from the first on */ get across(): number { return this.folk.filter((s) => s >= this.o.end).length; }
  tick(): void {
    const { fight, foe } = this; this.his = this.along(fight.hero.pos);
    if (this.back > 0) { const d = Math.min(this.back, 5 * DT); this.back -= d; this.s -= d; } this.s = Math.max(this.o.from - RANK.least, Math.min(this.s, this.his - 0.9)); const q = this.o.at(this.s); foe.pos.x = q.at.x; foe.pos.z = q.at.z; foe.vel.x = foe.vel.z = 0;
    if (this.state !== 'on') return; this.quiet -= DT;
    for (let i = this.folk.length - 1; i >= 0; i--) { const ahead = this.folk[i + 1] ?? Infinity; this.folk[i] = Math.min(ahead - RANK.next * 0.7, this.folk[i]! + RANK.walk * DT); if (this.folk[i]! < this.his + RANK.near) this.folk[i] = Math.min(ahead - 0.35, this.his + RANK.near); }
    const tight = this.folk[0]! < this.o.end && this.folk[0]! < this.his + RANK.near + 0.1; if (tight && this.quiet <= 0) { this.cries++; this.quiet = RANK.again; this.tell('cry'); }
    if (this.folk[0]! >= this.o.end) { this.state = 'over'; if (foe.act) foe.act.over = true; this.tell('over'); } else if (this.cries >= RANK.cries || fight.fighter.down || !fight.fighter.alive) this.state = 'lost';
  }
  stop(): void { this.moves.end(); if (this.fight.moves === this.moves) this.fight.moves = this.before; if (!this.foe.gone) this.fight.remove(this.foe); }
}
