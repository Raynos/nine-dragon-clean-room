// Siu of the Kite Roofs (story-v2/missions/m16-m20.md, M16, part 3): the rules of his fight, with no renderer. Level 16. One stage, and it runs: he keeps
// between Tao and the cable, going backwards from post to post, and every blow that counts drives him one further.
//   Hooks closed   he is about to strike, two quick ones. Turned aside, he is driven; and after the second he is open for a moment.
//   Hooks open     he wants the sword: a plain cut is caught, and he tugs Tao towards the edge and strikes. The False Cut finds nobody holding anything.
//   Off the post   he goes up one and comes down again where Tao stands: his shadow stops just before he does. This is how it is done.
//   A string       every ten seconds or so a glass string swings across, from the side the red kite leans.
//   The last post  both hooks crossed, and nothing gets through from the front. From above it takes one.
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../../foes/mind';
import { M } from '../../metrics';

const DT = M.tick;
export const SIU = {
  /** from one post to the next: so long (s), and so high over the boards (m); and he stands so long before he does anything (s) */ leap: 0.85, high: 1.15, stands: 0.55,
  /** s his hooks stay open before he gives up waiting and strikes */ lures: 2.4, /** so long is he open: after his second blow, when he was fooled, and after he came down */ open: { struck: 0.95, fooled: 1.7, fell: 1.3 },
  /** he has the sword: s Tao can do nothing but step, and how far (m) in how long (s) he is tugged */ caught: 0.7, tugs: 1.5, over: 0.28, /** and from the catch on he waits so long (s) before he strikes: the sign for it comes when Tao's hands are his own again */ after: 1, /** s out of reach before he comes to him by way of the post */ bored: 2.4,
  /** s between two strings; so far along the ridge from where it is held it finds somebody (m) */ string: 10, wide: 3.4,
  /** up on the post for so long (s) before the warning begins, and how high (m) */ up: 0.5, /** at the last one: s without a try until somebody shows how it is done */ shows: 9,
  /** so near he strikes (m), and so far off he waits */ near: 2.7, eases: [1, 0.75, 0.5],
} as const;
const blow = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, strike: 'arc', from: [0, 3], wind: 1, recover: 0.4, cd: 0.1, mul: 1, reach: 2.6, arc: 130, lock: 0.15, ...o });
export const SIU_BLOWS: Readonly<Record<'snap' | 'back' | 'fall' | 'string', Attack>> = {
  snap: blow('snap', 'Closed hooks', { does: 'parry', wind: 0.85, recover: 0.12, mul: 0.6, lunge: 0.7, knock: 2, then: 'back' }),
  back: blow('back', 'And back', { does: 'parry', wind: 0.55, recover: 0.4, mul: 0.6, lunge: 0.7, knock: 3, chained: true }),
  fall: blow('fall', 'Off the post', { does: 'dodge', strike: 'ring', from: [0, 30], wind: 1.25, recover: 0.4, mul: 0.95, reach: 1.7, arc: 360, heavy: true, knock: 5, lock: 0.4 }),
  string: blow('string', 'Glass string', { does: 'dodge', strike: 'ring', from: [0, 60], wind: 1.3, recover: 0.1, mul: 0.35, reach: 30, arc: 360, heavy: true, knock: 2, lock: 0 }),
};
export type SiuEvent = { type: 'caught' | 'fooled' | 'bounces' | 'crossed' | 'shows' | 'drop' | 'beaten' } | /** off to that post */ { type: 'driven'; post: number } | /** he is up on it; his shadow has stopped */ { type: 'up' | 'stops' } | /** the red kite leans: from which side the string comes (1: from the right of the way he goes) */ { type: 'leans' | 'string'; side: 1 | -1 };
export interface SiuSetup {
  /** where he stands at each post, the last one first, and how high the posts are over the boards (m) */ posts: readonly Vec[]; high: number; /** the tops themselves: he takes the nearest, if one is near */ tops?: readonly Vec[];
  /** the way across the ridge there (a unit): he tugs to the open side */ across(at: Vec): { x: number; z: number };
  tries?: number; on?: (e: SiuEvent) => void;
}
type Mood = 'leaps' | 'waits' | 'closed' | 'open' | 'up' | 'fooled' | 'crossed';

