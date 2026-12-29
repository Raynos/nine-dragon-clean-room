// Lady Sung (missions/m06-m10.md, M9, part 3): the rules of her two bets, with no renderer. She lies with a short sword.
//   First bet    every true cut has one or two false ones in front of it, and now and then there is nothing behind a false one: she cannot be counted. In a
//                false one she looks at his sword; in a true one at the place she is going to hit, and only then her bracelets ring and flash. A blade put
//                up against a false one is down again when the true one comes. What is turned aside or slipped leaves her open: that is a touch, and three
//                of them win. How hard he strikes counts for nothing. Once he has a touch she lies with her guard as well: turned aside she stands there open, with her
//                eyes on his sword. Whoever strikes at that is answered; whoever waits makes her come, and that one is meant.
//   Second bet   the bracelets are off, and she parries everything honest. A heavy blow that is let go into a light one (moves/arts/false-cut.ts)
//                she goes for, and is open to the other side. After the first touch she looks out for it: with her eyes on his sword she sees the lie, and only when
//                they are back on him does she go for it. She goes over tables he has to go round, and after the first touch a lamp swings.
//                The third touch is on its way when it gets dark: it never lands.
//
//   const sung = new SungFight(fight, { bet: 1, at, tables, lamp, tries, first });     sung.tick() once a tick, after the fight's own;  sung.state: 'on', 'won', 'lost'
import type { Look } from '../../actors/mover';
import type { Tell } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { FightControls } from '../../combat/fighter';
import type { Vec } from '../../core/hook';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../../foes/mind';
import { M } from '../../metrics';
import type { MoveLayer } from '../../moves/layer';
import type { Nav } from '../../foes/nav';
import { Moves } from '../../moves/moves';
import { WEAPONS } from '../../combat/data';

const DT = M.tick;
export const SUNG = {
  /** touches in a bet */ touches: 3,
  /** her first stroke comes after so long (s), and each further one so long after the one before it, by how often he has lost to her: the script's 0.35, and longer */
  wind: [0.95, 0.8, 0.9], gap: [0.35, 0.42, 0.5],
  /** in the second bet nothing rings: so much longer (s) */ silent: 0.06,
  /** she is open for so long (s): turned aside; slipped */ open: { parry: 1.15, slip: 0.75 },
  /** she has gone for a blow that never came (s) */ fooled: 0.6,
  /** a stroke that is so near (s) she does not let go of for anything he pretends */ meant: 0.3,
  /** the first bet: so often she stands there open and is not, by his touches, before a turned blow opens her in earnest; for so long at least and at most (s): drawn, so that nobody counts it; and struck at, or waited for, she comes after so long (s) */
  bluff: { times: [0, 1, 2], secs: [1.4, 2.8], comes: 0.12 },
  /** the second bet, after his first touch: she stands for so long (s), and has her eyes on his sword for the first of it, for so long at least and at most (s) */
  watch: { breath: 3, from: 0.7, to: 1.7 },
  /** her breath between two rows of strokes (s), and after a touch, when the money goes round */ breath: [1.1, 0.75], paid: 1.9,
  /** m/s; where she likes to stand (m) */ pace: 2.5, keep: 2.5,
  /** over a table: so long (s) and so high (m); before the next one so long (s), at least */ hop: { secs: 0.62, high: 1.25, rest: 9 },
  /** she keeps out of his way, and tables between them, for so long (s): as the second bet begins, after its first touch, after its second. Shing has the word then */ keeps: [8, 5, 8],
  /** the lamp: how far it goes out (m), one swing there and back (s), how much of that is left after a second, what it does to who stands in its way (share of his health), and how near that is (m) */
  lamp: { far: 3.1, period: 2.9, dies: 0.965, hurts: 0.05, near: 0.5 },
  /** lost to her never, once, twice: so much of her blows is left */ eases: [1, 0.5, 0.4],
  /** a heavy blow that he begins while he is being shown how: the game goes at this pace for so long (s) */ lesson: { k: 0.33, secs: 0.34 },
  /** so long (s, by the game's clock) a heavy blow of his can be let go in the second bet, whatever sword he has: hers is the bet to learn it in. The sword's own time is 0.1 to 0.3 */ lie: 0.42,
  /** he is shown how as the second bet begins, for so long at most (s); again when she has caught so many blows since her last mistake; and after so many she takes a plain one for a lie, the first time and every further time (one button alone is to get there, but later than the lie). Blows closer together than this (s) count as one */ shows: { first: 12, again: 3, falls: [6, 12], apart: 0.9 },
  /** the flash of her bracelets, and of her glasses as her head comes round, when a stroke is meant (s) */ flash: 0.3,
} as const;
/** a stroke of hers: a lie, or meant, and then for which part of him */
export interface Stroke { true: boolean; at: 'head' | 'arm' | 'leg' }
const PLACES = ['head', 'arm', 'leg'] as const;
/** how many lies, and whether the truth comes after them: by his touches in the first bet, and in the second. Drawn, never in turn. The very first is always the plainest one */
type Row = readonly [lies: number, meant: boolean];
const ONE: Row = [1, true], TWO: Row = [2, true], BARE: Row = [1, false];
const ROWS: readonly (readonly Row[])[] = [[ONE, ONE, TWO, BARE], [ONE, TWO, TWO, BARE], [ONE, TWO, TWO, [2, false]]], SECOND: readonly Row[] = [ONE, ONE, TWO, BARE];

