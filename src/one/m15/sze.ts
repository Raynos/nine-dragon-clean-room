// Old Sze (missions/m11-m15.md, M15, "The boss"): the rules of her fight, with no renderer. A path of planks along a bare cliff, a metre and a half wide, and one
// rope with both of them on it (src/kit/lines.ts, Shared). Falling off is a move here: he swings, climbs, and finds her braced on the wall with both hands full.
//   One    a lump of lead on a line, for his ankles or for his head. It whirrs, and the whirr stops just before she lets it go.
//   Two    she walks backwards and cuts the path loose behind her. A plank that is loose holds a man for a moment and no longer: it can be crossed, not stood on.
//          Close to her, on the side where the coil hangs, is the knife.
//   Three  the line goes round his sword arm and she winds him in. He hauls as well, and she comes off her heels. It ends when he does not climb back.
//
//   const sze = new SzeFight(fight, hero, { path, she: 2, tries, on });    sze.tick() once a tick, after the fight's own;  sze.state;  sze.stop() on every way out
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import type { Nav } from '../../foes/nav';
import type { Act, Grip, Mind, OwnKind, Shown } from '../../foes/mind';
import type { Carrier } from '../../kit/carry';
import { Shared, type Ledge } from '../../kit/lines';
import { M } from '../../metrics';

const DT = M.tick;
export const SZE = {
  /** the path in planks of so many metres */ plank: 1,
  /** the whirr stops so long before the lead lands (s): then the sign is there too */ quiet: 0.42,
  /** she stands off so far; nearer than this it is the knife (m) */ off: 4.6, close: 2.3,
  /** m/s */ walks: 1.7, backs: 2.5,
  /** after a throw the lead lies there so long (s): nobody was hurt by it; he met it as he should */ open: { missed: 1.1, met: 1.9 },
  /** what a cut does to her: open or braced, and else */ soft: 1.15, held: 0.14,
  /** a loose plank holds him for so long, all in all, and swings back up for nobody (s) */ holds: 0.7,
  /** between two planks that she cuts (s), and so many whole ones are left to her and to him */ cuts: 3.2, leaves: 5,
  /** she does not stay near him: one quick way back (m/s, s); or, with no path left behind her, past him on her line (up, m/s), and so long until she can again (s) */ away: 5.4, steps: 0.7, lift: 10.5, again: 5,
  /** the haul: so long he has to hold against her, and so long she takes to have him over the edge (s) */ haul: 0.8, wound: 2.4, /** and so far she gets off her heels by it (s) */ off_heels: 2.4,
  /** they hang side by side so long, and it is over (s); so far from each other (m), and so quickly she swings over to there (m/s) */ hangs: 3.2, apart: 1.7, over: 1.5,
  /** the parts end at these shares of her health */ parts: [2 / 3, 1 / 3, 0.04],
  /** lost to her never, once, twice: so hard her blows are, and so much longer she warns */ eases: [1.8, 1.35, 0.9], slower: [1, 1.12, 1.25],
} as const;
export type SzeEvent =
  /** the lead begins to turn; it stops; it has landed */ | { type: 'whirr' | 'quiet' | 'lands' }
  /** a plank is loose; one went down, with him on it or without */ | { type: 'loose' | 'falls'; plank: number; at: Vec }
  /** the line has his arm; he has hauled her off her heels; she had him over */ | { type: 'wound' | 'hauled' | 'dragged' } /** past him on her line, to his other side */ | { type: 'swings' }
  /** a new part; they both hang there and nobody climbs */ | { type: 'part'; part: 2 | 3 } | { type: 'won' };
