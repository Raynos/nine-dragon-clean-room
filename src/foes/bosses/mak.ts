// Mak, who hung every door in the New Tower (story-v2/bosses-and-zone.md): the rules of his fight, with no renderer. A round room, nine metres, twelve
// doors, all open. He comes in by one, strikes once and is out by another. Nobody can watch twelve doors, but one wedge shuts three.
//   One     two seconds after he went he comes again, from behind if he can. The door he takes swings a little before. Three wedges, and nine doors are walls.
//   Two     he takes a wedge out from the other side: three taps, and one hears where. Kick it in again, or stand beside the door and be there first.
//   Three   eleven are shut. He stands in the last one. Whoever waits gets all he has; whoever goes up to him finds that a door frame leaves no room to swing.
//
//   const { foe, mak } = makIn(fight, 18, round, { tries });    mak.offer()  what he can press here;  mak.does(offer);  mak.end()
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import { angDiff, clamp } from '../../core/rng';
import { M } from '../../metrics';
import type { Attack } from '../data';
import { Foe, type Blow } from '../foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

const DT = M.tick, THIRD = 1 / 3, TAU = Math.PI * 2;
export const MAK = {
  /** s that he is out of the room between two visits, in parts one and two; how long the door swings before he comes through it (s) */
  away: [2, 1.6], draught: 0.95,
  /** m/s in, and out again; he strikes from so near (m) */
  runs: 6.6, leaves: 5.4, strikes: 2.9,
  /** s that he stands there after his blow; after one that was turned aside; and when somebody was at the door before him */
  stands: 0.7, turned: 2.1, caught: 2.4, /** m from the door that count as beside it */ beside: 1.75,
  /** what a cut does to him while he runs, while he stands, and while he reels */
  fast: 0.45, still: 1, soft: 1.45,
  /** taps until a wedge is out, and s between two of them */ taps: 3, tap: 0.85, /** he comes so often before he taps again; without his four men, who pass him what he needs, more seldom */ every: [2, 4],
  /** the last door: s until he comes with everything; how fast (m/s); s that he hangs in the wall after a miss; what a cut does to him in the frame */
  waits: 3.4, charge: 8.4, hangs: 2.6, frame: 1.3,
  /** he has to be so near a sill to kick the wedge in (m); wedges there are */ reach: 1.25, wedges: 3,
  /** lost to him never, once, twice: so much of his blows is left, and so much longer is the draught */ eases: [1, 0.8, 0.62], slower: [1, 1.15, 1.3],
} as const;
const blow = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, strike: 'arc', from: [0, 12], wind: 0.62, recover: 0.3, cd: 0, mul: 0.9, reach: 2.3, arc: 110, knock: 4, ...o });
export const BLOWS: Readonly<Record<'mallet' | 'all' | 'poke', Attack>> = {
  mallet: blow('mallet', 'In, one blow, out', {}),
  all: blow('all', 'Everything he has', { wind: 1.05, recover: 0.3, mul: 1.7, reach: 2.2, arc: 120, knock: 8, heavy: true }),
  poke: blow('poke', 'The chisel, short', { from: [0, 2.6], wind: 0.75, recover: 0.7, cd: 1.5, mul: 0.55, reach: 2, arc: 50, knock: 2 }),
};

// ---------------------------------------------------------------- the room
export interface MakDoor { n: number; /** the middle of its sill, on the inside */ at: Vec; /** m */ wide: number }
/** the room as the fight needs it: doors by their numbers from 1, and which three one wedge holds, its sill in the middle */
export interface Round { mid: Vec; r: number; doors: readonly MakDoor[]; groups: readonly (readonly [number, number, number])[]; /** the sill where a group's wedge goes in: one of its doors */ sills: readonly number[]; /** his way out of the fight: its door lets him go as long as it is open */ out: number }
/** twelve doors at even distances, 1 in the west and on with the clock: for tests, and as the plan was */
export function evenRound(mid: Vec, r = 4.5): Round {
  const at = (n: number): Vec => { const a = ((n - 1) / 12) * TAU; return { x: mid.x - Math.cos(a) * r, y: mid.y, z: mid.z - Math.sin(a) * r }; };
  return { mid, r, doors: Array.from({ length: 12 }, (_, i) => ({ n: i + 1, at: at(i + 1), wide: i === 0 || i === 6 ? 1.6 : 0.9 })), groups: [[12, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11]], sills: [1, 4, 7, 10], out: 1 };
}
export type MakEvent = { type: 'draught' | 'in' | 'out' | 'shut' | 'opens'; door: number } | { type: 'tap'; group: number; n: number } | { type: 'part'; part: 2 | 3 } | { type: 'caught' | 'wall' | 'beaten' };
export interface MakSetup { round: Round; tries?: number; on?: (e: MakEvent) => void; /** doors that somebody has nailed up for good */ nailed?: readonly number[]; /** his four men are gone */ alone?: boolean; /** he stands there when it begins, and goes out by a door first; without it he is behind them from the start */ from?: { at: Vec; facing: number } }
/** what he can do at a sill: kick a wedge in, or pull it out of the door he came by */
export interface Sill { group: number; does: 'wedge' | 'pull' }

