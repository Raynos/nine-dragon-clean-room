// Fok, the night watchman of the Black Streets (story-v2/bosses-and-zone.md): the rules of his fight, with no renderer. Level 12. Light is the fight. He stays in
// the dark at the length of his stave, and a cut there hardly finds him; but he can't leave a lamp burning in an empty street. Whoever leaves one, has him.
//   Round one    his lamp, the hero's. Put down and left alone, Fok comes to it, looks both ways and bends to turn down the wick. Then he is there for everybody.
//   Round two    Fok's own. The shutter squeaks, and then it is white: an arm before the eyes, or the back turned, and it is Fok who stands in his own light.
//   Round three  no lamp at all, but oil behind the windows. Each one lit, he has to go and see. Five of them burning, and he has stopped fighting.
import type { Weak } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import { M } from '../../metrics';
import type { Attack } from '../data';
import type { Blow, Foe } from '../foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

const DT = M.tick, THIRD = 1 / 3;
export const FOK = {
  /** he keeps so far off in the dark (m), and goes round at that pace (m/s); and to a lamp at this one; to a window he hurries, for it is his street */
  keeps: 3.9, pace: 1.5, comes: 2.7, hurries: 4.4,
  /** a lamp is left alone when he is so far from it (m), for so long (s); so near to one that is out he takes it up again (m) */
  alone: 2.3, left: 0.5, takes: 1.3, /** and so much of that distance in a dry street */ dry: 0.75,
  /** s he looks both ways, and s he bends over it; in round three s before a window. (There the hero went five metres round a corner to be away from it: with 3.6 s in all he came back too late, and lit window after window for nothing) */
  looks: [0.9, 0.9, 0.9], bends: [3.2, 3, 5], /** s he stands in his own light when it met nobody, and when it did */ glares: 3, dazzles: 1.1,
  /** s the hero sees nothing after it; and s the hot tin ticks */ blind: 1.5, ticks: 5, each: 0.45,
  /** what gets through: in the dark, after a blow of his, and at a lamp; the first heavy one there */
  dark: 0.22, spent: 0.6, tells: 1.45, heavy: 1.25,
  /** s between two blows out of the dark, in each round; and so many of them before his lamp */
  rests: [1.5, 1.2, 2.3], blows: 2, windows: 5,
  eases: [0.82, 0.6, 0.38],
  /** cuts in vain in the last round until he says why, and s until he says it again */ vain: 3, says: 15,
} as const;
const blow = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, strike: 'arc', from: [0, 4.6], wind: 1, recover: 0.6, cd: 0.2, mul: 1, reach: 4.7, arc: 34, lock: 0.22, ...o });
export const FOK_BLOWS: Readonly<Record<'stave' | 'sweep' | 'glare', Attack>> = {
  stave: blow('stave', 'The stave', { does: 'parry', wind: 0.95, mul: 0.8, reach: 3.2, lunge: 1.5, knock: 3 }),
  sweep: blow('sweep', 'The stave, low', { does: 'jump', wind: 1.1, mul: 0.7, reach: 3.1, lunge: 1.6, arc: 170, knock: 2, heavy: true }),
  glare: blow('glare', 'The shutter', { does: 'hold', strike: 'ring', from: [0, 7], wind: 1.25, recover: 0.3, mul: 0.15, reach: 8, arc: 360, heavy: true, knock: 0, lock: 0 }),
};
/** a window that can be lit: where one stands to do it, and which it is */
export interface Pane { id: string; at: Vec }
export type FokEvent = /** the hero's lamp: he put it down, Fok turned it down, he took it up again */ { type: 'lamp'; how: 'down' | 'out' | 'up' } | /** he stands in the light of a lamp or a window, and leaves it */ { type: 'there' | 'gone' }
  | { type: 'squeak' } | /** it is white; and it met nobody */ { type: 'blind' | 'missed' } | { type: 'tick'; at: Vec } | /** a window: lit by the hero, turned down by Fok, left burning */ { type: 'window'; id: string; how: 'lit' | 'out' | 'stays' } | { type: 'beaten' } | { type: 'round'; round: 2 | 3 } | /** struck so often in the last round where nothing takes from him any more: not before a window burns */ { type: 'held' };