export interface SzeSetup { path: Ledge; /** where she begins, along the path */ she: number; tries?: number; level?: number; on?: (e: SzeEvent) => void; /** the ways on the path, where the place's own know nothing of it */ nav?: Nav; /** a plank goes down: whoever laid it takes its solid away. Left out: it is a building of that name */ falls?: (plank: number) => void }
export const plankName = (n: number): string => `m15-plank-${n}`;
/** the planks' solids and places: along the path, plank by plank */
export const planksOf = (path: Ledge): number => Math.round((path.half * 2) / SZE.plank);
type Cut = { -readonly [K in keyof Attack]: Attack[K] };
const pick = <T>(a: readonly T[], i: number): T => a[Math.min(i, a.length - 1)];
const blows = (ease: number, slow: number): Record<'ankles' | 'head' | 'knife', Cut> => ({
  ankles: { id: 'ankles', name: 'The lead, low', does: 'jump', strike: 'arc', low: true, from: [0, 30], wind: 1.25 * slow, recover: 0.35, cd: 0.4, mul: 0.5 * ease, reach: 6.6, arc: 60, lock: 0.3, knock: 1 },
  head: { id: 'head', name: 'The lead, high', does: 'parry', strike: 'arc', from: [0, 30], wind: 1.25 * slow, recover: 0.35, cd: 0.4, mul: 0.6 * ease, reach: 6.6, arc: 40, lock: 0.2, knock: 2 },
  knife: { id: 'knife', name: 'Behind the coil', does: 'parry', strike: 'arc', from: [0, 30], wind: 0.7 * slow, recover: 0.3, cd: 0.4, mul: 0.55 * ease, reach: 2.3, arc: 90, lock: 0.16, knock: 1 },
});

class SzeMind implements Mind {
  readonly look: Shown = { stance: 'stands', k: 0 }; readonly dogged = true; readonly stays = true; readonly looms = 12;
  /** s that she is open yet. The fight keeps it: Shared lays an object of its own over this one, and both are asked */ get open(): number { return this.w.open; } set open(v: number) { this.w.open = v; }
  private saw: Act | null = null; private wait = 1.2; private n = 0; private leaves = 0; private swung = 0; private was = 0; private hushed = false;
  constructor(readonly f: Foe, readonly b: Grip, readonly w: SzeFight) {}
  get swivel(): number { return 7; }
  tick(): void {
    const { f, b, w, look } = this, { act } = f; this.open = Math.max(0, this.open - DT); this.wait -= DT; this.swung -= DT; this.leaves -= DT; if (this.was > 0 && this.open <= 0) this.leaves = SZE.steps; this.was = this.open;
    if (f.st === 'broken' || f.st === 'stagger' || f.st === 'down') b.enter('fight');
    if (act !== this.saw) {
      const was = this.saw; this.saw = act; this.hushed = false; if (act && act.a.id !== 'knife') w.tell({ type: 'whirr' });
      if (was) { this.wait = 0.55; if (was.a.id !== 'knife') w.tell({ type: 'lands' }); if (was.tell.struck || was.tell.done) this.open = Math.max(this.open, SZE.open.missed); }
    }
    if (act && act.a.id !== 'knife' && !this.hushed && act.tell.strikeAt - w.fight.time < SZE.quiet) { this.hushed = true; w.tell({ type: 'quiet' }); }
    look.stance = act ? act.a.id : w.winds >= 0 ? 'winds' : this.open > 0 ? (w.heels > 0 ? 'hauled' : 'open') : w.rope.braced ? 'braced' : 'stands';
  }
  fight(): boolean {
    const { f, b, w } = this, { rope, fight } = w, h = fight.hero.pos, s = rope.rel(f.pos).s, d = rope.rel(h).s - s; b.face(h, 7);
    if (w.state !== 'on' || rope.braced || rope.over || w.winds >= 0) return true;
    if (this.open > 0 || f.st === 'air') return true;
    // she was open, and he is near: away from him, before he has her there
    if (this.leaves > 0 && Math.abs(d) < SZE.off - 0.6 && !fight.fighter.down) {
      const way = -Math.sign(d) || 1, [lo, hi] = w.room, left = way > 0 ? hi - s : s - lo; if (left > 0.8) { b.step(rope.path.along.x * way, rope.path.along.z * way, SZE.away); return true; }
      const to = w.beyond(rope.rel(h).s, -way); if (to !== null && this.swung <= 0) { const t = (2 * SZE.lift) / 32; this.swung = SZE.again; this.leaves = 0; this.wait = 0.9; b.drop(); b.enter('air'); b.shove((rope.path.along.x * (to - s)) / t, (rope.path.along.z * (to - s)) / t, SZE.lift); w.tell({ type: 'swings' }); return true; }
    }
    if (this.wait <= 0 && !fight.fighter.down) {
      const far = Math.abs(d); if (w.part === 3 && !w.pulled && far < 6.4) { this.n = 0; w.wind(); return true; } if (far < SZE.close) { b.ask('knife', { far: true, blind: true }); return true; }
      if (far < 6.4) { if (w.part === 3 && this.n % 2 === 1) { this.n++; w.wind(); return true; } b.ask(this.n++ % 2 ? 'head' : 'ankles', { far: true, blind: true }); return true; }
    }
    // backwards along the path, her heel first, never on to a plank she has cut; and after him if he hangs back
    const to = d > 0 ? s - (SZE.off - d) : s + (SZE.off + d), at = clamp(to, w.room[0], w.room[1]); if (Math.abs(at - s) > 0.15) { const go = Math.sign(at - s), { along, out } = rope.path, o = rope.rel(f.pos).o - 0.6; b.step(along.x * go - out.x * o, along.z * go - out.z * o, Math.abs(d) < SZE.off ? SZE.backs : SZE.walks); }
    return true;
  }
  during(act: Act, left: number): void { this.look.k = 1 - clamp(left / Math.max(0.01, act.tell.strikeAt - act.tell.t0), 0, 1); }
  parried(near: boolean): void { this.open = Math.max(this.open, near || this.saw?.a.id === 'head' ? SZE.open.met : SZE.open.missed); }
  blow(b: Blow) { const soft = this.open > 0 || this.w.rope.braced || !!b.finish, k = soft ? SZE.soft : SZE.held; return { amount: b.amount * k, poise: 0, knock: 0, blocked: !soft, ...(!soft && { weak: SHUT }) }; }
  /** (she is on a line: however she comes down on her planks, that is no fall, and costs her nothing) */ land(): void { if (this.f.st === 'air' && !this.w.rope.over) this.b.enter('fight'); }
  slips(): boolean { return false; }
  last(): boolean { return true; }
}

