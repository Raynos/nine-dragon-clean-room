// Szeto, who heats the rivets of the steel gangs in Sparrow Town (story-v2/bosses-and-zone.md): the rules of her fight, with no renderer. Level 14. It is dark, and the
// only light is what she throws: every rivet draws a line, lies there for four seconds and shows where the deck is and where it is not.
//   Round one    crossing. She throws from her forge, and he comes to her. One dot goes up, stops, drops back a little: that is the throw.
//   Round two    the forge. One high, one at his feet, then the tongs. A blade turns the high one aside, and it goes where he leans.
//   Round three  the lid. No light at all, and she is up in the steel. He sends what she throws to where he heard her boots.
import type { Weak } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import { M } from '../../metrics';
import type { Attack } from '../data';
import type { Blow, Foe } from '../foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

const DT = M.tick;
export const SZETO = {
  /** s a rivet lies glowing where it fell; m about that place it still finds him */
  glows: 4, /** and so many times as long with the lamps back */ longer: 1.6, finds: 0.95, /** s of a throw's warning in which the rivet flies */ flies: 0.6,
  /** he has crossed when he is so near to her forge (m); the end of round one is a gift of so much of her health */
  crossed: 4.2, crossing: 0.12,
  /** s after a parry in which he may still lean; and so far beside her he may aim (rad), in round two and three */
  lean: 0.35, aside: [0.6, 0.6, 0.5],
  /** s she is open: hit by her own rivet, in round two and three; and after the tongs */
  struck: [0, 3.2, 3.6], after: 1.7, /** her own rivet takes so much of her health */ burns: 0.035,
  /** so shortly after a jump the one at his feet still goes under him (s): a tap is a small hop */ hop: 0.16,
  /** m she keeps from him in round two, and how far from the forge she goes; m/s */
  keeps: 4, home: 4.5, pace: 2.6,
  /** s between two throws, in each round; s from one beam to the next; and after so many throws from above she comes down with the tongs */
  rests: [0.7, 0.55, 1], beam: 0.8, throws: 3, down: 0.45,
  /** what gets through: across the dark, close by, and while she is open */
  far: 0.15, through: 0.4, tells: 1.45,
  /** her health at the end of round two */ lid: 0.45,
  eases: [1.05, 0.72, 0.42],
} as const;
const FORGE: Weak = { word: 'Too far', line: 'She throws from across the dark. Cross the deck to her forge.' }, ABOVE: Weak = { word: 'Too far', line: 'She is up in the steel. Parry a rivet and send it to where you heard her boots.' };
const blow = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, strike: 'ring', from: [0, 60], wind: 1.35, recover: 0.35, cd: 0.2, mul: 0.8, reach: 60, arc: 360, lock: 0, knock: 3, ...o });
export const SZETO_BLOWS: Readonly<Record<'rivet' | 'high' | 'low' | 'dark' | 'tongs', Attack>> = {
  rivet: blow('rivet', 'A rivet', { does: 'dodge', wind: 1.4 }),
  high: blow('high', 'A rivet, high', { does: 'parry', wind: 1.15 }),
  low: blow('low', 'A rivet, at the feet', { does: 'jump', wind: 1.05, mul: 0.6, heavy: true }),
  dark: blow('dark', 'Out of the steel', { does: 'parry', wind: 1.35, mul: 0.75 }),
  tongs: blow('tongs', 'The tongs', { does: 'parry', strike: 'arc', from: [0, 3], wind: 0.95, recover: 0.6, mul: 0.9, reach: 2.5, arc: 120, lunge: 0.8, lock: 0.2 }),
};
/** 'hand': in her tongs, held up. 'flies': on its way. 'lies': where it fell. 'back': sent on by him */
export interface Rivet { how: 'hand' | 'flies' | 'lies' | 'back'; from: Vec; to: Vec; /** s so far, and in all */ t: number; of: number; high: number }
export const rivetAt = ({ from, to, t, of, high }: Rivet): Vec => { const u = Math.min(1, t / of); return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u + 4 * high * u * (1 - u), z: from.z + (to.z - from.z) * u }; };
export type SzetoEvent = /** the dot is up; it leaves; it fell there */ { type: 'dot' | 'throws' } | { type: 'falls'; at: Vec } | /** he turned it aside: towards her, or not */ { type: 'sent'; found: boolean; at: Vec } | /** her boots on a beam; down from it; up again */ { type: 'boots' | 'down' | 'up'; at: Vec } | { type: 'lid' | 'beaten' } | { type: 'round'; round: 2 | 3 };
export interface SzetoSetup { /** on the deck, beside the fire */ forge: Vec; /** where she stands in the steel */ beams: readonly Vec[]; /** which way he leans now (a yaw); null: he does not */ lean?: () => number | null; /** two of the lamps work again: what lies there is seen for longer */ lamps?: boolean; tries?: number; on?: (e: SzetoEvent) => void }
export class Szeto implements Mind {
  readonly look: Shown = { stance: 'forge', k: 1 };
  readonly dogged = true; readonly swivel = 8; readonly looms = 60;
  round: 1 | 2 | 3 = 1; /** s she is open */ open = 0; readonly rivets: Rivet[] = [];
  /** in round three: on a beam, on her way from one to the next, coming down, on the deck */ over: 'deck' | 'beam' | 'moves' | 'falls' = 'deck';
  private wait = 0.4; private t = 0; private n = 0; private up: Rivet | null = null; private saw: Act | null = null; private leans: { left: number; act: Act } | null = null; private from: Vec = { x: 0, y: 0, z: 0 }; private to: Vec = { x: 0, y: 0, z: 0 }; private beam = -1; private begun = false; private flew = -9; private lands: (() => void) | null = null;
  constructor(readonly f: Foe, private readonly b: Grip, readonly o: SzetoSetup) {}
  private get hero(): Vec { return this.f.fight.hero.pos; }
  private get far(): number { return Math.hypot(this.hero.x - this.f.pos.x, this.hero.z - this.f.pos.z); }
  private tell(e: SzetoEvent): void { this.o.on?.(e); }
  private get floor(): number { return this.round === 1 ? Math.ceil(this.f.maxHp * (1 - SZETO.crossing)) : this.round === 2 ? Math.ceil(this.f.maxHp * SZETO.lid) : 0; }
  private begins(): void { const k = SZETO.eases[Math.min(this.o.tries ?? 0, SZETO.eases.length - 1)]!; this.f.change(Object.values(SZETO_BLOWS).map((a) => ({ ...a, mul: a.mul * k })), SZETO.pace, this.floor); }
  /** the end of her tongs, over her head */
  private get hand(): Vec { const { pos, facing } = this.f; return { x: pos.x + Math.sin(facing) * 0.45, y: pos.y + 1.75, z: pos.z + Math.cos(facing) * 0.45 }; }
  private opens(secs: number): void { this.open = secs; this.b.drop(); this.gone(); }
  private gone(): void { if (this.up?.how === 'hand') this.rivets.splice(this.rivets.indexOf(this.up), 1); this.up = null; }