/** what the box at the bottom says after three such cuts in a row (src/play/weak-cuts.ts) */
const CLOSED = { word: 'Blocked', line: 'Closed hooks stop your blade. Turn both his strikes aside, then cut.' }, OPEN = { word: 'Caught', line: 'Open hooks catch a plain cut. Begin a heavy blow and let it go light.' };
const CROSSED = { word: 'Blocked', line: 'Nothing gets through crossed hooks from the front. Come down on them from above.' };
export class Siu implements Mind {
  readonly look: Shown = { stance: 'closed', k: 0 }; readonly dogged = true; readonly looms = 9; readonly swivel = 9; readonly stays = true;
  /** which post he keeps, 0 is the last */ post: number; mood: Mood = 'leaps'; /** s he is open */ open = 0; /** the string on its way: 0 to 1, or -1; and from which side */ swings = -1; side: 1 | -1 = 1;
  private t = 0; private n = 0; private since = 0; private tried = 0; private begun = false; private from: Vec | null = null; private saw: Act | null = null; private struckBy = 0; private holds = 0; private readonly floors: number[];
  constructor(readonly f: Foe, private readonly b: Grip, readonly o: SiuSetup) {
    this.post = o.posts.length - 1; this.floors = o.posts.map((_, i) => Math.ceil((f.maxHp * (i + 1)) / o.posts.length));
    f.fight.on((e) => { if (e.type === 'parry' && e.tell.foe === f && (e.tell.attack.id === 'snap' || e.tell.attack.id === 'back')) this.turned(); }, f);
  }
  get last_(): boolean { return this.post === 0; }
  private get hero(): Vec { return this.f.fight.hero.pos; }
  private get far(): number { return Math.hypot(this.hero.x - this.f.pos.x, this.hero.z - this.f.pos.z); }
  private get at(): Vec { return this.o.posts[this.post]!; }
  /** (whoever lies in the net under the eaves is left alone until he is up again) */ private get up(): boolean { return this.hero.y > this.at.y - 1.5; }
  private tell(e: SiuEvent): void { this.o.on?.(e); }
  private to(mood: Mood, holds = 0): void { this.mood = mood; this.t = 0; this.holds = holds; }
  private begins(): void { const k = SIU.eases[Math.min(this.o.tries ?? 0, SIU.eases.length - 1)]!; this.f.change(Object.values(SIU_BLOWS).map((a) => ({ ...a, mul: a.mul * k })), 3, 0); }
  /** a blow that counted: one post further, or the last one, crossed */
  private driven(): void {
    if (this.last_ || this.mood === 'leaps') return; this.b.drop(); this.open = 0; this.swings = -1; this.post--; this.n = 0; this.f.hp = Math.min(this.f.hp, this.floors[this.post]!); this.from = { ...this.f.pos }; this.to('leaps'); this.tell({ type: 'driven', post: this.post });
  }
  /** his blow met a blade */
  private turned(): void { if (!this.last_) this.struckBy = 2; }

  tick(): void {
    const { f } = this, { act } = f; if (!this.begun) { this.begun = true; this.begins(); this.from = { ...f.pos }; this.to('leaps'); }
    this.t += DT; this.since += DT; if (this.struckBy > 0 && --this.struckBy === 0) this.driven();
    if (this.open > 0 && (this.open = Math.max(0, this.open - DT)) <= 0) this.to('waits');
    if (this.saw && act !== this.saw) { const was = this.saw; this.saw = null; this.over(was); }
    if (act && act !== this.saw) this.saw = act;
    if (this.last_ && this.mood === 'crossed' && (this.tried += DT) > SIU.shows) { this.tried = 0; this.tell({ type: 'shows' }); }
    this.look.stance = this.open > 0 ? 'opened' : this.last_ && this.mood !== 'leaps' ? 'crossed' : this.mood === 'open' ? 'hooks_open' : this.mood === 'up' ? 'on_post' : this.mood === 'leaps' ? 'leaps' : 'hooks_closed'; this.look.k = this.mood === 'leaps' ? Math.min(1, this.t / SIU.leap) : this.swings; this.look.spent = this.open > 0;
  }
  private over({ a, tell }: Act): void {
    if (a.id === 'string') { this.swings = -1; this.since = 0; return; } if (this.mood === 'leaps' || !tell.struck) return;
    if (a.id === 'back' && !this.last_) { this.open = SIU.open.struck; return; } if (a.id === 'fall') { this.open = SIU.open.fell; /* (whom he has knocked down may get up before a string comes) */ this.since = Math.min(this.since, SIU.string - 3); return; } if (a.id === 'back') this.to('crossed');
  }