const kindOf = (o: Partial<OwnKind>): OwnKind => ({ family: 'hired', zh: '', levels: [1, 20], outline: '', asks: '', speed: SUNG.pace, keep: SUNG.keep, poise: 999, radius: 0.36, height: 1.7, elite: true, attacks: [], hp: 6, ...o }) as OwnKind;
const cut = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, strike: 'arc', from: [0, 3.3], wind: 1, recover: 0.75, cd: 0.1, mul: 0.85, reach: 2.7, arc: 110, lunge: 0.5, knock: 2, lock: 0.1, ...o });
export const CUTS = {
  /** the row: false ones, and mostly one that is meant */ row: cut('row', 'Her sleeve', {}),
  /** the one of a row that is meant, once her eyes have come round to him: only now does the sign over her say what helps. In a false one it says nothing (mmo/hud/target.ts) */ meant: { id: 'meant', does: 'parry' } as const,
  /** without a lie before it: when the first blow is hers, and in the second bet when he has struck honestly and hard */ answer: cut('answer', 'Her answer', { does: 'parry', wind: 0.62, recover: 0.7, mul: 0.75 }),
} as const;

export type SungEvent =
  /** a stroke begins, and one is over */ | { type: 'stroke' | 'past'; stroke: Stroke }
  /** a touch of his, the how-manieth; one of hers; she has caught his blade on hers; she went for nothing */ | { type: 'touch'; n: number } | { type: 'hers' | 'caught' | 'fooled' }
  /** over a table; the lamp swings; the last touch is on its way */ | { type: 'hop' | 'lamp' | 'dark' } | { type: 'won' };
/** a table, and a place to stand on either side of it: she goes over it from one to the other */
export interface Over { a: Vec; b: Vec }
export interface SungSetup {
  bet: 1 | 2; level?: number; at: Vec; /** her own ways over the room's floor, where the ground of the city knows none */ nav?: Nav;
  /** how often he has lost this bet */ tries?: number;
  /** whose the first blow is: he counted the buttons right, or he did not */ first?: 'his' | 'hers';
  tables?: readonly Over[]; /** what the lamp hangs from, how high it hangs over the floor (m), and along which way it swings (rad) */ lamp?: { at: Vec; low: number; yaw: number };
  on?: (e: SungEvent) => void;
}
type Signed = { -readonly [K in keyof Tell]: Tell[K] };
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
const pick = <T>(a: readonly T[], i: number): T => a[Math.min(i, a.length - 1)];

