// Pui's fire watch (story-v2/bosses-and-zone.md): the rules of their fight, with no renderer. Four people, one bar of health, one line. Whoever stands in front is the foe the fight knows; the
// other three are places in the line behind him, for whoever draws them.
//   One     the one in front never gets tired: he is never there long enough. Cuts at him glance off. The one behind taps his shoulder, twice, and for a moment there are two of them in one
//           place, and only one is ready. Hit the one who is leaving.
//   Two     Wai goes to the hose. Its water takes his feet away and fills the canvas overhead. Stand on the hose and she has nothing; get off it and she has too much. Full canvas can be cut.
//   Three   a stove goes over. Nobody meant it. All four turn their backs on him, and go. He can hit them; the button works. Or he takes the end of the hose, as somebody did before him.
//
//   const { foe, watch } = puiIn(fight, 4, ground, { tries });    watch.line  who stands where;  watch.offer()  what he can press here;  watch.does(offer)
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import { M } from '../../metrics';
import type { Attack } from '../data';
import { Foe, type Blow } from '../foe';
import { quits, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

const DT = M.tick;
export type Watch = 'pui' | 'wai' | 'chung' | 'hoi';
export const PUI = {
  /** s that one stays in front; two taps on his shoulder, so far apart; and s that he is still there while the next one already is, for somebody who never lost to them, once, twice */
  serves: 4.4, tap: 0.34, leaves: [1.15, 1.35, 1.6],
  /** what a cut does to the one in front, to the one who is leaving, and to all of them while they are wet through or the hose has thrown Wai over */
  front: 0.22, leaving: 1.7, soft: 1.35,
  /** m/s; he strikes from so near (m); s between two of his blows */ runs: 3.6, strikes: 2.3, rests: 1.1,
  /** the hose: s between two jets, s that her nozzle points at him before it comes, s that it goes on, half its width (m), share of his health; at half pressure (the pump is no longer theirs) */
  jet: { every: [5.2, 7], aims: 1.25, lasts: 0.9, half: 0.55, far: 13, takes: 0.05, knock: 7, turns: 0.75 }, slack: { takes: 0.02, knock: 2.5 },
  /** m from its line that count as standing on it; s until it bursts when he gets off; s that they stand open then */ on: 0.55, swells: 1.6, burst: 3,
  /** what one jet, and a burst, put into the canvas (1 is full); m round its middle that get wet when it is cut; s that they stand open then; m from its rope */
  canvas: { jet: 0.5, burst: 0.7, round: 2.7, open: 3.2, reach: 1.4 },
  /** shares of their health where part two and part three begin */ parts: [0.6, 0.13],
  /** lost to them never, once, twice: so much of their blows is left */ eases: [0.85, 0.65, 0.5],
} as const;
const blow = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, strike: 'arc', from: [0, 2.9], wind: 0.95, recover: 0.45, cd: 0.4, mul: 0.65, reach: 2.4, arc: 110, lunge: 0.4, knock: 3, ...o });
export const BLOWS: Readonly<Record<Watch, Attack>> = {
  pui: blow('bar', 'The wrecking bar', { does: 'parry' }),
  chung: blow('axe', 'The axe', { does: 'dodge', wind: 1.25, recover: 0.8, mul: 0.9, arc: 60, reach: 2.5, knock: 6, heavy: true }),
  hoi: blow('hook', 'The long hook', { does: 'parry', from: [0, 3.6], wind: 1.05, mul: 0.65, arc: 40, reach: 3.3, knock: 2 }),
  wai: blow('nozzle', 'The nozzle', { does: 'parry', wind: 0.8, mul: 0.5, arc: 100, reach: 2.1, knock: 2 }),
};