  fight(): boolean {
    const { f, b } = this, h = this.hero, d = this.far; b.face(h, this.open > 0 ? 2 : 9); if (this.mood === 'leaps' || this.open > 0) return true;
    // (a pause runs only while no blow is under way: here he is in none)
    if (!this.up && this.mood !== 'up') { this.t = 0; return true; }
    if (this.since > SIU.string && this.mood !== 'up') { b.rest('string', 0); if (b.ask('string', { blind: true, far: true })) { this.swings = 0; this.side = this.side === 1 ? -1 : 1; this.tell({ type: 'leans', side: this.side }); } return true; }
    if (this.mood === 'waits') {
      if (this.t < SIU.stands) return true; if (this.last_) { this.to('crossed'); this.tell({ type: 'crossed' }); return true; }
      // closed, open, off the post, and so on: each of the three at the first posts already
      const what = (['closed', 'open', 'up'] as const)[(this.n++ + (this.o.posts.length - 1 - this.post)) % 3]!; if (what === 'up') this.rises(); else this.to(what); return true;
    }
    if (this.mood === 'up') { if (this.t > SIU.up) { b.rest('fall', 0); b.ask('fall', { blind: true, far: true }); } return true; }
    if (this.t < this.holds || (this.mood === 'open' && this.t < SIU.lures)) return true;
    if (this.mood === 'crossed' && this.t < 2.6) return true;
    if (d < SIU.near) { b.rest('snap', 0); b.ask('snap'); } else if (this.mood === 'open') this.to('closed'); else if (this.mood === 'closed' && this.t > SIU.bored) this.rises();
    return true;
  }
  private rises(): void { this.to('up'); this.from = { ...this.f.pos }; this.tell({ type: 'up' }); }
  /** from post to post, and up on one: through the air, and nobody is in his way there */
  move(): boolean {
    const { b, f, from } = this, step = this.t / SIU.leap;
    if (this.mood === 'leaps' && from) { const to = this.at, k = Math.min(1, step); b.put({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k + 4 * SIU.high * k * (1 - k), z: from.z + (to.z - from.z) * k }); if (k >= 1) { this.from = null; this.to('waits'); } return true; }
    if (this.mood === 'up' && from) {
      const { act } = f, left = act?.a.id === 'fall' ? act.tell.strikeAt - f.fight.time : 9, near = (this.o.tops ?? []).map((p) => ({ p, d: Math.hypot(p.x - from.x, p.z - from.z) })).sort((a, b) => a.d - b.d)[0], on = near && near.d < 5 ? near.p : null, k = Math.min(1, this.t / SIU.up), top = { x: from.x + ((on?.x ?? from.x) - from.x) * k, y: on?.y ?? from.y + this.o.high, z: from.z + ((on?.z ?? from.z) - from.z) * k }, s = act?.tell.spot;
      if (left < 0.24 && s) { const q = Math.max(0, Math.min(1, 1 - left / 0.24)); b.put({ x: top.x + (s.x - top.x) * q, y: top.y + (s.y - top.y) * q, z: top.z + (s.z - top.z) * q }); } else b.put({ x: top.x, y: from.y + (top.y - from.y) * k, z: top.z }); return true;
    }
    return false;
  }
  aim(act: Act): boolean {
    const { tell, a } = act; if (a.id === 'string') { const n = this.o.across(this.hero), p = this.hero; tell.at = { x: p.x + n.x * 5 * this.side, y: p.y, z: p.z + n.z * 5 * this.side }; tell.to = { x: p.x - n.x * 5 * this.side, y: p.y, z: p.z - n.z * 5 * this.side }; return true; }
    if (a.id !== 'fall') return false; const g = this.f.fight.heroGround; tell.spot = { x: g.x, y: g.y, z: g.z }; tell.at = { ...tell.spot }; return true;
  }
  during(act: Act, left: number): void { if (act.a.id === 'string') this.swings = Math.max(0, 1 - left / SIU_BLOWS.string.wind); if (act.a.id === 'fall' && left < (act.a.lock ?? 0) && left > (act.a.lock ?? 0) - DT * 1.5) this.tell({ type: 'stops' }); }
  strike(act: Act): boolean {
    const { f, b } = this, { fight } = f, { id } = act.a, h = fight.hero.pos;
    if (id === 'string') { act.over = true; this.tell({ type: 'string', side: this.side }); const { at, to } = act.tell, m = { x: (at.x + to!.x) / 2, z: (at.z + to!.z) / 2 }; if (Math.hypot(h.x - m.x, h.z - m.z) < SIU.wide && h.y - at.y < 1.9) { const n = this.o.across(h); fight.fighter.hurt(act.tell, f.damageMul(act.a), { x: -n.x * this.side, y: 0, z: -n.z * this.side }, act.a.knock ?? 0, true); } return true; }
    if (id !== 'fall') return false;
    act.over = true; const s = act.tell.spot!; b.put({ ...s }); this.from = null; this.to('waits'); b.sweep(act.a, act.tell, s, act.a.reach); return true;
  }
  parried(): void { if (this.f.st === 'stagger') this.b.enter('fight'); }
  /** the False Cut (src/moves/arts/false-cut.ts): he shuts his hooks on nothing */
  fooled(): void { if (this.mood !== 'open' || this.last_) return; this.to('fooled'); this.open = SIU.open.fooled; this.tell({ type: 'fooled' }); }