  tick(): void {
    const { f } = this, { act } = f; if (!this.begun) { this.begun = true; this.begins(); }
    if (!f.fight.hero.grounded) this.flew = f.fight.time; this.t += DT; this.wait = Math.max(0, this.wait - DT); if (this.open > 0 && (this.open = Math.max(0, this.open - DT)) <= 0) { this.wait = 0.4; this.n = 0; if (this.round === 3) this.climbs(); }
    for (let i = this.rivets.length - 1; i >= 0; i--) {
      const r = this.rivets[i]!; if (r.how === 'hand') { r.from = r.to = this.hand; continue; } r.t += r.how === 'lies' && this.o.lamps ? DT / SZETO.longer : DT; if (r.how === 'lies' && r.t > SZETO.glows) this.rivets.splice(i, 1);
      else if (r.how === 'back' && r.t >= r.of) this.falls(r, r.to);
    }
    if (this.leans) { const { leans } = this, way = this.o.lean?.() ?? null; if (way !== null) { this.leans = null; this.sent(way); } else if ((leans.left -= DT) <= 0) { this.leans = null; this.drops(); } }
    if (this.saw && act !== this.saw) { const was = this.saw; this.saw = null; this.over_(was); }
    if (act && act !== this.saw) { this.saw = act; if (act.a.id !== 'tongs') { this.up = { how: 'hand', from: this.hand, to: this.hand, t: 0, of: SZETO.flies, high: 0 }; this.rivets.push(this.up); this.tell({ type: 'dot' }); } }
    if (this.round === 1 && Math.hypot(this.hero.x - this.o.forge.x, this.hero.z - this.o.forge.z) < SZETO.crossed) { f.hp = Math.min(f.hp, this.floor); this.next(); }
    this.look.stance = this.open > 0 ? 'open' : this.over === 'moves' || this.over === 'falls' ? 'climbs' : act ? (act.a.id === 'tongs' ? 'strikes' : 'throws') : this.round === 3 ? 'beam' : 'forge'; this.look.k = this.round === 3 ? 0 : 1; this.look.spent = this.open > 0; this.look.spot = null;
  }
  private falls(r: Rivet, at: Vec): void { r.how = 'lies'; r.from = r.to = { ...at }; r.t = 0; this.tell({ type: 'falls', at }); }
  /** that throw, or that blow, is over */
  private over_({ a, tell }: Act): void {
    if (a.id === 'tongs') { if (tell.struck) this.opens(SZETO.after); return; }
    if (!tell.struck) { this.gone(); return; } this.n++; this.wait = SZETO.rests[this.round - 1]!; if (this.round === 3 && !this.leans && this.open <= 0) this.moves();
  }
  /** the rivet he turned aside goes that way: into her, or into the dark */
  private sent(way: number): void {
    const { f, up: r } = this, h = this.hero, to = Math.atan2(f.pos.x - h.x, f.pos.z - h.z), found = Math.abs(angDiff(to, way)) < SZETO.aside[this.round - 1]!; this.up = null; if (!r) return;
    const far = 9, end = found ? { x: f.pos.x, y: f.pos.y + (this.over === 'deck' ? 0.05 : 1), z: f.pos.z } : { x: h.x + Math.sin(way) * far, y: this.o.forge.y + 0.05, z: h.z + Math.cos(way) * far };
    r.how = 'back'; r.from = { x: h.x, y: h.y + 1.3, z: h.z }; r.to = end; r.t = 0; r.of = Math.max(0.12, Math.hypot(end.x - h.x, end.z - h.z) / 30); r.high = 0.2; this.tell({ type: 'sent', found, at: end });
    if (!found) { if (this.round === 3) this.moves(); return; }
    f.hp = Math.max(this.floor || 1, f.hp - f.maxHp * SZETO.burns); if (this.round === 2 && f.hp <= this.floor) { this.next(); return; }
    if (this.over === 'deck') this.opens(SZETO.struck[this.round - 1]!); else this.comes(() => { this.opens(SZETO.struck[2]); });
  }
  /** he only stopped it: it falls at his feet */
  private drops(): void { const r = this.up; this.up = null; if (r) this.falls(r, { x: this.hero.x, y: this.o.forge.y + 0.05, z: this.hero.z }); if (this.round === 3) this.moves(); }