/** the ground the fight needs: where she stands with the hose, and how it lies from its tap to her; the canvas with the rope that holds it; the stove */
export interface Ground { mid: Vec; /** m from the middle to either side along x and z that are theirs */ half: readonly [x: number, z: number]; /** from the tap to the nozzle, on the floor */ hose: readonly Vec[]; canvas: { at: Vec; rope: Vec }; stove: Vec }
export type PuiEvent = { type: 'tap'; n: 1 | 2; who: Watch } | { type: 'change'; goes: Watch; comes: Watch } | { type: 'caught'; who: Watch } | { type: 'part'; part: 2 | 3 } | { type: 'aims' | 'jet' | 'off' | 'wets' | 'dry' | 'burst' | 'full' | 'cut' | 'soaks' } | { type: 'beaten'; how: 'hit' | 'hose' };
export interface PuiSetup { ground: Ground; tries?: number; /** the pump is half empty */ half?: boolean; /** Hoi is on the canvas in part two, and not in the line */ roof?: boolean; on?: (e: PuiEvent) => void }
/** one of the three behind, or the one who is leaving */
export interface Place { who: Watch; pos: Vec; facing: number; vel: { x: number; z: number }; /** what he is doing */ does: 'waits' | 'taps' | 'hose' | 'aims' | 'jet' | 'over' | 'fire' | 'roof' }
export type Offer = 'canvas' | 'hose';
type State = 'serves' | 'taps' | 'change' | 'open' | 'fire';

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** m from a point to a line of corners on the floor */
export function off(p: { x: number; z: number }, line: readonly { x: number; z: number }[]): number {
  let best = Infinity; for (let i = 1; i < line.length; i++) { const a = line[i - 1]!, b = line[i]!, dx = b.x - a.x, dz = b.z - a.z, k = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); best = Math.min(best, Math.hypot(p.x - a.x - dx * k, p.z - a.z - dz * k)); } return best;
}

export class Pui implements Mind {
  readonly look: Shown = { stance: 'pui' }; readonly dogged = true; readonly stays = true;
  part: 1 | 2 | 3 = 1; state: State = 'serves'; /** who stands in front; who comes next */ lead: Watch = 'pui'; next: Watch = 'chung';
  /** where the others are */ readonly line: Place[]; /** s that they all can be hit */ open = 0;
  /** her water: which way it points, s until it comes or ends, and what it is doing */ jet: { does: 'rests' | 'aims' | 'comes'; t: number; yaw: number; found: boolean } = { does: 'rests', t: 3, yaw: 0, found: false };
  /** he stands on the hose; how far it has swollen meanwhile (1: it bursts when he gets off) */ stands = false; swell = 0; /** water in the canvas (1: full), and it has been cut */ water = 0;
  private t: number = PUI.serves; private rests = 0.8; private tapped = 0; private hits = 0; private begun = false;
  constructor(readonly f: Foe, private readonly b: Grip, readonly o: PuiSetup) {
    const { x, y, z } = f.pos; this.line = (['chung', 'hoi', 'wai'] as const).map((who, i) => ({ who, pos: { x: x + (i - 1) * 1.3, y, z }, facing: f.facing, vel: { x: 0, z: 0 }, does: 'waits' }));
    // (they stand behind him already before anybody speaks to them)
    this.line.forEach((p, i) => { const to = this.behind(i); p.pos.x = to.x; p.pos.z = to.z; });
  }
  private tell(e: PuiEvent): void { this.o.on?.(e); }
  private get ease(): number { return Math.min(this.o.tries ?? 0, PUI.eases.length - 1); }
  place(who: Watch): Place | undefined { return this.line.find((p) => p.who === who); }
  get nozzle(): Vec { return this.o.ground.hose.at(-1)!; }