type State = 'behind' | 'draught' | 'in' | 'stands' | 'out' | 'taps' | 'frame' | 'charge' | 'back';
const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

export class Mak implements Mind {
  readonly look: Shown = { stance: 'guard', k: 1 }; readonly dogged = true; readonly stays = true; readonly swivel = 12;
  /** in this room he is behind one more often than not: his blows never wait to be looked at */ readonly looms = 12;
  part: 1 | 2 | 3 = 1; state: State = 'behind'; /** which door he uses now, and which groups are wedged */ door = 0; readonly held = new Set<number>();
  /** the group he taps at, and how often he has */ tapping = -1; tapped = 0; /** s he reels and can be hit */ open = 0;
  private t: number = 1.2; private run: { x: number; z: number } | null = null; private struck_ = false; private saw: Act | null = null; private went = 0; private begun = false; private n = 0; private walls: RAPIER.RigidBody | null = null; private readonly locks = new Map<number, RAPIER.RigidBody>();
  constructor(readonly f: Foe, private readonly b: Grip, readonly o: MakSetup) {}

  // ---------------------------------------------------------------- doors
  private tell(e: MakEvent): void { this.o.on?.(e); }
  private at(n: number): MakDoor { return this.o.round.doors[n - 1]; }
  groupOf(n: number): number { return this.o.round.groups.findIndex((g) => g.includes(n as never)); }
  /** that door stands shut */
  shut(n: number): boolean { return this.part === 3 ? n !== this.door : !!this.o.nailed?.includes(n) || this.held.has(this.groupOf(n)); }
  get left(): number { return MAK.wedges - this.held.size; }
  /** he is in the room, for all to see */
  get here(): boolean { return this.state === 'in' || this.state === 'stands' || this.state === 'out' || this.state === 'frame' || this.state === 'charge' || this.state === 'back'; }
  /** a point behind that door, or on its sill (m from the wall's inside, outwards) */
  private past(n: number, m: number): { x: number; z: number } { const { mid } = this.o.round, { at } = this.at(n), l = flat(at, mid) || 1; return { x: at.x + ((at.x - mid.x) / l) * m, z: at.z + ((at.z - mid.z) / l) * m }; }
  /** Every doorway has something in it that stops the hero, and never Mak: behind them there are no flats to run into. The way out is free while it is open */
  private slab(n: number): Parameters<Fight['phys']['addStatic']>[0][number] { const { mid } = this.o.round, d = this.at(n), p = this.past(n, 0.12), yaw = Math.atan2(d.at.x - mid.x, d.at.z - mid.z); return { x: p.x, y: mid.y + 1.05, z: p.z, hx: d.wide / 2 + 0.05, hy: 1.05, hz: 0.06, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }; }
  private shuts(): void { const { phys } = this.f.fight, { doors, out } = this.o.round; this.walls = phys.addStatic(doors.filter((d) => d.n !== out).map((d) => this.slab(d.n))); }
  private lock(): void {
    const { phys } = this.f.fight, { out } = this.o.round, is = this.locks.get(out), shut = this.shut(out);
    if (shut && !is) this.locks.set(out, phys.addStatic([this.slab(out)])); else if (!shut && is) { phys.world.removeRigidBody(is); this.locks.delete(out); }
  }
  /** what he can press where he stands; null: nothing */
  offer(): Sill | null {
    const { f, o: { round } } = this; if (this.part === 3) return null; const h = f.fight.hero.pos;
    for (let g = 0; g < round.groups.length; g++) {
      if (flat(this.at(round.sills[g]).at, h) > MAK.reach) continue;
      if (this.held.has(g)) { if (this.tapping === g) return { group: g, does: 'wedge' }; if (round.groups[g].includes(round.out as never)) return { group: g, does: 'pull' }; continue; }
      if (this.left > 0 && !(this.here && this.groupOf(this.door) === g)) return { group: g, does: 'wedge' };
    }
    return null;
  }
  does({ group: g, does }: Sill): void {
    const sill = this.o.round.sills[g];
    if (does === 'pull') { this.held.delete(g); this.tell({ type: 'opens', door: sill }); this.lock(); return; }
    if (this.tapping === g) { this.tapping = -1; this.tapped = 0; this.goes('behind', MAK.away[1]); }
    this.held.add(g); this.tell({ type: 'shut', door: sill }); this.lock();
    // (he was about to come through one of them)
    if (this.state === 'draught' && this.groupOf(this.door) === g) this.goes('behind', 0.7);
  }

