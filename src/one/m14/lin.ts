// Doctor Lin (missions/m11-m15.md, M14, "The boss"): the rules of her fight, with no renderer. A man lies asleep on a table in the middle of the room, and a
// machine breathes for him: in, click, out. She steps in on the out, makes one short cut, and steps back. One can see it and hear it before she comes.
//   One    she keeps the table between them. A cut that would go over him Tao pulls himself, and it half wakes him: then he breathes faster, and she comes faster.
//   Two    the cut that ends the first part costs him his left arm. From here on she goes for the dead side, every time, and he wards only where the good one is:
//          so he learns to stand side on, the bad side turned away.
//   Three  the left is waking when, in the middle of his own cut, she gets the right one. The sword falls, the left hand is under it, and the cut ends at her collar.
//          Whoever misses it picks it up with the left and goes on, with the other side dead: she can still be beaten, only less well.
// The arms are src/kit/less.ts, the breath is breath.ts.
//
//   const lin = new LinFight(fight, { at, table, tries, on });     lin.tick() once a tick, after the fight's own;  lin.state: 'on', 'won', 'lost';  lin.stop() on every way out
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import { angDiff, clamp } from '../../core/rng';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../../foes/mind';
import type { Nav } from '../../foes/nav';
import { EVERY } from '../../kit/breath';
import { LESS, Less } from '../../kit/less';
import { M } from '../../metrics';
import { Sleeper } from './breath';

const DT = M.tick, THIRD = 1 / 3;
export const LIN = {
  /** her cut lands so long after the click, as a share of the breath; and she never warns for less than this (s) */ lands: 0.33, least: 0.62,
  /** she walks, comes, and steps back again (m/s) */ walks: 1.9, comes: 4.6, backs: 3.4,
  /** so near she comes for it (m), anywhere in the room: nobody waits her out in a corner; so far she stands off while he breathes in */ near: 1.45, off: 2.7,
  /** after her cut she is open for so long (s): it went by him; he turned it aside */ open: { past: 1, met: 1.7 },
  /** what a cut does to her: while she is open, and from the front while she is not */ soft: 1.1, held: 0.1,
  /** how far round to the dead side she goes (rad) */ round: 1,
  /** a light cut and a heavy one that he pulls: so much nearer to waking */ stirs: { light: 0.22, heavy: 0.4 },
  /** so long after the left begins to wake does she try for the right (s) */ other: 2.5,
  /** the needle, there and back (s) */ jab: 0.35,
  /** from the catch until it lies at her collar (s); and so long she waits for whoever dropped it (s) */ collar: 0.5, waits: 4,
  /** lost to her never, once, twice: so much of her cuts is left, and so much longer is every breath */ eases: [1, 0.72, 0.45], slower: [1, 1.12, 1.25],
} as const;
export interface Table { readonly x: number; readonly z: number; /** half its length (along x) and half its width */ readonly hx: number; readonly hz: number }
export type LinEvent =
  /** the machine clicked; she comes; her cut is over */ | { type: 'click' | 'comes' | 'back' }
  /** a cut of his would have gone over the sleeping man, and he pulled it */ | { type: 'pulled' }
  /** the needle is in his left shoulder; he warded her, side on; it came in where nothing could meet it */ | { type: 'jab' | 'sideOn' | 'openSide' }
  /** the left begins to feel again; the right one is gone; the left has the sword; it lies on the floor; it is in the left hand after all */ | { type: 'wakes' | 'other' | 'caught' | 'dropped' | 'has' }
  | { type: 'won' };
export interface LinSetup { at: Vec; table: Table; tries?: number; level?: number; /** the ways on that room's floor, where the city's own know nothing of it */ nav?: Nav; on?: (e: LinEvent) => void }
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), pick = <T>(a: readonly T[], i: number): T => a[Math.min(i, a.length - 1)];
/** does the way from a to b go over the table, `more` metres wider all round? */
export function over(t: Table, a: Vec, b: Vec, more = 0): boolean {
  let lo = 0, hi = 1;
  for (const [p, d, h] of [[a.x - t.x, b.x - a.x, t.hx + more], [a.z - t.z, b.z - a.z, t.hz + more]]) {
    if (Math.abs(d) < 1e-6) { if (Math.abs(p) > h) return false; continue; }
    const u = (-h - p) / d, v = (h - p) / d; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v));
  }
  return lo < hi;
}
type Cut = { -readonly [K in keyof Attack]: Attack[K] };
const cut = (ease: number): Cut => ({ id: 'cut', name: 'One short cut', does: 'parry', strike: 'arc', from: [0, 9], wind: 1, recover: 0.25, cd: 0.05, mul: 0.56 * ease, reach: 2, arc: 80, lock: 0.16, knock: 2 });