  // ---------------------------------------------------------------- the line
  /** the same place, or the nearest that is theirs */
  private inside(p: { x: number; z: number }): { x: number; z: number } { const { mid, half: [hx, hz] } = this.o.ground; return { x: clamp(p.x, mid.x - hx, mid.x + hx), z: clamp(p.z, mid.z - hz, mid.z + hz) }; }
  /** where the first, the second and the third behind him stand: one at his shoulder, two further back */
  private behind(i: number): { x: number; z: number } {
    const { f } = this, s = Math.sin(f.facing), c = Math.cos(f.facing), [back, side] = ([[1.15, -0.55], [2.3, 0.6], [3.2, -0.5]] as const)[i] ?? [3.2, 0]; return this.inside({ x: f.pos.x - s * back + c * side, z: f.pos.z - c * back - s * side });
  }
  private walks(p: Place, to: { x: number; z: number }, speed: number, look: { x: number; z: number }): void {
    const d = flat(p.pos, to), k = d > 0.06 ? Math.min(1, (speed * DT) / d) : 0, dx = (to.x - p.pos.x) * k, dz = (to.z - p.pos.z) * k; p.pos.x += dx; p.pos.z += dz; p.vel.x = dx / DT; p.vel.z = dz / DT; p.pos.y = this.o.ground.mid.y;
    const w = d > 0.8 && speed > 3 ? to : look, a = Math.atan2(w.x - p.pos.x, w.z - p.pos.z), turn = Math.atan2(Math.sin(a - p.facing), Math.cos(a - p.facing)); p.facing += clamp(turn, -9 * DT, 9 * DT);
  }
  /** those who take turns in front: Wai is at the hose from part two on, and Hoi may be up on the canvas */
  private get turns(): readonly Watch[] { return this.part === 1 ? ['pui', 'chung', 'hoi', 'wai'] : this.o.roof ? ['pui', 'chung'] : ['pui', 'chung', 'hoi']; }
  private after(who: Watch): Watch { const all = this.turns; return all[(all.indexOf(who) + 1) % all.length]!; }
  private others(h: Vec): void {
    const { f, o: { ground } } = this; let n = 0; const queue = [this.next, ...this.turns.filter((w) => w !== this.next)];
    for (const p of [...this.line].sort((a, b) => queue.indexOf(a.who) - queue.indexOf(b.who))) {
      if (this.state === 'fire') { const i = this.line.indexOf(p), a = (i + 1) * 1.45; p.does = 'fire'; this.walks(p, { x: ground.stove.x + Math.sin(a) * 1.15, z: ground.stove.z + Math.cos(a) * 1.15 }, 5, ground.stove); continue; }
      if (this.part === 2 && p.who === 'wai') { p.does = this.open > 0 ? 'over' : this.jet.does === 'comes' ? 'jet' : this.jet.does === 'aims' ? 'aims' : 'hose'; const to = this.nozzle; this.walks(p, to, 4.4, { x: p.pos.x + Math.sin(this.jet.yaw), z: p.pos.z + Math.cos(this.jet.yaw) }); continue; }
      if (this.part === 2 && p.who === 'hoi' && this.o.roof) { p.does = 'roof'; continue; }
      const taps = p.who === this.next && (this.state === 'taps' || this.state === 'change'), to = taps ? this.shoulder() : this.behind(n); n++; p.does = this.state === 'taps' && taps ? 'taps' : 'waits'; this.walks(p, to, taps ? 4.6 : 3.4, taps && this.state === 'taps' ? f.pos : h);
    }
  }
  /** at his shoulder, and level with him: two of them in one place */
  private shoulder(): { x: number; z: number } { const { f } = this, s = Math.sin(f.facing), c = Math.cos(f.facing), back = this.state === 'taps' ? 0.6 : -0.1; return this.inside({ x: f.pos.x - s * back - c * 0.75, z: f.pos.z - c * back + s * 0.75 }); }

  /** the next one is in front now, and he who was goes to the end of the line */
  private changes(): void {
    const { f, b } = this, comes = this.place(this.next)!, went = this.lead, was = { ...f.pos }, facing = f.facing; this.tell({ type: 'change', goes: went, comes: comes.who });
    this.lead = comes.who; b.put({ x: comes.pos.x, y: was.y, z: comes.pos.z }); f.facing = comes.facing; comes.who = went; comes.pos = { x: was.x, y: was.y, z: was.z }; comes.facing = facing; comes.does = 'waits'; this.next = this.after(this.lead);
    this.state = 'serves'; this.t = PUI.serves; this.rests = 0.55; this.hits = 0; this.begins();
  }
  private get floor(): number { return this.part === 3 ? 0 : Math.ceil(this.f.maxHp * PUI.parts[this.part - 1]!); }
  private begins(): void { const a = BLOWS[this.lead], k = PUI.eases[this.ease]!; this.look.stance = this.lead; this.f.change([{ ...a, mul: a.mul * k }], PUI.runs, this.floor); }