/** what the box at the bottom says after three such cuts in a row (src/play/weak-cuts.ts) */
const SHUT = { word: 'Blocked', line: 'Turn her lead aside, or drop off the edge: holding you takes both her hands.' };
export class SzeFight {
  state: 'on' | 'won' | 'lost' = 'on'; part: 1 | 2 | 3 = 1; readonly foe: Foe; readonly rope: Shared; mind!: SzeMind;
  /** by plank: whole, loose, gone; and how long each loose one has had his weight on it */ readonly planks: ('whole' | 'loose' | 'gone')[]; readonly bears: number[];
  /** s since the line took his arm, -1 while it has not; and how much of the haul he has done, 0 to 1 */ winds = -1; hauled = 0; hauls = 0; drags = 0;
  open = 0; /** s that she is still off her heels from his haul */ heels = 0; private cutT = 1.5; private readonly all: Cut[];
  constructor(readonly fight: Fight, readonly hero: Carrier, readonly o: SzeSetup) {
    const n = o.tries ?? 0, set = blows(pick(SZE.eases, n), pick(SZE.slower, n)); this.all = Object.values(set); this.planks = Array.from({ length: planksOf(o.path) }, () => 'whole' as const); this.bears = this.planks.map(() => 0);
    this.rope = new Shared(fight, hero, o.path);
    const kind = { family: 'cutoff', id: 'sze', name: 'Old Sze', zh: '', levels: [1, 20], outline: '', asks: '', speed: SZE.backs, keep: SZE.off, poise: 999, radius: 0.3, height: 1.55, elite: true, hp: 11, attacks: this.all, mind: (f: Foe, b: Grip) => (this.mind = new SzeMind(f, b, this)) } as unknown as OwnKind;
    const at = this.rope.spot(o.she, 0.6); this.foe = fight.spawn('cleaver_boy', o.level ?? 15, at, { own: this.rope.wants(kind), committed: true, ...(o.nav ? { nav: o.nav } : {}) }); this.foe.change(this.all, SZE.backs, this.floor()); this.foe.wake();
  }
  tell(e: SzeEvent): void { this.o.on?.(e); }
  /** she has had his arm in her line; before that the third part does not end */ get pulled(): boolean { return this.hauls + this.drags > 0; }
  private floor(): number { return Math.max(1, Math.ceil(this.foe.maxHp * (this.part === 3 && !this.pulled ? SZE.parts[1] / 2 : SZE.parts[this.part - 1]))); }
  /** the plank at that place of the path */
  plankAt(s: number): number { return clamp(Math.floor((s + this.o.path.half) / SZE.plank), 0, this.planks.length - 1); }
  private middle(n: number): number { return (n + 0.5) * SZE.plank - this.o.path.half; }
  /** the middle of the nearest plank that still holds: there one comes up again */
  private stands(n: number): number { let to = n, d = Infinity; this.planks.forEach((p, i) => { if (p === 'whole' && Math.abs(i - n) < d) { d = Math.abs(i - n); to = i; } }); return this.middle(to); }
  /** how far she can go either way on whole planks */
  get room(): [number, number] { const n = this.plankAt(this.rope.rel(this.foe.pos).s); let a = n, b = n; while (this.planks[a - 1] === 'whole') a--; while (this.planks[b + 1] === 'whole') b++; return [this.middle(a), this.middle(b)]; }
  /** a whole plank well beyond him, that way, with another behind it; null if there is none */
  beyond(h: number, way: number): number | null { for (const m of [4.5, 4, 3.5, 3, 5, 5.5, 6]) { const at = h + way * m; if (Math.abs(at) < this.o.path.half - 0.4 && this.planks[this.plankAt(at)] === 'whole') return this.middle(this.plankAt(at)); } return null; }
  /** the line has his sword arm: the hook's button hauls (part three). What it needs: `holds` is that button */
  wind(): void { this.winds = 0; this.hauled = 0; this.tell({ type: 'wound' }); }
  /** once a tick; `holds`: he has the hook's button down */
  tick(holds = false): void {
    const { rope, hero, foe, fight } = this; rope.after(); this.heels = Math.max(0, this.heels - DT); if (rope.comes && rope.both > 0) this.apart(); if (this.state !== 'on') return;
    if (fight.fighter.down || hero.dead) { this.state = 'lost'; return; }
    if (this.part < 3 && foe.hp <= this.floor()) { this.part = (this.part + 1) as 2 | 3; foe.change(this.all, SZE.backs, this.floor()); this.cutT = 0.6; this.tell({ type: 'part', part: this.part }); }
    if (this.part === 3 && this.pulled && foe.hp <= this.floor()) rope.comes = true;
    // ---- she cuts the plank between them, the one at her own feet's end, as long as each has somewhere to stand
    const s = rope.rel(foe.pos).s, h = rope.rel(hero.pos).s;
    if (this.part > 1 && !rope.braced && !rope.over && this.winds < 0 && !foe.act && (this.cutT -= DT) <= 0) {
      const way = Math.sign(h - s) || 1, n = this.plankAt(s) + way; if (this.planks[n] === 'whole' && n !== this.plankAt(h) && this.planks.filter((p) => p === 'whole').length > SZE.leaves) { this.planks[n] = 'loose'; this.cutT = SZE.cuts; this.tell({ type: 'loose', plank: n, at: rope.spot(this.middle(n), rope.path.wide / 2) }); } else this.cutT = 0.4;
    }
    // ---- a loose one under his feet
    if (!rope.has && hero.grounded && Math.abs(hero.pos.y - rope.path.at.y) < 0.4) { const n = this.plankAt(h); if (Math.abs(h) < rope.path.half && this.planks[n] === 'loose' && (this.bears[n] += DT) > SZE.holds) this.drops(n); }
    // (through a hole he slides out along the wall, until the rope has him as it has whoever goes over the edge)
    { const q = rope.rel(hero.pos), under = rope.path.at.y - hero.pos.y; if (!rope.has && under > 0.25 && under < 6 && q.o < rope.path.wide + 0.3 && Math.abs(q.s) < rope.path.half + 1) hero.carry(rope.spot(q.s, Math.min(rope.path.wide + 0.32, q.o + 0.3), -under), 0); }
    // (and she, dragged over a hole or fallen into one: the same rope)
    if (!rope.over && rope.path.at.y - foe.pos.y > 0.35) rope.sends();
    if (rope.over && foe.line) { const n = this.plankAt(rope.rel(foe.line.at).s); if (this.planks[n] !== 'whole') Object.assign(foe.line.at, rope.spot(this.stands(n), rope.path.wide - 0.35)); }
    // (he comes up where there is still something to stand on)
    if (!rope.has && this.was && hero.pos.y > rope.path.at.y - 0.3) { const n = this.plankAt(h); if (Math.abs(h) < rope.path.half && this.planks[n] !== 'whole') { hero.teleport(rope.spot(this.stands(n), rope.path.wide - 0.45, 0.02), hero.facing); } } this.was = rope.has;
    // ---- the line round his arm: she winds him in, and he hauls
    if (this.winds >= 0) {
      this.winds += DT; foe.hold(0.2); if (rope.has || rope.over) this.winds = -1;
      else {
        this.hauled = clamp(this.hauled + (holds ? DT / SZE.haul : -DT * 0.5), 0, 1); const { along, out } = rope.path, way = Math.sign(s - h) || 1, pull = holds ? 0 : 1.6; hero.drive(along.x * way * pull + out.x * pull * 0.45, along.z * way * pull + out.z * pull * 0.45);
        if (this.hauled >= 1) { this.winds = -1; this.hauls++; foe.change(this.all, SZE.backs, this.floor()); this.open = this.heels = SZE.off_heels; this.tell({ type: 'hauled' }); }
        else if (this.winds > SZE.wound) { this.winds = -1; this.drags++; foe.change(this.all, SZE.backs, this.floor()); this.heaves(); this.tell({ type: 'dragged' }); this.over = 0.35; }
      }
    }
    // (and over the edge he goes, on the rope they share)
    if (this.over > 0) { this.over -= DT; if (!rope.has) this.heaves(); }
    // ---- at the end the plank he stands on is the last one
    if (rope.comes && rope.has && !rope.over && rope.t > 0.3) rope.sends();
    if (rope.comes && !rope.has && hero.grounded && rope.rel(hero.pos).o < rope.path.wide && (this.lastT += DT) > 1.2) { this.lastT = 0; this.over = 0.35; }
    this.beside = rope.both > 0 && !rope.up ? this.beside + DT : 0; if (this.beside > this.rests) { this.state = 'won'; this.tell({ type: 'won' }); }
  }
  /** Side by side, and not in one another: her clip goes along the edge, and each turns from the wall to the other */
  private apart(): void {
    const { rope, hero, foe } = this, { path } = rope, at = foe.line?.at; if (!at) return; const h = rope.rel(hero.pos).s, c = rope.rel(at).s; if (!this.side) { this.side = Math.sign(c - h) || 1; if (Math.abs(h + this.side * SZE.apart) > path.half - 0.4) this.side *= -1; }
    const { side } = this; Object.assign(at, rope.spot(c + clamp(h + side * SZE.apart - c, -SZE.over * DT, SZE.over * DT), path.wide - 0.35)); const k = 0.9 * clamp(rope.both / 0.9, 0, 1), turned = (way: number): number => Math.atan2(path.along.x * way * k - path.out.x * (1 - k), path.along.z * way * k - path.out.z * (1 - k)); hero.facing = turned(side); foe.facing = turned(-side);
  }
  private side = 0;
  /** her fight is over already: both go down on the rope, and it is won as soon as they hang there. For whoever comes back to the talk */
  ends(): void { this.part = 3; this.hauls = 1; this.foe.change(this.all, SZE.backs, this.floor()); this.foe.hold(1); this.rope.comes = true; this.over = 0.35; this.rests = 0.4; }
  private rests: number = SZE.hangs; /** s that they hang there side by side, and he does not climb */ beside = 0; private was = false; private over = 0; private lastT = 0;
  /** off his feet and out: whoever is only shoved stops at a deadly edge (src/move/climber.ts, guardEdge) */
  private heaves(): void { const { hero, rope: { path } } = this; hero.drive(path.out.x * 7, path.out.z * 7, hero.grounded ? 3.2 : undefined); }
  /** that plank goes down */
  private drops(n: number): void { this.planks[n] = 'gone'; if (this.o.falls) this.o.falls(n); else this.fight.phys.removeBuilding(plankName(n)); this.tell({ type: 'falls', plank: n, at: this.rope.spot(this.middle(n), this.rope.path.wide / 2) }); }
  /** (the planks that went are the place's to lay again: it knows their solids) */
  stop(): void { this.rope.end(); if (!this.foe.gone) this.fight.remove(this.foe); }
}