export class LinMind implements Mind {
  readonly look: Shown & { /** 1: she looks at him and is about to come */ sees: number } = { stance: 'stands', k: 0, sees: 0 };
  readonly dogged = true; readonly stays = true;
  /** near enough that nobody can overlook her: put off, she would come on the wrong half of the breath */ readonly looms = 9;
  /** while she is led and does not fight */ acts: { stance: string; at?: Vec; face?: Vec; pace?: number } | null = null;
  open = 0; /** that opening is because he turned her cut aside; s that the needle is out yet: only how she stands (src/foes/clips/lin.ts) */ private met = false; jabs = 0; private saw: Act | null = null; private came = -1; private way = 0;
  constructor(readonly f: Foe, readonly b: Grip, readonly w: LinFight) {}
  get swivel(): number { return 9; }

  tick(): void {
    const { f, b, look, w } = this, { act } = f; this.open = Math.max(0, this.open - DT); this.jabs = Math.max(0, this.jabs - DT); if (this.open <= 0) this.met = false;
    if (this.acts) { look.stance = this.acts.stance; look.sees = 0; return; }
    if (f.st === 'broken' || f.st === 'stagger' || f.st === 'down') b.enter('fight');
    if (act !== this.saw) { const was = this.saw; this.saw = act; if (was?.tell.struck) { this.open = Math.max(this.open, LIN.open.past); w.tell({ type: 'back' }); } }
    look.sees = act ? 1 : w.breath.out ? 0 : clamp((w.breath.t / EVERY - 0.8) / 0.2, 0, 1);
    look.stance = w.state === 'won' ? 'done' : this.jabs > 0 ? 'jab' : act ? 'comes' : this.open > 0 ? (this.met ? 'met' : 'open') : look.sees > 0 ? 'sees' : 'stands';
  }
  /** round the table and never over it. True: she is there */
  private walks(to: Vec, pace: number): boolean {
    const { f, b, w } = this, { table: t } = w.o, p = f.pos, d = flat(p, to); if (d < 0.08) { this.way = 0; return true; }
    let x = (to.x - p.x) / d, z = (to.z - p.z) / d;
    if (over(t, p, to, 0.42)) {
      // (as on a circle, in the table's own measure; once she has chosen a way round she keeps to it)
      const A = t.hx + 0.75, B = t.hz + 0.75, px = (p.x - t.x) / A, pz = (p.z - t.z) / B, r = Math.hypot(px, pz) || 1, turn = angDiff(Math.atan2(pz, px), Math.atan2((to.z - t.z) / B, (to.x - t.x) / A));
      if (!this.way) this.way = Math.sign(turn) || 1; const out = (1.12 - r) * 2.5; x = (-pz / r) * this.way * A + (px / r) * out * A; z = (px / r) * this.way * B + (pz / r) * out * B; const l = Math.hypot(x, z) || 1; x /= l; z /= l;
    } else this.way = 0;
    b.step(x, z, Math.min(pace, d * 30)); return false;
  }
  /** where she stands while he breathes in */
  private stands(): Vec {
    const { f, w } = this, { table: t } = w.o, h = f.fight.hero.pos, open = w.less.open; let x: number, z: number;
    if (w.stage === 1 || !open) { const a = Math.atan2((t.z - h.z) / (t.hz + 0.9), (t.x - h.x) / (t.hx + 0.9)); x = t.x + Math.cos(a) * (t.hx + 0.9); z = t.z + Math.sin(a) * (t.hz + 0.9); }
    else {
      const a = f.fight.hero.facing + (open === 'left' ? 1 : -1) * LIN.round; x = h.x + Math.sin(a) * LIN.off; z = h.z + Math.cos(a) * LIN.off;
      const u = (x - t.x) / (t.hx + 0.6), v = (z - t.z) / (t.hz + 0.6), r = Math.hypot(u, v); if (r < 1 && r > 0) { x = t.x + (u / r) * (t.hx + 0.6); z = t.z + (v / r) * (t.hz + 0.6); }
    }
    return { x, y: f.pos.y, z };
  }
  fight(): boolean {
    const { f, b, w } = this, h = f.fight.hero.pos;
    if (this.acts) { const { at, face, pace = 1.3 } = this.acts; if (at && !this.walks(at, pace)) b.face(at, 6); else if (face) b.face(face, 5); return true; }
    b.face(h, 9); if (w.state !== 'on' || w.rests > 0) return true;

    // on the click, once a breath: she comes for him, wherever he stands
    if (w.breath.out && this.came !== w.breath.n && this.open <= 0) {
      this.came = w.breath.n; if (!w.fight.fighter.down) { b.ask('cut', { far: true, blind: true }); w.tell({ type: 'comes' }); return true; }
    }
    // (open, she stands there for a moment before she can step back)
    if (this.open <= LIN.open.past - 0.45) this.walks(this.stands(), this.open > 0 ? LIN.backs * 0.5 : LIN.backs);
    return true;
  }
  during(act: Act, left: number): void {
    const { f, w } = this, h = f.fight.hero, open = w.less.open, d = flat(f.pos, h.pos); this.look.k = 1 - clamp(left / Math.max(0.01, act.tell.strikeAt - act.tell.t0), 0, 1);
    // (round to the dead side first, as long as there is time for it; the last of it straight in)
    if (open && left > 0.34) { const a = h.facing + (open === 'left' ? 1 : -1) * LIN.round; this.walks({ x: h.pos.x + Math.sin(a) * LIN.near, y: 0, z: h.pos.z + Math.cos(a) * LIN.near }, LIN.comes); return; }
    if (d > LIN.near) this.walks({ x: h.pos.x + ((f.pos.x - h.pos.x) / d) * LIN.near * 0.95, y: 0, z: h.pos.z + ((f.pos.z - h.pos.z) / d) * LIN.near * 0.95 }, LIN.comes);
  }
  parried(near: boolean): void { if (near) { this.met = true; this.open = Math.max(this.open, LIN.open.met); this.w.warded(); } }
  blow(b: Blow) { const soft = this.open > 0 || !!b.finish || this.w.less.falling !== null, k = soft ? LIN.soft : LIN.held; return { amount: b.amount * k, poise: 0, knock: 0, blocked: !soft, ...(!soft && { weak: SHUT }) }; }
  slips(): boolean { return false; }
  /** she does not die of it */ last(): boolean { return true; }
}