/** what the box at the bottom says after three such cuts in a row (src/play/weak-cuts.ts) */
const HERS = { word: 'Parried', line: 'She parries what you begin. Turn her real cut aside, the one that rings, then strike.' }, READS = { word: 'Parried', line: 'She reads every honest blow. Begin a heavy one, then let it go light.' };
export class SungMind implements Mind {
  readonly look: Shown & { /** where her eyes are, and her head with them: his sword, a place on him, or him */ eyes: 'sword' | 'him' | Stroke['at']; /** 1 as a stroke begins that is meant, and out in SUNG.flash: her bracelets (in the first bet) and her glasses catch the light */ flash: number } = { stance: 'waits', eyes: 'him', flash: 0 };
  readonly dogged = true; readonly stays = true; readonly looms = 3;
  /** while she is led and does not fight */ acts: { stance: string; at?: Vec; pace?: number; face?: Vec } | null = null;
  /** s she is open for, and s she still goes for a blow that never came */ open = 0; fooledT = 0;
  /** s that she stands there open and is not: her eyes are on his sword */ bluff = 0; private bluffed = 0;
  /** s she has stood there since her last stroke, and until when her eyes are on his sword */ private stood = 0; private until = 0; /** her eyes were on his sword as he began the heavy blow he is in */ private sees = false;
  /** the row she is in: which stroke is on its way, and for how long yet of how long (s) */ row: { strokes: Stroke[]; i: number; left: number; of: number } | null = null;
  /** over a table */ hop: { from: Vec; to: Vec; t: number } | null = null;
  private wait: number; private hopT = 2; /** the side of a table she makes for, to go over it */ private makes: { near: Vec; far: Vec } | null = null; /** s that she keeps out of his way */ private shy = 0; private n = 0; private saw: Act | null = null; private meant: Stroke['at'] = 'leg'; private owes = false; /** how many blows of his she has caught since her last mistake, in the second bet */ caught = 0; private caughtAt = -9; private fell = 0;
  constructor(readonly f: Foe, readonly b: Grip, readonly w: SungFight) { this.wait = 0.9; if (w.o.bet === 2) this.shy = SUNG.keeps[0]; }
  private get far(): number { return flat(this.f.pos, this.f.fight.hero.pos); }
  get swivel(): number { return 9; }
  /** the stroke on its way */ get stroke(): Stroke | null { return this.row ? this.row.strokes[this.row.i] : null; }
  private get second(): boolean { return this.w.o.bet === 2; }