  // ---------------------------------------------------------------- the hose
  private hose(h: Vec): void {
    const { o: { ground, half }, jet, f } = this, at = this.nozzle, wai = this.place('wai'); if (!wai || flat(wai.pos, at) > 0.5) return;
    const on = off(h, ground.hose) < PUI.on && f.fight.hero.grounded; if (on !== this.stands) { this.stands = on; this.tell({ type: on ? 'dry' : 'wets' }); }
    if (on) { this.swell = Math.min(1, this.swell + DT / PUI.swells); if (jet.does !== 'rests') { jet.does = 'rests'; this.tell({ type: 'off' }); } jet.t = Math.max(jet.t, 0.8); }
    else if (this.swell >= 1) { this.swell = 0; jet.does = 'rests'; jet.t = PUI.burst + 2.2; this.fills(PUI.canvas.burst); this.tell({ type: 'burst' }); this.opens(PUI.burst); return; }
    else this.swell = Math.max(0, this.swell - DT);
    if (on || this.open > 0) return;
    const to = Math.atan2(h.x - at.x, h.z - at.z), turn = Math.atan2(Math.sin(to - jet.yaw), Math.cos(to - jet.yaw)); jet.t -= DT;
    if (jet.does === 'rests') { jet.yaw += clamp(turn, -4 * DT, 4 * DT); if (jet.t <= 0) { jet.does = 'aims'; jet.t = PUI.jet.aims * (half ? 1.3 : 1); this.tell({ type: 'aims' }); } return; }
    // (she takes aim, and in the last third of a second she no longer turns: a step aside is enough)
    if (jet.does === 'aims') { if (jet.t > 0.35) jet.yaw += clamp(turn, -PUI.jet.turns * 2 * DT, PUI.jet.turns * 2 * DT); if (jet.t <= 0) { jet.does = 'comes'; jet.t = PUI.jet.lasts; jet.found = false; this.tell({ type: 'jet' }); } return; }
    if (!jet.found && this.reached(h)) { jet.found = true; const { fighter } = f.fight, { takes, knock } = half ? PUI.slack : PUI.jet, share = Math.min(takes, (fighter.hp - 2) / fighter.maxHp); if (share > 0) fighter.scathe('hose', share, { x: Math.sin(jet.yaw), y: 0, z: Math.cos(jet.yaw) }, knock, half ? 'flinch' : 'down'); }
    if (jet.t <= 0) { jet.does = 'rests'; jet.t = PUI.jet.every[half ? 1 : 0]!; this.fills(PUI.canvas.jet); this.tell({ type: 'off' }); }
  }
  private reached(h: Vec): boolean { const at = this.nozzle, s = Math.sin(this.jet.yaw), c = Math.cos(this.jet.yaw), dx = h.x - at.x, dz = h.z - at.z, along = dx * s + dz * c; return along > 0 && along < PUI.jet.far && Math.abs(dx * c - dz * s) < PUI.jet.half + 0.25 && Math.abs(h.y - this.o.ground.mid.y) < 1.2; }
  private fills(much: number): void { const was = this.water; this.water = Math.min(1, was + much); if (this.water >= 1 && was < 1) this.tell({ type: 'full' }); }
  /** all of them stand there open for so long */
  private opens(secs: number): void { this.open = secs; this.b.drop(); this.state = 'open'; this.t = secs; }

  // ---------------------------------------------------------------- him
  /** what he can press where he stands; null: nothing */
  offer(): Offer | null {
    const h = this.f.fight.hero.pos; if (this.state === 'fire') return flat(h, this.nozzle) < 1.8 ? 'hose' : null;
    return this.part === 2 && this.water >= 1 && flat(h, this.o.ground.canvas.rope) < PUI.canvas.reach ? 'canvas' : null;
  }
  does(what: Offer): void {
    if (what === 'hose') { if (this.state === 'fire') this.over('hose'); return; }
    this.water = 0; this.tell({ type: 'cut' }); if (flat(this.f.pos, this.o.ground.canvas.at) < PUI.canvas.round) { this.tell({ type: 'soaks' }); this.opens(PUI.canvas.open); }
  }
  private over(how: 'hit' | 'hose'): void { this.state = 'serves'; this.look.stance = this.lead; for (const p of this.line) { p.does = 'waits'; p.vel.x = p.vel.z = 0; } this.tell({ type: 'beaten', how }); quits(this.f); }