  // ---------------------------------------------------------------- him
  private goes(s: State, t = 0): void { this.state = s; this.t = t; }
  private get ease(): number { return Math.min(this.o.tries ?? 0, MAK.eases.length - 1); }
  private begins(): void { const k = MAK.eases[this.ease]; this.f.change(Object.values(BLOWS).map((a) => ({ ...a, mul: a.mul * k })), MAK.runs, this.floor); }
  private get floor(): number { return this.part === 3 ? 0 : Math.ceil(this.f.maxHp * (1 - this.part * THIRD)); }
  /** Which door next: one that stands open and that he does not watch, not the one he left by, and none with somebody before it if there is another */
  private picks(): number {
    const { f, o: { round } } = this, h = f.fight.hero, all = round.doors.filter((d) => !this.shut(d.n)); let best = 0, most = -Infinity;
    for (const d of all) { const a = Math.abs(angDiff(h.facing, Math.atan2(d.at.x - h.pos.x, d.at.z - h.pos.z))), near = flat(d.at, h.pos), k = a + (d.n === this.went ? -1.2 : 0) + (near < 1.5 ? -1.5 : 0) + (((d.n * 7 + this.n * 5) % 12) / 12) * 1.3; if (k > most) { most = k; best = d.n; } }
    return best;
  }
  /** the hero has gone out of the room: Mak doesn't follow him there, for behind his doors there is no floor that is his */
  private get alone(): boolean { const { mid, r } = this.o.round; return flat(this.f.fight.hero.pos, mid) > r + 0.6; }
  /** the same place, or the last of the room on the way to it */
  private inside(p: { x: number; z: number }): { x: number; z: number } { const { mid, r } = this.o.round, l = flat(p, mid), k = l > r - 0.4 ? (r - 0.4) / l : 1; return { x: mid.x + (p.x - mid.x) * k, z: mid.z + (p.z - mid.z) * k }; }
  private puts(p: { x: number; z: number }): void { this.b.put({ x: p.x, y: this.o.round.mid.y, z: p.z }); }
  /** in a straight line there, so fast; true when he is there */
  private moves(to: { x: number; z: number }, speed: number, near = 0.05): boolean {
    const { f } = this, d = flat(f.pos, to); if (d <= near) return true; const k = Math.min(1, (speed * DT) / d); this.puts({ x: f.pos.x + (to.x - f.pos.x) * k, z: f.pos.z + (to.z - f.pos.z) * k }); f.facing = Math.atan2(to.x - f.pos.x, to.z - f.pos.z); /* (so that his legs run) */ f.vel.x = Math.sin(f.facing) * speed; f.vel.z = Math.cos(f.facing) * speed; return d <= speed * DT + near;
  }
  /** stopped short: he reels, and is open for so long */
  private reels(secs: number): void { this.open = secs; this.b.drop(); this.goes('stands', secs); this.run = null; }