  tick(): void {
    const { f, b, look } = this, { act } = f; look.flash = Math.max(0, look.flash - DT / SUNG.flash);
    if (this.acts) { look.stance = this.acts.stance; look.eyes = 'him'; return; }
    if (f.st === 'broken' || f.st === 'stagger' || f.st === 'down') b.enter('fight');
    this.open = Math.max(0, this.open - DT); this.fooledT = Math.max(0, this.fooledT - DT); this.shy = Math.max(0, this.shy - DT); this.hopT = Math.max(0, this.hopT - DT);
    if (this.bluff > 0 && (this.bluff -= DT) <= 0) this.comes();
    if (!this.looksOut || !this.stands || act) this.stood = 0; else { if (!this.stood) this.until = f.fight.rng.range(SUNG.watch.from, SUNG.watch.to); if (!this.w.lying) this.stood += DT; }
    if (act !== this.saw) { this.saw = act; this.row = null; if (act) this.begins(act); }
    const s = this.stroke; look.eyes = s ? (s.true ? s.at : 'sword') : this.bluff > 0 || this.watches ? 'sword' : 'him';
    look.stance = this.hop ? 'hops' : this.fooledT > 0 ? 'fooled' : this.open > 0 || this.bluff > 0 ? 'open' : this.w.paid > 0 ? 'pays' : 'waits';
  }
  /** the second bet, once he has a touch: she knows now what he does */ private get looksOut(): boolean { return this.second && this.w.touches > 0 && this.w.state === 'on' && !this.acts; }
  /** she stands there and has her eyes on his sword: she would see a lie */ get watches(): boolean { return this.looksOut && this.stands && !this.f.act && this.stood < this.until; }
  /** he begins a heavy blow: what she sees of it is settled now */ begun(): void { this.sees = this.watches; }
  /** the guard was a lie as well: now one that is meant */ private comes(): void { this.bluff = 0; this.owes = true; this.wait = SUNG.bluff.comes; }
  /** what this row is made of, as she lifts her arm */
  private begins(act: Act): void {
    const { rng } = this.f.fight, rows = this.second ? SECOND : pick(ROWS, this.w.touches), [lies, meant] = act.a.id === 'answer' ? ([0, true] as Row) : this.n++ ? rows[Math.floor(rng.next() * rows.length)] : ONE;
    const places = PLACES.filter((p) => p !== this.meant), at = places[Math.floor(rng.next() * places.length)], false_ = Array.from({ length: lies }, (): Stroke => ({ true: false, at: PLACES[Math.floor(rng.next() * 3)] })); if (meant) this.meant = at;
    this.row = { strokes: meant ? [...false_, { true: true, at }] : false_, i: 0, left: act.tell.strikeAt - this.f.fight.time, of: act.tell.strikeAt - act.tell.t0 }; this.starts();
  }
  private starts(): void { const stroke = this.stroke!; this.look.eyes = stroke.true ? stroke.at : 'sword'; if (stroke.true) this.look.flash = 1; this.w.tell({ type: 'stroke', stroke }); }
  /** The fight knows one blow for the whole row. So the sign, and what he learns of her, get the stroke that is on its way now, and when it lands */
  private signs(act: Act, left: number): void { if (this.stroke!.true) act.a = { ...act.a, ...CUTS.meant }; Object.assign(act.tell as Signed, { attack: act.a, t0: this.f.fight.time, strikeAt: this.f.fight.time + left }); }
  during(_act: Act, left: number): void { if (this.row) this.row.left = left; }
  /** The strokes after the first: all of them in the one blow the fight knows of. Its warning is the first one's, which is a lie */
  strike(act: Act): boolean {
    const { row, b, f, w } = this; if (!row) { act.over = true; return true; }
    if (act.t > 0) { row.left -= DT; (act.tell as Signed).strikeAt = f.fight.time + row.left; } if (row.left > 1e-6) return true;
    const s = row.strokes[row.i]; w.tell({ type: 'past', stroke: s });
    if (!s.true && row.i < row.strokes.length - 1) { row.i++; row.of = row.left = w.gap; act.dashed = act.t + w.gap; this.starts(); this.signs(act, w.gap); return true; }
    // (a step in with the one that is meant: whoever only stood back from the false one is still in her reach)
    if (s.true) { act.tell.at = { ...f.pos }; act.tell.yaw = f.facing; act.hit = b.sweep(act.a, act.tell, f.pos, act.a.reach); }
    act.dashed = act.t; act.over = true; this.row = null; this.wait = Math.max(this.wait, this.looksOut ? SUNG.watch.breath : pick(SUNG.breath, w.o.bet - 1) * (s.true ? 1 : 0.5)); return true;
  }
  /** between two strokes she turns after him, a little */
  aims(): void { const { f, b, row } = this; if (row && row.i > 0) { b.face(f.fight.hero.pos, 4); const d = this.far, v = Math.min(4, (d - 1.9) * 4); if (d > 1.9) b.shove(Math.sin(f.facing) * v, Math.cos(f.facing) * v); } }
  /** the one that was meant met his blade, or air */
  parried(near: boolean): void { if (near) this.opens(SUNG.open.parry); }
  slipped(): void { this.opens(SUNG.open.slip); }
  private opens(secs: number): void {
    if (!this.second && this.bluffed < pick(SUNG.bluff.times, this.w.touches)) { this.bluffed++; this.bluff = this.f.fight.rng.range(SUNG.bluff.secs[0], SUNG.bluff.secs[1]); this.wait = this.bluff + 1; return; }
    if (!this.second) this.open = secs; this.wait = Math.max(this.wait, secs + 0.2); }
  /** she stands there with her point down, and the first blow is his */
  offers(): void { this.open = 6; this.wait = 6; }
  /** and hers: at once, with nothing before it */
  strikes(): void { this.owes = true; this.wait = 0.5; }
  /** he began a heavy blow and let it go (moves/arts/false-cut.ts) */
  fooled(): void {
    const { row, b, w } = this; if (!this.second || w.state !== 'on' || this.hop) return;
    // (while she keeps out of his way she is going already, and no heavy blow holds her)
    if (this.shy > 0) return;
    // (her eyes were on his sword: she has seen that it is none)
    if (this.sees) { this.sees = false; this.caught++; this.caughtAt = this.f.fight.time; w.tell({ type: 'caught' }); if (!this.f.act) { this.owes = true; this.wait = Math.min(this.wait, 0.25); } return; }
    // (one that is meant and nearly there: she does not see what he pretends)
    if (row && row.strokes[row.i].true && row.left < SUNG.meant) return;
    if (this.f.act) { b.drop(); b.enter('fight'); } this.row = null; this.fooledT = SUNG.fooled; w.tell({ type: 'fooled' }); if (w.touches >= SUNG.touches - 1) w.darkens();
  }
  blow(b: Blow) {
    const { w } = this, soft = w.state === 'on' && !b.bolt && (this.second ? this.fooledT > 0 : this.open > 0);
    if (soft) { this.open = this.fooledT = this.caught = 0; w.touched(); return { amount: 0, poise: 0, knock: 0 }; }
    // (nobody is to stand before her for good: she has caught so many that she looks for the lie in an honest one)
    if (this.falls && !b.bolt) { this.caught = 0; this.fell++; if (w.touches >= SUNG.touches - 1) w.darkens(); else w.touched(); return { amount: 0, poise: 0, knock: 0 }; }
    // (everything else she has on her sword. In the second bet an honest heavy blow is answered)
    if (w.state === 'on' && !this.acts) { w.tell({ type: 'caught' }); if (this.bluff > 0) this.comes(); if (this.second && !b.bolt && this.f.fight.time - this.caughtAt >= SUNG.shows.apart) { this.caught++; this.caughtAt = this.f.fight.time; } if (this.second && b.heavy && !this.f.act) { this.owes = true; this.wait = Math.min(this.wait, 0.1); } }
    return { amount: 0, poise: 0, knock: 0, blocked: true, ...(!this.acts && { weak: this.second ? READS : HERS }) };
  }
  /** she would take a plain blow for a lie now */ get falls(): boolean { return this.second && this.w.state === 'on' && !this.acts && !this.hop && this.caught >= pick(SUNG.shows.falls, this.fell); }
  /** she stands and lets him come: no table, no money, no stroke of hers on its way */ get stands(): boolean { return this.shy <= 0 && !this.hop && !this.row && this.fooledT <= 0 && this.w.paid <= 0; }
  /** a touch: she gives ground, and the room pays */
  gives(): void {
    const { f, b } = this, h = f.fight.hero.pos, d = this.far || 1; this.wait = SUNG.paid; this.owes = false; this.bluff = this.bluffed = 0; if (f.act) { b.drop(); b.enter('fight'); } this.row = null;
    b.shove(((f.pos.x - h.x) / d) * 4.5, ((f.pos.z - h.z) / d) * 4.5); if (this.second) { this.hopT = 0; this.shy = pick(SUNG.keeps, this.w.touches); }
  }
  slips(): boolean { return false; }
  last(): boolean { return true; }