  // ---- in the steel
  private goes(how: 'moves' | 'falls', to: Vec, then: () => void): void { this.over = how; this.t = 0; this.from = { ...this.f.pos }; this.to = { ...to }; this.lands = then; }
  private moves(): void {
    const { beams } = this.o, h = this.hero, off = (v: Vec): number => Math.hypot(v.x - h.x, v.z - h.z); if (this.over !== 'beam') { if (this.over === 'deck') this.climbs(); return; }
    // (to another one, neither over his head nor out of his ears)
    const to = beams.map((v, i) => ({ v, i })).filter(({ i, v }) => i !== this.beam && off(v) > 2.5).sort((a, b) => Math.abs(off(a.v) - 5) - Math.abs(off(b.v) - 5)), one = to[this.n % Math.min(2, to.length)] ?? to[0]; if (!one) return;
    this.beam = one.i; this.goes('moves', one.v, () => { this.over = 'beam'; this.wait = SZETO.rests[2]; }); this.tell({ type: 'boots', at: one.v });
  }
  private climbs(): void { const { beams } = this.o, h = this.hero, i = beams.reduce((best, v, k) => (Math.abs(Math.hypot(v.x - h.x, v.z - h.z) - 5) < Math.abs(Math.hypot(beams[best]!.x - h.x, beams[best]!.z - h.z) - 5) ? k : best), 0); this.beam = i; this.tell({ type: 'up', at: beams[i]! }); this.goes('moves', beams[i]!, () => { this.over = 'beam'; this.wait = SZETO.rests[2]; this.n = 0; }); }
  /** down on the deck, two steps from him */
  private comes(then: () => void): void {
    const { f, o: { forge } } = this, h = f.fight.heroGround, d = this.far || 1, x = (f.pos.x - h.x) / d, z = (f.pos.z - h.z) / d, at = [[x, z], [-x, -z], [0, 0]].map(([a, c]) => f.nav.nearest({ x: h.x + a! * 1.9, y: forge.y, z: h.z + c! * 1.9 }, 1.2)).find((n) => !!n), p = at ?? h;
    this.tell({ type: 'down', at: { ...p } }); this.goes('falls', { x: p.x, y: forge.y, z: p.z }, () => { this.over = 'deck'; then(); });
  }