/** what the box at the bottom says after three such cuts in a row (src/play/weak-cuts.ts) */
const SHUT = { word: 'Blocked', line: 'She guards herself between two breaths. Turn her cut aside, then strike while she stands open.' };
export class LinFight {
  private readonly deaf: () => void;
  state: 'on' | 'won' | 'lost' = 'on'; stage: 1 | 2 | 3 = 1; readonly foe: Foe; readonly less: Less; readonly breath: Sleeper; mind!: LinMind;
  /** cuts he has pulled; blows warded with the good side; blows that came in on the dead one */ pulls = 0; wards = 0; opens = 0;
  /** s that she lets him be */ rests = 0; /** he has caught it; he has let it drop */ caught = false; dropped = false;
  private readonly cut: Cut; private t = 0; private since = 0; private ends = -1; private pull = false; private on = true;
  constructor(readonly fight: Fight, readonly o: LinSetup) {
    const n = o.tries ?? 0; this.breath = new Sleeper(pick(LIN.slower, n)); this.cut = cut(pick(LIN.eases, n));
    const kind = { family: 'cutoff', id: 'lin', name: 'Doctor Lin', zh: '', levels: [1, 20], outline: '', asks: '', speed: LIN.comes, keep: LIN.off, poise: 999, radius: 0.34, height: 1.66, elite: true, hp: 14.5, attacks: [this.cut], mind: (f: Foe, b: Grip) => (this.mind = new LinMind(f, b, this)) } as unknown as OwnKind;
    this.foe = fight.spawn('cleaver_boy', o.level ?? 14, o.at, { own: kind, committed: true, ...(o.nav ? { nav: o.nav } : {}) }); this.foe.change([this.cut], LIN.comes, this.floor());
    this.less = new Less(fight); this.foe.wake();
    this.less.onEvent((e) => {
      if (e.type === 'openSide') { this.opens++; this.tell({ type: 'openSide' }); }
      if (e.type === 'caught') { this.caught = true; this.ends = LIN.collar; this.tell({ type: 'caught' }); }
      if (e.type === 'dropped') { this.dropped = true; this.rests = LIN.waits; this.foe.change([this.cut], LIN.comes, 0); this.tell({ type: 'dropped' }); }
      if (e.type === 'has') { this.rests = 0; this.tell({ type: 'has' }); }
    });
    // (the fight has no way to forget an ear: this one is deaf once it is over)
    this.deaf = fight.on((e) => { if (this.on && e.type === 'swing' && this.state === 'on') this.swung(e.heavy); });
  }
  tell(e: LinEvent): void { this.o.on?.(e); }
  /** what she keeps of her health in this part, whatever is done to her */
  private floor(): number { return Math.ceil(this.foe.maxHp * (1 - this.stage * THIRD)) || 1; }
  get offer(): { text: string; press: 'attack' } | null { const { offer } = this.less; return offer ? { text: offer.text, press: 'attack' } : null; }
  /** he turned her cut aside with the good side towards her */
  warded(): void { if (this.less.open) { this.wards++; this.tell({ type: 'sideOn' }); } }