  /** a table she can be over before he is there: the side near her, and the far one */
  private table(): { near: Vec; far: Vec } | null {
    const { f } = this, h = f.fight.hero.pos; let best: { near: Vec; far: Vec } | null = null, bs = 6;
    for (const { a, b } of this.w.o.tables ?? []) for (const [near, far] of [[a, b], [b, a]]) { const d = flat(near, f.pos), s = d - 0.5 * flat(far, h) + (flat(near, h) < 1.2 ? 4 : 0); if (d < 6 && s < bs && flat(far, h) > 2.6) { bs = s; best = { near, far }; } }
    return best;
  }
  fight(): boolean {
    const { f, b, w } = this, h = f.fight.hero.pos;
    if (this.acts) { const { at, pace = 1.3, face } = this.acts, d = at ? flat(at, f.pos) : 0; if (at && d > 0.04) { b.face(at, 6); b.step((at.x - f.pos.x) / d, (at.z - f.pos.z) / d, Math.min(pace, d * 30)); } else if (face) b.face(face, 5); return true; }
    if (w.state !== 'on') { b.face(h, 4); return true; }
    b.face(h, 7); const d = this.far;
    if (this.fooledT > 0 || ((this.open > 0 || this.bluff > 0) && !this.second)) return true;
    // the tables: after a touch, and now and then when he has come close
    if (this.second && (w.touches > 0 || this.shy > 0) && (this.makes || (this.hopT <= 0 && (this.shy > 0 ? d < 4.5 : d < 2.2)))) {
      this.makes ??= this.table();
      if (this.makes) {
        const { near, far } = this.makes; if (flat(near, f.pos) >= 0.45) { if (!b.go(near, SUNG.pace * 1.7)) this.makes = null; return true; }
        this.makes = null; this.hopT = this.shy > 0 ? 1.4 : SUNG.hop.rest; this.hop = { from: { ...f.pos }, to: { ...far, y: f.pos.y }, t: 0 }; w.tell({ type: 'hop' }); return true;
      }
      this.hopT = 1;
    }
    if (this.shy > 0) { if (d < 3.4) b.step((f.pos.x - h.x) / (d || 1), (f.pos.z - h.z) / (d || 1), SUNG.pace * 0.8); return true; }
    if ((this.wait -= DT) > 0) { if (d < 2) b.step((f.pos.x - h.x) / (d || 1), (f.pos.z - h.z) / (d || 1), 1.2); else if (d > 3.6) b.go(h, SUNG.pace); return true; }
    if (d > SUNG.keep + 0.4) { b.go(h, SUNG.pace); return true; }
    // (with a table between them neither can strike: she comes round it)
    if (b.ask(this.owes ? 'answer' : 'row')) { this.owes = false; this.wait = 0; } else if (!f.fight.clear(f.chest, { x: h.x, y: h.y + 1.2, z: h.z })) b.go(h, SUNG.pace); return true;
  }
  /** through the air by herself, and over whatever stands there */
  move(): boolean {
    const p = this.hop; if (!p) return false; p.t += DT; const u = Math.min(1, p.t / SUNG.hop.secs), { from, to } = p;
    this.b.put({ x: from.x + (to.x - from.x) * u, y: from.y + 4 * SUNG.hop.high * u * (1 - u), z: from.z + (to.z - from.z) * u }); if (u >= 1) this.hop = null; return true;
  }
}