  fight(): boolean {
    const { f, b, o: { forge } } = this, h = this.hero, d = this.far;
    if (this.over === 'moves' || this.over === 'falls') {
      const u = Math.min(1, this.t / (this.over === 'moves' ? SZETO.beam : SZETO.down)), { from: p, to: q } = this; b.put({ x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u + (this.over === 'moves' ? 1.6 * u * (1 - u) : 0), z: p.z + (q.z - p.z) * u }); if (u >= 1) { const then = this.lands; this.lands = null; then?.(); } return true;
    }
    b.face(h, this.open > 0 ? 1.2 : 8); if (this.open > 0 || this.leans || this.wait > 0) { if (this.round === 2 && this.open <= 0) this.walks(d); return true; }
    if (this.round === 1) { this.asks('rivet'); return true; }
    if (this.round === 3) {
      if (this.over === 'deck') { if (this.n >= SZETO.throws) { if (d < 2.8) this.asks('tongs'); else b.go(f.fight.heroGround, 3.6); if (this.t > 5) this.climbs(); } else this.climbs(); return true; }
      if (this.n >= SZETO.throws) { this.comes(() => { this.wait = 0.25; this.t = 0; }); return true; } this.asks('dark'); return true;
    }
    if (this.n >= 2) { if (d < 2.8) this.asks('tongs'); else b.go(f.fight.heroGround, 3.4); return true; }
    if (Math.hypot(f.pos.x - forge.x, f.pos.z - forge.z) > SZETO.home + 3) { b.go(forge, 3.4); return true; } this.asks(this.n % 2 ? 'low' : 'high'); return true;
  }
  private asks(id: keyof typeof SZETO_BLOWS): void { this.b.rest(id, 0); this.b.ask(id, { blind: true, far: true }); }
  private walks(d: number): void { const { f, b, o: { forge } } = this, h = this.hero, x = (f.pos.x - h.x) / (d || 1), z = (f.pos.z - h.z) / (d || 1); if (d < SZETO.keeps && Math.hypot(f.pos.x + x * 0.4 - forge.x, f.pos.z + z * 0.4 - forge.z) < SZETO.home) b.step(x, z, SZETO.pace); }
  aim(act: Act): boolean { return act.a.id !== 'tongs'; }
  move(): boolean { return this.over !== 'deck'; }
  during(act: Act, left: number): void {
    if (act.a.id === 'tongs' || !this.up || this.up.how !== 'hand') return; const r = this.up; if (left > SZETO.flies) return;
    const h = this.hero, v = this.f.fight.hero.vel, lead = act.a.id === 'rivet' ? 0.25 : 0; r.how = 'flies'; r.from = this.hand; r.t = SZETO.flies - left; r.of = SZETO.flies; r.high = act.a.id === 'rivet' ? 1.6 : 0.5; r.to = { x: h.x + v.x * lead, y: h.y + (act.a.id === 'low' ? 0.1 : act.a.id === 'rivet' ? 0.6 : 1.3), z: h.z + v.z * lead }; this.tell({ type: 'throws' });
  }
  strike(act: Act): boolean {
    const { id } = act.a; if (id === 'tongs') return false; act.over = true; const { f, up: r } = this, { fight, fight: { hero, fighter } } = f; if (!r) return true;
    const off = Math.hypot(hero.pos.x - r.to.x, hero.pos.z - r.to.z), floor = { x: r.to.x, y: this.o.forge.y + 0.05, z: r.to.z };
    // (a blade up turns it aside wherever it comes, but at the feet there is no blade)
    if (fighter.parrying > 0 && id !== 'low' && off < SZETO.finds + 0.5) { this.leans = { left: SZETO.lean, act }; r.how = 'flies'; r.t = r.of; fight.emit({ type: 'parry', tell: act.tell, at: { x: hero.pos.x, y: hero.pos.y + 0.4, z: hero.pos.z }, near: false, precise: true }); return true; }
    this.up = null; this.falls(r, floor); if (off > SZETO.finds || (id === 'low' && fight.time - this.flew < SZETO.hop) || fighter.safe) { fight.emit({ type: 'evade', tell: act.tell, slip: false }); return true; }
    const x = hero.pos.x - f.pos.x, z = hero.pos.z - f.pos.z, l = Math.hypot(x, z) || 1; fighter.hurt(act.tell, f.damageMul(act.a), { x: x / l, y: 0, z: z / l }, act.a.knock ?? 2, false); return true;
  }
  parried(): void { if (this.f.st === 'stagger') this.b.enter('fight'); }
  blow(b: Blow) {
    if (this.open > 0) return { amount: b.amount * SZETO.tells, poise: 0, knock: 0 };
    const out = this.round === 1 || this.over !== 'deck'; return { amount: b.amount * (out ? SZETO.far : SZETO.through), poise: 0, knock: 0, ...(out ? { blocked: true, weak: this.round === 1 ? FORGE : ABOVE } : {}) };
  }
  /** the next round: he has crossed, or the lid goes on the forge */
  private next(): void { this.round = (this.round + 1) as 2 | 3; this.open = 0; this.leans = null; this.b.drop(); this.gone(); this.n = 0; this.wait = 0.9; this.begins(); this.tell({ type: 'round', round: this.round as 2 | 3 }); if (this.round === 3) { this.tell({ type: 'lid' }); this.climbs(); } }
  struck(): void { if (this.round === 2 && this.f.hp <= this.floor) this.next(); }
  slips(): boolean { return false; }
  last(): boolean { quits(this.f); this.leans = null; this.gone(); this.look.stance = 'done'; this.tell({ type: 'beaten' }); return true; }
  out(): void { this.look.stance = 'done'; const y = this.o.forge.y; if (this.f.pos.y > y + 0.1) this.b.put({ ...this.f.pos, y: Math.max(y, this.f.pos.y - 6 * DT) }); else { this.b.face(this.hero, 2); this.b.move(); } }
}
export const szetoKind = (o: SzetoSetup, made?: (m: Szeto) => void): OwnKind => ({
  id: 'szeto', family: 'gang', name: 'Szeto', zh: '', levels: [1, 20], outline: 'Broad shoulders in burnt canvas, long tongs, an orange dot over her head.', asks: 'Turn what she throws, and lean to where you want it.',
  hp: 13, speed: SZETO.pace, keep: SZETO.keeps, poise: 1000, radius: 0.36, height: 1.68, elite: true, attacks: Object.values(SZETO_BLOWS),
  mind: (f: Foe, b: Grip) => { const m = new Szeto(f, b, o); made?.(m); return m; },
} as unknown as OwnKind);
/** Szeto, there; `foe.wake()` begins it */
export function szetoIn(fight: Fight, level: number, at: Vec, facing: number, o: SzetoSetup, more: ConstructorParameters<typeof Foe>[5] = {}): { foe: Foe; szeto: Szeto } {
  let szeto!: Szeto; const foe = fight.spawn('cleaver_boy', level, at, { ...more, own: szetoKind(o, (m) => { szeto = m; }), facing, committed: true }); return { foe, szeto };
}