  blow(b: Blow) {
    const none = { amount: 0, poise: 0, knock: 0, blocked: true };
    if (this.mood === 'leaps') return none;
    if (this.last_) { if (!b.drop) { this.tell({ type: 'bounces' }); return { ...none, weak: CROSSED }; } this.tell({ type: 'drop' }); return { amount: this.f.hp, poise: 0, knock: 0 }; }
    if (this.open > 0 || b.drop) { this.struckBy = Math.max(this.struckBy, 1); return { amount: Math.max(1, this.f.hp - this.floors[this.post - 1]!), poise: 0, knock: 0 }; }
    if (this.mood === 'open' && !b.bolt) this.catches(); else this.tell({ type: 'bounces' });
    return { ...none, weak: this.mood === 'open' ? OPEN : CLOSED };
  }
  /** a plain cut into open hooks: he has the sword, tugs, and closes them */
  private catches(): void {
    const { f, o } = this, { fight } = f, n = o.across(this.hero); this.tell({ type: 'caught' }); (fight.moves as { bind?(s: number): void } | undefined)?.bind?.(SIU.caught); fight.fighter.step(Math.atan2(n.x, n.z), SIU.tugs, SIU.over); this.to('closed', SIU.after);
  }
  struck(): void { /* what counts is said in `blow` */ }
  slips(): boolean { return false; }
  last(): boolean { quits(this.f); this.look.stance = 'done'; this.swings = -1; this.tell({ type: 'beaten' }); return true; }
  out(): void { this.look.stance = 'done'; this.b.move(); }
}
export const siuKind = (o: SiuSetup, made?: (m: Siu) => void): OwnKind => ({
  id: 'siu', family: 'gang', name: 'Siu', zh: '', levels: [1, 20], outline: 'A thin red jacket zipped to the chin, and a hooked knife in each hand.', asks: 'Parry closed hooks, lie to open ones, and at the last post come from above.',
  hp: 14, speed: 3, keep: 2, poise: 1000, radius: 0.34, height: 1.7, elite: true, attacks: Object.values(SIU_BLOWS), mind: (f: Foe, b: Grip) => { const m = new Siu(f, b, o); made?.(m); return m; },
} as unknown as OwnKind);
/** Siu, there; `foe.wake()` begins it */
export function siuIn(fight: Fight, level: number, at: Vec, facing: number, o: SiuSetup, more: ConstructorParameters<typeof Foe>[5] = {}): { foe: Foe; siu: Siu } {
  let siu!: Siu; const foe = fight.spawn('cleaver_boy', level, at, { ...more, own: siuKind(o, (m) => { siu = m; }), facing, committed: true }); return { foe, siu };
}