  tick(): void {
    const { f, b } = this, h = f.fight.hero.pos; if (!f.awake) { this.others(h); return; }
    if (!this.begun) { this.begun = true; this.begins(); }
    if (f.st === 'stagger' || f.st === 'broken' || f.st === 'down') b.enter('fight');
    this.open = Math.max(0, this.open - DT); this.t -= DT; this.rests -= DT; if (this.part === 2) this.hose(h); this.others(h);
    this.look.stance = this.state === 'open' ? 'wet' : this.state === 'change' ? 'leaves' : this.state === 'fire' && flat(f.pos, this.o.ground.stove) < 1.6 ? 'fire' : this.lead;
    if (this.state === 'open' && this.open <= 0) { this.state = 'serves'; this.t = PUI.serves * 0.6; this.rests = 0.8; }
    if (this.state === 'serves' && this.t <= 0 && !f.act) { this.state = 'taps'; this.t = PUI.tap; this.tapped = 0; }
    if (this.state === 'taps' && this.t <= 0 && flat(this.place(this.next)!.pos, f.pos) < 1.4) {
      this.tapped++; this.tell({ type: 'tap', n: this.tapped as 1 | 2, who: this.next }); this.t = PUI.tap; if (this.tapped === 2) { this.state = 'change'; this.t = PUI.leaves[this.ease]!; }
    } else if (this.state === 'change' && this.t <= 0) this.changes();
  }
  fight(): boolean {
    const { f, b, state } = this, h = f.fight.hero.pos, d = flat(f.pos, h);
    if (state === 'fire') { const { stove } = this.o.ground; b.face(stove, 9); if (flat(f.pos, stove) > 1.3) b.go(stove, 5); return true; }
    if (state === 'open') { b.face(h, 1.5); return true; }
    // (the one who is leaving looks round at who has tapped him, and steps back)
    if (state === 'change') { b.face(this.place(this.next)!.pos, 3); return true; }
    if (state === 'taps') { b.face(h, 5); return true; }
    if (d > PUI.strikes) { const to = this.inside(h); if (flat(f.pos, to) > 0.4) b.go({ x: to.x, y: f.pos.y, z: to.z }, PUI.runs); else b.face(h, 8); return true; }
    b.face(h, 8); if (this.rests <= 0 && this.t > 0.2 && b.ask(BLOWS[this.lead].id)) this.rests = PUI.rests + BLOWS[this.lead].wind + BLOWS[this.lead].recover; return true;
  }
  parried(near: boolean): void { if (near && this.state === 'serves') { this.b.drop(); this.t = 0; this.rests = 1; } }
  blow(b: Blow) {
    if (this.state === 'fire') return { amount: b.amount, poise: 0, knock: 0 };
    const k = this.open > 0 ? PUI.soft : this.state === 'change' ? PUI.leaving : PUI.front; return { amount: b.amount * k, poise: 0, knock: 0, ...(k < 1 ? { blocked: true } : {}) };
  }
  struck(): void {
    const { f } = this; if (this.state === 'change' && this.hits++ === 0) this.tell({ type: 'caught', who: this.lead });
    if (this.part === 3 || f.hp > this.floor) return; this.part = (this.part + 1) as 2 | 3; this.b.drop(); this.open = 0;
    if (this.part === 2) {
      // (whoever stands in front now and has the hose or the hook to go to is relieved at once)
      const was = this.lead; if (!this.turns.includes(was)) { this.next = 'pui'; const p = this.place('pui')!; p.pos = { ...this.inside(p.pos), y: f.pos.y }; this.tell({ type: 'part', part: 2 }); this.changes(); return; }
      this.next = this.after(was); this.state = 'serves'; this.t = PUI.serves; this.rests = 1.4;
    } else { this.state = 'fire'; this.jet.does = 'rests'; this.stands = false; }
    this.begins(); this.tell({ type: 'part', part: this.part });
  }
  last(): boolean { this.over('hit'); return true; }
}
const kindOf = (o: PuiSetup, made: (p: Pui) => void): OwnKind => ({
  id: 'pui', family: 'works', name: 'Pui', zh: '', levels: [1, 20], elite: true, strong: true, asks: 'Hit the one who is leaving.', outline: 'Four people in patched canvas coats, one behind the other.',
  hp: 11, speed: PUI.runs, keep: 1.8, poise: 999, radius: 0.4, height: 1.75, attacks: Object.values(BLOWS), mind: (f: Foe, b: Grip) => { const m = new Pui(f, b, o); made(m); return m; },
}) as unknown as OwnKind;
export function puiIn(fight: Fight, level: number, at: Vec, facing: number, o: PuiSetup, more: ConstructorParameters<typeof Foe>[5] = {}): { foe: Foe; watch: Pui } {
  let watch!: Pui; const foe = fight.spawn('cleaver_boy', level, at, { ...more, own: kindOf(o, (m) => { watch = m; }), facing, committed: true }); return { foe, watch };
}