  tick(): void {
    const { f, b, o: { round } } = this, h = f.fight.hero.pos; if (!this.begun) { this.begun = true; this.shuts(); this.begins(); if (this.o.from) this.leaves(); else this.puts(this.past(4, 1)); } f.vel.x = f.vel.z = 0;
    this.lock(); this.open = Math.max(0, this.open - DT); this.t -= DT; if (f.st === 'stagger' || f.st === 'broken' || f.st === 'down') b.enter('fight');
    if (this.saw && f.act !== this.saw) { this.struck_ = this.saw.tell.struck === true; this.saw = null; } if (f.act) this.saw = f.act;
    const { look } = this; look.stance = this.open > 0 ? 'spent' : this.state === 'frame' ? 'frame' : this.here ? 'run' : 'gone'; look.spent = !this.here; look.k = this.open > 0 ? 0 : 1;
    if (this.part === 3) { this.third(h); return; }
    switch (this.state) {
      case 'behind': {
        this.puts(this.past(this.went || 4, 1)); if (this.t > 0 || this.alone) return;
        if (this.part === 2 && this.held.size && this.n % MAK.every[this.o.alone ? 1 : 0] === 1) { this.n++; const all = [...this.held]; this.tapping = all[this.n % all.length]; this.tapped = 0; this.goes('taps', MAK.tap); return; }
        this.n++; this.door = this.picks(); if (!this.door) { this.goes('behind', 0.5); return; }
        this.goes('draught', MAK.draught * MAK.slower[this.ease]); this.tell({ type: 'draught', door: this.door }); return;
      }
      case 'taps': {
        this.puts(this.past(round.sills[this.tapping], 1)); if (this.t > 0) return; this.tapped++; this.tell({ type: 'tap', group: this.tapping, n: this.tapped }); this.t = MAK.tap; if (this.tapped < MAK.taps) return;
        const g = this.tapping; this.tapping = -1; this.held.delete(g); this.door = round.sills[g]; this.tell({ type: 'opens', door: this.door }); this.goes('draught', 0.45); return;
      }
      case 'draught': {
        this.puts(this.past(this.door, 0.9)); if (this.t > 0) return; this.goes('in'); this.run = null; this.tell({ type: 'in', door: this.door });
        // (somebody stood beside it and waited: he runs into him)
        if (flat(this.at(this.door).at, h) < MAK.beside) { this.puts(this.past(this.door, -0.5)); this.tell({ type: 'caught' }); this.reels(MAK.caught); } return;
      }
      case 'in': {
        if (f.act) { if (!f.act.tell.struck && flat(f.pos, h) > 1.5) this.moves(this.inside(this.run ?? h), MAK.runs * 0.55, 1.4); return; }
        if (this.alone) { this.struck_ = false; this.leaves(); return; }
        if (this.struck_) { this.struck_ = false; this.goes('stands', MAK.stands); return; }
        if (flat(f.pos, h) > MAK.strikes) { this.moves(this.inside(h), MAK.runs); return; }
        b.face(h, 30); b.rest('mallet', 0); this.run = { x: h.x, z: h.z }; b.ask('mallet', { blind: true, far: true }); return;
      }
      case 'stands': { if (this.t > 0) { b.face(h, 2); return; } this.struck_ = false; this.leaves(); return; }
      case 'out': { if (!this.shut(this.door) && !this.moves(this.past(this.door, 0.9), MAK.leaves)) return; if (this.shut(this.door)) { this.leaves(); return; } this.went = this.door; this.tell({ type: 'out', door: this.door }); this.goes('behind', MAK.away[this.part - 1]); return; }
      default: this.goes('behind', 0.5);
    }
  }
  /** by the nearest door that is open and that nobody stands before */
  private leaves(): void {
    const { f, o: { round } } = this, h = f.fight.hero.pos, all = round.doors.filter((d) => !this.shut(d.n)); let best = this.door, least = Infinity;
    for (const d of all) { const k = flat(d.at, f.pos) + (flat(d.at, h) < 1.6 ? 4 : 0); if (k < least) { least = k; best = d.n; } } this.door = best; this.goes('out');
  }
  /** the last door */
  private third(h: Vec): void {
    const { f, b } = this, sill = this.past(this.door, 0.05), d = flat(f.pos, h);
    switch (this.state) {
      case 'frame': {
        this.puts(sill); if (f.act) return; b.face(h, 6); if (this.open > 0) return;
        if (d < 2.6) { this.t = Math.max(this.t, 1.6); b.ask('poke', { blind: true }); return; }
        if (this.t <= 0) { b.rest('all', 0); if (b.ask('all', { blind: true, far: true })) { this.run = null; this.goes('charge', 3); } } return;
      }
      case 'charge': {
        const { mid, r } = this.o.round;
        // (he takes aim until the last moment, and then he runs through where the hero stood)
        if (f.act && !f.act.tell.struck) { const left = f.act.tell.strikeAt - f.fight.time; if (left > 0.42) { b.face(h, 12); this.run = null; return; } if (!this.run) { const l = d || 1; this.run = { x: h.x + ((h.x - f.pos.x) / l) * 6, z: h.z + ((h.z - f.pos.z) / l) * 6 }; } }
        if (this.run) this.moves(this.run, MAK.charge); const out = flat(f.pos, mid) - (r - 0.45), leaves = !f.act || f.act.tell.struck;
        if (leaves && out > 0) { const l = flat(f.pos, mid); this.puts({ x: mid.x + ((f.pos.x - mid.x) / l) * (r - 0.45), z: mid.z + ((f.pos.z - mid.z) / l) * (r - 0.45) }); this.tell({ type: 'wall' }); this.open = MAK.hangs; b.drop(); this.goes('back', MAK.hangs); }
        else if (this.t <= 0) this.goes('back', 0.4); return;
      }
      case 'back': { if (this.t > 0) return; if (this.moves(sill, 3.2)) this.goes('frame', MAK.waits); return; }
      default: { if (this.state === 'stands' || this.state === 'in' || this.state === 'out') { b.drop(); } if (this.moves(sill, MAK.leaves)) this.goes('frame', MAK.waits); }
    }
  }
  fight(): boolean { return true; }
  parried(near: boolean): void { if (near && this.state !== 'frame') this.reels(MAK.turned); else if (near) this.open = 1.3; if (near && this.part === 3 && this.state === 'stands') { this.state = 'back'; this.t = MAK.turned; } }
  blow(b: Blow) {
    if (!this.here) return { amount: 0, poise: 0, knock: 0, blocked: true };
    const k = this.open > 0 ? MAK.soft : this.state === 'frame' ? MAK.frame : this.state === 'stands' ? MAK.still : MAK.fast; return { amount: b.amount * k, poise: 0, knock: 0 };
  }
  struck(): void {
    const { f } = this; if (this.part === 3 || f.hp > this.floor) return;
    this.part = (this.part + 1) as 2 | 3; this.open = 0; this.tapping = -1; this.b.drop(); this.run = null;
    if (this.part === 3) { const { round } = this.o, h = f.fight.hero.pos; /* (the one furthest from the hero: there is a whole room between them) */ this.door = round.doors.filter((d) => d.wide < 1.2 && !this.o.nailed?.includes(d.n)).sort((a, b) => flat(b.at, h) - flat(a.at, h))[0].n; for (let g = 0; g < round.groups.length; g++) this.held.add(g); this.goes('back', 0.6); }
    else { this.leaves(); }
    this.begins(); this.tell({ type: 'part', part: this.part });
  }
  last(): boolean { this.tell({ type: 'beaten' }); quits(this.f); return true; }
  end(): void { const { phys } = this.f.fight; if (this.walls) phys.world.removeRigidBody(this.walls); this.walls = null; for (const w of this.locks.values()) phys.world.removeRigidBody(w); this.locks.clear(); }
  /** degrees that leaf stands open now, of the `open` it can: for whoever draws it. The draught is the sign */
  turnOf(n: number, open: number, was: number, dt: number): number {
    const swings = this.state === 'draught' && this.door === n ? Math.sin(clamp(1 - this.t / MAK.draught, 0, 1) * Math.PI * 3) * 26 : 0, to = this.shut(n) ? 0 : open - Math.abs(swings); return was + (to - was) * Math.min(1, dt * (this.shut(n) ? 14 : 10));
  }
}
const kindOf = (o: MakSetup, made: (m: Mak) => void): OwnKind => ({
  id: 'mak', family: 'works', name: 'Mak', zh: '麥師傅', levels: [16, 18], elite: true, strong: true, asks: 'Close what you can’t watch.', outline: 'A thin man with a mallet, and a string of wedges round his neck.',
  hp: 13, speed: MAK.runs, keep: 1.6, poise: 999, radius: 0.4, height: 1.74, attacks: Object.values(BLOWS), mind: (f: Foe, b: Grip) => { const m = new Mak(f, b, o); made(m); return m; },
}) as unknown as OwnKind;
export function makIn(fight: Fight, level: number, o: MakSetup, more: ConstructorParameters<typeof Foe>[5] = {}): { foe: Foe; mak: Mak } {
  let mak!: Mak; const { round } = o, d = round.doors[3].at, at = o.from ? { ...o.from.at } : { x: d.x + (d.x - round.mid.x) * 0.2, y: round.mid.y, z: d.z + (d.z - round.mid.z) * 0.2 };
  const foe = fight.spawn('cleaver_boy', level, at, { ...more, own: kindOf(o, (m) => { mak = m; }), facing: o.from?.facing ?? 0, committed: true }); return { foe, mak };
}