/** His lie: only this one art, and only against her second bet. (He has it for good when the step is done: story/lessons.json) */
class Lies implements MoveLayer {
  readonly own: Moves; private held = false;
  constructor(readonly w: SungFight, readonly inner: MoveLayer | null) { this.own = new Moves(w.fight, { does: (id) => id === 'false-cut' && w.o.bet === 2 && w.state === 'on' }); }
  /** he is in the part of a heavy blow that can still be let go */
  get lie(): boolean { const { act: a, melee } = this.w.fight.fighter; return !!a && !a.kill && !a.grab && (a.move === WEAPONS[melee].heavy || a.move.id === 'launch') && a.t < (a.move.commit?.[0] ?? a.move.wind); }
  /** it goes up more slowly than against anybody else, so that there is time to let it go */
  private lingers(): void { const { act: a } = this.w.fight.fighter; if (!a || a.t < 0 || !this.lie || this.w.o.bet !== 2 || this.w.state !== 'on') return; const own = a.move.commit?.[0] ?? a.move.wind; if (own < SUNG.lie) a.t -= DT * (1 - own / SUNG.lie); }
  hands(c: FightControls, look: Look): FightControls {
    // (a thumb has one button for both: held down it is the heavy blow, and letting go of it lets go of the blow)
    const down = c.isHeld('attack'), goes = this.w.fight.thumb && this.lie && this.held && !down; this.held = down; if (!this.lie) this.w.lying = false; else { if (!this.w.lying) { this.w.lying = true; this.w.mind.begun(); } this.w.lesson(); }
    if (goes) this.own.hands({ move: c.move, isHeld: () => false, heldFor: () => 0, consume: (a) => a === 'attack' }, look); else this.own.hands(c, look); this.lingers();
    return this.inner?.hands(c, look) ?? c;
  }
  after(look: Look): void { this.inner?.after(look); this.own.after(); }
  meets(tell: Tell, mul: number, d: Vec, heavy: boolean): boolean { return this.inner?.meets(tell, mul, d, heavy) ?? false; }
  may(what: 'drop'): boolean { return this.inner?.may(what) ?? false; }
}