  /** Would it go over the sleeping man? Then he stops it himself: nothing can hurt that man, and it is Tao who sees to it */
  private swung(heavy: boolean): void {
    const { fight, foe } = this, a = fight.fighter.act, h = fight.hero.pos; if (!a || a.kill || this.less.falling !== null) return;
    const far = Math.min(flat(h, foe.pos), a.move.reach + a.lunge); this.pull = over(this.o.table, h, { x: h.x + Math.sin(a.yaw) * far, y: h.y, z: h.z + Math.cos(a.yaw) * far }, heavy ? 0.12 : 0);
    if (this.pull) this.breath.stirs(heavy ? LIN.stirs.heavy : LIN.stirs.light);
  }
  tick(): void {
    if (this.state !== 'on') return; const { fight, foe, breath, less } = this, { fighter } = fight; this.t += DT; this.rests = Math.max(0, this.rests - DT);
    if (this.pull) { this.pull = false; fighter.act = null; this.pulls++; this.tell({ type: 'pulled' }); }
    // (what the sign over her says, and it has to be true: with the dead side towards her nothing he holds is in the way, so he gets out of hers; turned side on he wards)
    if (less.open) { const round = less.round(foe.pos); this.cut.does = round > LESS.past || round < -LESS.round ? 'dodge' : 'parry'; } else this.cut.does = 'parry';
    breath.goes(); this.cut.wind = Math.max(LIN.least, LIN.lands * breath.lasts); if (breath.clicks) this.tell({ type: 'click' });
    if (this.stage === 1 && foe.hp <= this.floor()) this.next(2); else if (this.stage === 2 && foe.hp <= this.floor()) this.next(3);
    // in the middle of his own cut, once the left has begun to wake
    const a = fighter.act;
    if (this.stage === 3 && !this.caught && !this.dropped && less.falling === null && this.t - this.since > LIN.other && a && !a.kill && a.t > 0 && a.t < a.move.wind && flat(fight.hero.pos, foe.pos) < 3 && this.mind.open > 0) { less.falls(); this.mind.jabs = LIN.jab; this.tell({ type: 'other' }); }
    if (this.ends >= 0 && (this.ends -= DT) < 0) this.wins(); else if (this.dropped && foe.hp <= 1) this.wins();
    if (this.state === 'on' && (fighter.down || !fighter.alive)) this.state = 'lost';
  }
  private next(stage: 2 | 3): void {
    this.stage = stage; this.since = this.t; this.foe.change([this.cut], LIN.comes, stage === 3 ? Math.ceil(this.foe.maxHp / 6) : this.floor());
    // she has let him have that cut, to be near enough for the needle
    if (stage === 2) { this.less.numbs('left'); this.fight.freeze(8, this.foe); this.fight.slow(0.35, 0.5); this.mind.jabs = LIN.jab; this.tell({ type: 'jab' }); } else { this.less.wakes('left'); this.tell({ type: 'wakes' }); }
    this.mind.open = Math.min(this.mind.open, 0.4);
  }
  private wins(): void { this.state = 'won'; this.foe.hp = Math.max(1, this.foe.hp); this.tell({ type: 'won' }); }
  /** nothing of hers stays; she herself does, if she `stays`. His arms are his own again: whatever goes on after the fight says so itself */
  stop(stays = false): void { this.on = false; this.deaf(); this.less.end(); if (!stays && !this.foe.gone) this.fight.remove(this.foe); }
}