export interface FokSetup { windows: readonly Pane[]; /** he looks away from him: the lens is turned */ turned?: () => boolean; /** the street is dry, and his boots don't splash: he need not go so far from the lamp */ dry?: boolean; tries?: number; on?: (e: FokEvent) => void }
/** 'dark': out of the light. 'comes': on his way to a lamp. 'looks', 'bends': at it. 'glares': in his own light */
export type FokState = 'dark' | 'comes' | 'looks' | 'bends' | 'glares';
export class Fok implements Mind {
  readonly look: Shown = { stance: 'dark', k: 0 };
  readonly dogged = true; readonly swivel = 7; readonly looms = 14;
  round: 1 | 2 | 3 = 1; state: FokState = 'dark'; /** the hero's lamp where he put it down; null: he carries it, or it is round three */ lamp: { at: Vec; burns: boolean } | null = null;
  /** the window that burns and that he has not seen to, and those that he left burning */ burning: Pane | null = null; readonly kept: Pane[] = [];
  /** s the hero sees nothing; s the tin still ticks */ blind = 0; hot = 0;
  private t = 0; private wait = 1.4; private n = 0; private apart = 0; private side = 1; private turn = 3; private saw: Act | null = null; private heavy = false; private begun = false; private until = 0; private stuck = 0; private past: Vec | null = null; private vain = 0; private mute = 0;
  constructor(readonly f: Foe, private readonly b: Grip, readonly o: FokSetup) {}
  private get hero(): Vec { return this.f.fight.hero.pos; }
  private tell(e: FokEvent): void { this.o.on?.(e); }
  private get third(): number { return this.f.maxHp * THIRD; }
  /** he goes no lower than this: the end of the round, or in round three what the next window is worth. Only at a window does it end */
  private get floor(): number { return this.round < 3 ? Math.ceil(this.f.maxHp * (1 - this.round * THIRD)) : Math.max(this.state === 'bends' ? 0 : 1, Math.ceil(this.third * (1 - (this.kept.length + 1) / FOK.windows) - 1e-6)); }
  private begins(): void { const k = FOK.eases[Math.min(this.o.tries ?? 0, FOK.eases.length - 1)]!; this.f.change(Object.values(FOK_BLOWS).map((a) => ({ ...a, mul: a.mul * k })), FOK.pace, this.floor); }
  /** he can be found: he stands in some light */
  get lit(): boolean { return this.state === 'bends' || this.state === 'looks' || this.state === 'glares'; }
  /** the hero puts his lamp down where he stands: false when there is none in his hand */
  puts(): boolean { if (this.round > 2 || this.lamp || !this.f.alive || this.f.yielded) return false; this.lamp = { at: { ...this.f.fight.heroGround }, burns: true }; this.apart = 0; this.tell({ type: 'lamp', how: 'down' }); return true; }
  /** the panes he can light now: one at a time, and none that burns already */
  get panes(): readonly Pane[] { return this.round < 3 || this.burning || this.f.yielded ? [] : this.o.windows.filter((w) => !this.kept.includes(w)); }
  lights(w: Pane): boolean { if (!this.panes.includes(w)) return false; this.burning = w; this.apart = 0; this.vain = 0; this.tell({ type: 'window', id: w.id, how: 'lit' }); return true; }

  tick(): void {
    const { f, lamp } = this, { act } = f; if (!this.begun) { this.begun = true; this.begins(); }
    this.t += DT; if (!act) this.wait = Math.max(0, this.wait - DT); this.blind = Math.max(0, this.blind - DT); this.mute = Math.max(0, this.mute - DT);
    if (this.hot > 0) { const was = Math.ceil(this.hot / FOK.each); this.hot -= DT; if (Math.ceil(this.hot / FOK.each) < was) this.tell({ type: 'tick', at: { ...f.pos } }); }
    if (lamp && !lamp.burns && Math.hypot(this.hero.x - lamp.at.x, this.hero.z - lamp.at.z) < FOK.takes && !this.lit) { this.lamp = null; this.tell({ type: 'lamp', how: 'up' }); }
    const to = this.goal; if (to) { const d = Math.hypot(this.hero.x - to.x, this.hero.z - to.z); this.apart = d > FOK.alone * (this.o.dry ? FOK.dry : 1) ? this.apart + DT : 0; }
    if (this.saw && act !== this.saw) { const was = this.saw; this.saw = null; if (was.tell.struck && was.a.id !== 'glare') { this.n++; this.until = this.t + 0.7; } }
    if (act && act !== this.saw) { this.saw = act; if (act.a.id === 'glare') this.tell({ type: 'squeak' }); }
    this.look.stance = act && !act.over ? (act.a.id === 'glare' ? 'shutter' : 'strikes') : this.state; /* (over 0 while he bends: it is a window, and not a lamp on the ground) */ this.look.k = this.state === 'glares' || (this.state === 'bends' && this.round === 3) ? 1 : 0; this.look.spent = this.state === 'bends' || this.state === 'glares';
  }
  /** what burns and has nobody by it */
  private get goal(): Vec | null { return this.round === 3 ? this.burning?.at ?? null : this.lamp?.burns ? this.lamp.at : null; }
  private is(s: FokState): void {
    if (s === this.state) return; const lit = this.lit; this.state = s; this.t = 0; this.until = 0; if (s === 'bends') this.heavy = false; if (this.round === 3) this.begins(); if (this.lit !== lit) this.tell({ type: this.lit ? 'there' : 'gone' });
  }
  /** away from the light, and it is out, or he lets it burn */
  private leaves(): void {
    const { lamp, burning: w } = this;
    if (this.round === 3) { if (w) { const stays = this.f.hp <= this.floor + 1e-6; this.burning = null; if (stays) this.kept.push(w); this.tell({ type: 'window', id: w.id, how: stays ? 'stays' : 'out' }); } }
    else if (lamp?.burns) { lamp.burns = false; this.tell({ type: 'lamp', how: 'out' }); }
    this.wait = FOK.rests[this.round - 1]!; this.is('dark');
  }