export class SungFight {
  state: 'on' | 'won' | 'lost' = 'on'; /** his */ touches = 0; readonly foe: Foe; mind!: SungMind; readonly gap: number;
  /** he is in the part of a heavy blow that can still be let go */ lying = false;
  /** s that money still goes round after a touch */ paid = 0;
  /** the lamp, while it swings: how far out it is now (m, along its way), and how far it still goes */ swing: { t: number; far: number; out: number } | null = null; private struck = 0;
  /** how it is done, shown on the screen: not now; that he is to begin a heavy blow; that he is to let it go */ how: 'no' | 'begin' | 'let go' = 'no'; private first: number = SUNG.shows.first;
  private readonly lies: Lies; private readonly before: MoveLayer | null; private gone = false;
  constructor(readonly fight: Fight, readonly o: SungSetup) {
    const n = o.tries ?? 0, ease = pick(SUNG.eases, n); this.gap = pick(SUNG.gap, n) + (o.bet === 2 ? SUNG.silent : 0);
    const attacks = [{ ...CUTS.row, wind: pick(SUNG.wind, n), mul: CUTS.row.mul * ease }, { ...CUTS.answer, mul: CUTS.answer.mul * ease }];
    this.foe = fight.spawn('cleaver_boy', o.level ?? 9, o.at, { own: kindOf({ id: 'sung', name: 'Lady Sung', attacks, mind: (f, b) => (this.mind = new SungMind(f, b, this)) }), committed: true, nav: o.nav }); this.foe.warden = true; /* (the gold plate with the crown; it says no more about a lie than before) */
    this.before = fight.moves; this.lies = new Lies(this, fight.moves); fight.moves = this.lies; this.foe.wake();
    this.lies.own.listen((e) => { if (this.gone) return; if (e.type === 'evade' && e.tell.foe === this.foe) this.mind.slipped(); else if (e.type === 'hurt' && e.tell.foe === this.foe) this.tell({ type: 'hers' }); });
    if (o.first === 'his') this.mind.offers(); else if (o.first === 'hers') this.mind.strikes();
  }
  tell(e: SungEvent): void { this.o.on?.(e); }
  /** what to press, while it would do something. (A thumb has one button for both blows, and the screen shows it no key: the words say it all) */
  get offer(): { text: string; press: 'attack' | 'heavy' } | null {
    const { how, fight: { thumb } } = this; if (how === 'no') return null;
    return how === 'begin' ? { text: thumb ? 'Hold the sword button: a heavy blow' : 'Begin a heavy blow', press: 'heavy' } : { text: thumb ? 'Let go: it turns light' : 'Let it go into a light one', press: 'attack' };
  }
  /** he has begun a heavy blow near her, and is being shown how: now the second half of it */
  lesson(): void { if (this.how === 'let go' || !this.learns || flat(this.foe.pos, this.fight.hero.pos) > 3.6) return; this.how = 'let go'; this.fight.slow(SUNG.lesson.k, SUNG.lesson.secs); }
  /** he is being shown how */ private get learns(): boolean { return this.o.bet === 2 && this.state === 'on' && (this.first > 0 || this.mind.caught >= SUNG.shows.again); }
  private shows(): void {
    if (this.o.bet !== 2) return; if (this.how === 'let go') { if (this.lies.lie) return; this.how = 'no'; this.first = 0; }
    // (with a thumb the heavy blow comes after a light one, and by then her arm may be up: the second half is shown all the same)
    const wants = this.learns && this.mind.stands && !this.mind.watches; this.how = wants ? 'begin' : 'no'; if (wants) this.first = Math.max(0, this.first - DT);
  }
  touched(): void {
    this.touches++; this.paid = SUNG.paid; this.fight.freeze(7, this.foe); this.mind.gives(); this.tell({ type: 'touch', n: this.touches });
    if (this.touches >= SUNG.touches) { this.state = 'won'; this.tell({ type: 'won' }); } else if (this.o.bet === 2 && this.touches === 1 && this.o.lamp) { this.swing = { t: 0, far: SUNG.lamp.far, out: 0 }; this.tell({ type: 'lamp' }); }
  }
  /** the third one is on its way, and never gets there */
  darkens(): void { this.state = 'won'; this.tell({ type: 'dark' }); }
  /** where the lamp is now */
  get lampAt(): Vec | null {
    const { lamp } = this.o; if (!lamp) return null; const long = lamp.at.y - lamp.low, out = this.swing?.out ?? 0, a = Math.asin(Math.max(-0.9, Math.min(0.9, out / long)));
    return { x: lamp.at.x + Math.sin(lamp.yaw) * Math.sin(a) * long, y: lamp.at.y - Math.cos(a) * long, z: lamp.at.z + Math.cos(lamp.yaw) * Math.sin(a) * long };
  }
  tick(): void {
    this.paid = Math.max(0, this.paid - DT); this.swings(); if (this.state !== 'on') return;
    this.shows();
    this.mind.aims(); this.foe.hp = Math.max(1, Math.round(this.foe.maxHp * (1 - this.touches / SUNG.touches)));
    if (this.fight.fighter.down || !this.fight.fighter.alive) this.state = 'lost';
  }
  private swings(): void {
    const s = this.swing, L = SUNG.lamp; if (!s) return; s.t += DT; s.far *= L.dies ** DT; const u = (s.t / L.period) * Math.PI * 2; s.out = s.far * Math.sin(u); this.struck -= DT;
    const at = this.lampAt!, h = this.fight.hero.pos; if (this.state !== 'on' || this.struck > 0 || s.far < 1 || flat(at, h) > L.near || at.y > h.y + 1.9) return;
    const way = Math.cos(u) > 0 ? 1 : -1, { yaw } = this.o.lamp!; if (this.fight.fighter.scathe('the lamp', L.hurts, { x: Math.sin(yaw) * way, y: 0, z: Math.cos(yaw) * way }, 3, 'flinch')) this.struck = 1.2;
  }
  /** nothing of hers stays; she herself does, if she `stays` */
  stop(stays = false): void { this.gone = true; this.lies.own.end(); if (this.fight.moves === this.lies) this.fight.moves = this.before; if (!stays && !this.foe.gone) this.fight.remove(this.foe); }
}