  fight(): boolean {
    const { f, b } = this, h = this.hero, d = Math.hypot(h.x - f.pos.x, h.z - f.pos.z), to = this.goal;
    if (this.state === 'glares') { b.face(h, 1.5); if (this.t > this.until) { this.wait = 1; this.is('dark'); } return true; }
    if (this.state === 'bends') { if (to) b.face(to, 5); if (this.t > FOK.bends[this.round - 1]! || (this.round === 3 && f.hp <= this.floor && this.t > 0.4)) this.leaves(); return true; }
    if (this.state === 'looks') { b.face(to ?? h, 2); if (!to) this.is('dark'); else if (this.t > FOK.looks[this.round - 1]!) this.is('bends'); return true; }
    if (to && (this.state === 'comes' || this.apart > FOK.left)) {
      // (whoever waits beside it is seen, and he stays where he is)
      if (this.apart <= 0) { this.is('dark'); this.wait = Math.max(this.wait, 0.4); }
      else { this.is('comes'); const l = Math.hypot(to.x - f.pos.x, to.z - f.pos.z); b.face(to, 6); if (l < 1.05 || (this.t > 6 && l < 2)) this.is('looks'); else if (!b.go(to, this.round === 3 ? FOK.hurries : FOK.comes)) b.step((to.x - f.pos.x) / l, (to.z - f.pos.z) / l, FOK.comes); return true; }
    }
    b.face(h, 6); if (this.wait <= 0 && d < FOK_BLOWS.stave.from[1]) {
      const id = this.round === 2 && this.n >= FOK.blows ? 'glare' : this.n % 2 ? 'sweep' : 'stave'; b.rest(id, 0); if (b.ask(id, { blind: true })) { this.wait = FOK.rests[this.round - 1]!; return true; }
    }
    this.walks(d); return true;
  }
  /** round him, at the length of the stave */
  private walks(d: number): void {
    const { f, b } = this, h = this.f.fight.heroGround, x = (f.pos.x - h.x) / (d || 1), z = (f.pos.z - h.z) / (d || 1), off = Math.max(-1, Math.min(1, (FOK.keeps - d) / 0.8));
    if (d > 6) { b.go(h, FOK.comes); return; } if ((this.turn -= DT) <= 0) { this.turn = 2.5; this.side = -this.side; }
    // (a wall behind him: he goes by him, along the street, and is on the other side)
    if (this.past) { const p = this.past; if (Math.hypot(p.x - f.pos.x, p.z - f.pos.z) < 0.7 || (this.stuck -= DT) <= 0 || !b.go(p, FOK.comes)) { this.past = null; this.stuck = 0; } return; }
    const a = x * off - z * this.side * 0.8, c = z * off + x * this.side * 0.8, l = Math.hypot(a, c) || 1; if (!b.step(a / l, c / l, FOK.pace * (off > 0.5 ? 1.3 : 1))) { this.side = -this.side; if ((this.stuck += DT) > 0.6) { this.past = { x: h.x - x * FOK.keeps, y: h.y, z: h.z - z * FOK.keeps }; this.stuck = 3; } } else this.stuck = Math.max(0, this.stuck - DT / 2);
  }
  strike(act: Act): boolean {
    if (act.a.id !== 'glare') return false; const { f } = this, { fight, fight: { hero, fighter } } = f; act.over = true; this.n = 0; this.hot = FOK.ticks + FOK.glares;
    const away = this.o.turned?.() ?? false, covered = away || fighter.parrying > 0; this.is('glares'); this.until = covered ? FOK.glares : FOK.dazzles;
    if (covered) { fight.emit({ type: 'parry', tell: act.tell, at: { x: hero.pos.x, y: hero.pos.y + 0.4, z: hero.pos.z }, near: true, precise: true }); this.tell({ type: 'missed' }); return true; }
    const x = hero.pos.x - f.pos.x, z = hero.pos.z - f.pos.z, l = Math.hypot(x, z) || 1; fighter.hurt(act.tell, f.damageMul(act.a), { x: x / l, y: 0, z: z / l }, 0, true); this.blind = FOK.blind; this.tell({ type: 'blind' }); return true;
  }
  parried(): void { this.until = this.t + 1; if (this.f.st === 'stagger') this.b.enter('fight'); }
  private darkness(): Weak {
    const word = 'Too dark', bow = this.f.fight.fighter.drawn === 'ranged';
    if (this.f.act?.a.id === 'glare' || (this.round === 2 && !this.goal)) {
      if (bow) return { word, way: 'look', line: 'Look away when the shutter squeaks.' };
      return { word, way: 'parry', line: 'Hold your guard when the shutter squeaks.' };
    }
    if (this.state === 'comes') return { word, way: bow ? 'fire' : 'attack', line: 'Wait for him to bend over the light. Strike then.' };
    if (this.goal) return { word, way: 'walk', line: this.burning ? 'Move away from the lit window. He’ll come.' : 'Step away from the lamp. He’ll come.' };
    if (this.round === 3) return { word, way: 'interact', line: 'Hold Use at an unlit window, then step away.' };
    if (this.lamp) return { word, way: 'walk', line: 'Walk back to pick up your lamp.' };
    return { word, way: 'interact', line: 'Set down your lamp and step away.' };
  }
  blow(b: Blow) {
    if (this.round === 3 && !this.burning && !this.f.yielded && this.f.hp <= this.floor + 1e-6 && ++this.vain >= FOK.vain && this.mute <= 0) { this.vain = 0; this.mute = FOK.says; this.tell({ type: 'held' }); }
    if (this.lit) { let more = 1; if (b.heavy && !this.heavy) { this.heavy = true; more = FOK.heavy; } return { amount: b.amount * FOK.tells * more, poise: 0, knock: 0 }; }
    const spent = this.state === 'dark' && this.t < this.until; return { amount: b.amount * (spent ? FOK.spent : FOK.dark), poise: 0, knock: 0, ...(spent ? {} : { blocked: true, weak: this.darkness() }) };
  }
  struck(): void {
    const { f } = this; if (this.round === 3 || f.hp > this.floor) return; this.b.drop(); const { lamp } = this;
    // (the round is over: his lamp goes out, and in the last there is none)
    if (lamp?.burns) { lamp.burns = false; this.tell({ type: 'lamp', how: 'out' }); } this.round = (this.round + 1) as 2 | 3; this.n = 0; this.hot = 0; this.wait = 1.6; if (this.round === 3) this.lamp = null; this.is('dark'); this.begins(); this.tell({ type: 'round', round: this.round as 2 | 3 });
  }
  slips(): boolean { return false; }
  last(): boolean { const w = this.burning; if (w) { this.burning = null; this.kept.push(w); this.tell({ type: 'window', id: w.id, how: 'stays' }); } quits(this.f); this.state = 'dark'; this.blind = this.hot = 0; this.look.stance = 'done'; this.tell({ type: 'beaten' }); return true; }
  /** he stands and looks at the windows */
  out(): void { this.look.stance = 'done'; const w = this.kept[2] ?? this.kept[0]; if (w) this.b.face(w.at, 1.5); this.b.move(); }
}
export const fokKind = (o: FokSetup, made?: (m: Fok) => void): OwnKind => ({
  id: 'fok', family: 'gang', name: 'Fok', zh: '', levels: [1, 20], outline: 'Heavy blue coat, a stave longer than he is, a shuttered lantern.', asks: 'Leave a light burning and be somewhere else.',
  hp: 13, speed: FOK.pace, keep: FOK.keeps, poise: 1000, radius: 0.34, height: 1.72, elite: true, attacks: Object.values(FOK_BLOWS),
  mind: (f: Foe, b: Grip) => { const m = new Fok(f, b, o); made?.(m); return m; },
} as unknown as OwnKind);
/** Fok, there; `foe.wake()` begins it */
export function fokIn(fight: Fight, level: number, at: Vec, facing: number, o: FokSetup, more: ConstructorParameters<typeof Foe>[5] = {}): { foe: Foe; fok: Fok } {
  let fok!: Fok; const foe = fight.spawn('cleaver_boy', level, at, { ...more, own: fokKind(o, (m) => { fok = m; }), facing, committed: true }); return { foe, fok };
}
