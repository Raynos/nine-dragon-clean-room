// A fight that is more than a fight: somebody with a name comes in, is met, changes as he loses, and has an end. What he is
// (how much he takes, what he does in each part) is said here; where his steam comes up is the place's own affair (Den.jets),
// or wherever there is room round the middle of his ground. Numbers and moments only: the page draws them (boss-view.ts).
import type { Vec } from '../core/hook';
import { G_PLATFORM, G_WORLD } from '../core/physics';
import { TAU } from '../core/rng';
import { KINDS, type Attack, type KindId } from '../foes/data';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import type { Fight } from './fight';

export interface BossPart {
  /** begins when so much of his health is left */
  at: number;
  attacks: readonly Attack[]; speed: number;
  /** steam comes up through the floor */
  jets?: boolean;
  /** how the part before it ends: he opens his cape, or his visor breaks */
  turn: 'cape' | 'glass' | null;
}
export interface BossPlan {
  kind: KindId; name: string; under: string;
  /** he drops in, and the fight waits until he has been seen */
  enters: boolean;
  /** against his kind: how much he takes, and how hard he hits */
  hp: number; dmg: number;
  parts: readonly BossPart[];
}

const line = (id: string, name: string, wind: number, recover: number, then?: string): Attack =>
  ({ id, name, strike: 'dash', from: id === 'dash' ? [3, 11] : [0, 16], wind, recover, cd: id === 'dash' ? 3.5 : 5, mul: 1.4, reach: 0.9, speed: 26, far: 10, knock: 5, chained: id !== 'dash', then });
/** out of the air on to whoever stands in the ring: not to be parried. `air`: he goes up for it by himself, wherever the hero is */
const dive = (id: string, name: string, wind: number, recover: number, then?: string): Attack =>
  ({ id, name, strike: 'leap', from: [0, 16], wind, recover, cd: 6, mul: 1.7, reach: 2.2, knock: 8, heavy: true, chained: id !== 'dive', then });
const slash = (wind: number, then?: string): Attack => ({ id: 'slash', name: 'Vibro slash', strike: 'arc', from: [0, 3], wind, recover: then ? 0.25 : 0.7, cd: 2.2, mul: 1.2, reach: 2.4, arc: 130, lunge: 0.8, knock: 4, then });
const back: Attack = { id: 'back', name: 'Back slash', strike: 'arc', from: [0, 3.6], wind: 0.5, recover: 0.9, cd: 2.2, mul: 1.2, reach: 2.5, arc: 150, lunge: 1, knock: 6, chained: true };

/** by the kind of who is sent as one (DenFoe.boss) */
export const BOSSES: Partial<Record<KindId, BossPlan>> = {
  neon_hawk: {
    kind: 'neon_hawk', name: 'Neon Hawk', under: 'Paid by the head', enters: true, hp: 4.6, dmg: 0.55,
    parts: [
      // three lines over the floor, and then he has to breathe
      { at: 1, turn: null, speed: KINDS.neon_hawk.speed, attacks: KINDS.neon_hawk.attacks },
      // the cape: he comes out of the air, twice, and the second time he lands badly
      { at: 0.75, turn: 'cape', speed: 5.8, attacks: [dive('dive', 'Hawk dive', 1.1, 0.2, 'dive2'), dive('dive2', 'Second dive', 0.95, 1.8), line('dash', 'Hawk cut', 0.75, 0.15, 'dash2'), line('dash2', 'Second cut', 0.6, 1.1), slash(0.6, 'back'), back] },
      // the visor gone, the steam up: quicker lines that end in a dive, and jets to stay out of, or to lead him into
      { at: 0.4, turn: 'glass', speed: 6.4, jets: true, attacks: [line('dash', 'Hawk cut', 0.65, 0.1, 'dash2'), line('dash2', 'Second cut', 0.55, 0.15, 'dash3'), line('dash3', 'Third cut', 0.55, 0.2, 'dive2'), dive('dive2', 'Last dive', 1, 2), dive('dive', 'Hawk dive', 1, 1.5), slash(0.55, 'back'), back] },
    ],
  },
};

/** s: the entrance and when his name stands there; a turn; the end; and before this nobody can press it away */
export const TIMES = { enter: 3.6, name: 1.3, cape: 1.5, glass: 2.3, end: 4.6, skip: 0.5 } as const;
/** he comes down from so high (m), so far in front of the hero at most and at least */
const HIGH = 9, OFF = [4.5, 7.5] as const;
/** at each turn the hero has a breath: so much of his health */
const BREATH = 0.45;
/** The jets. So many, so far from the middle and from each other (m), with so much air over them; how wide; hiss, blow and rest (s);
 *  how hard the hero is thrown up (m/s); how long he reels who is caught (s); how high the steam stands (m) */
export const JET = { most: 6, from: 2.5, to: 12, apart: 4.5, air: 6, r: 1.3, hiss: 1.5, blow: 2, rest: 2, lift: 17, reel: 2.6, high: 7 } as const;

export interface Jet { at: Vec; st: 'still' | 'hiss' | 'blow'; t: number; met: boolean }
export type BossCue = 'enter' | 'land' | 'cape' | 'glass' | 'hiss' | 'blow' | 'caught' | 'thrown' | 'over';
const FIRST = { attack: 1, heavy: 1, dodge: 1, jump: 1 } as const;
export type Press = keyof typeof FIRST;
export const PRESSES = Object.keys(FIRST) as Press[];

export class Boss {
  plan: BossPlan | null = null;
  foe: Foe | null = null;
  /** enter: he comes; fight; turn: from one part into the next; end: he lies there */
  st: 'none' | 'enter' | 'fight' | 'turn' | 'end' = 'none';
  /** which part, from 0 */
  part = 0;
  /** s in this state */
  t = 0;
  jets: Jet[] = [];
  /** where he is, or was */
  readonly last: Vec = { x: 0, y: 0, z: 0 };
  /** how far somebody had come with him, by his ground: who falls does not begin from nothing */
  private readonly reached = new Map<string, number>();
  private down = false;
  private next = 0;
  constructor(private readonly fight: Fight) { fight.on((e) => { if (e.type === 'kill' && e.foe === this.foe) this.over(); }); }

  /** the bar is there */
  get shown(): boolean { return this.st === 'fight' || this.st === 'turn' || this.named; }
  /** his name stands in the picture */
  get named(): boolean { return this.st === 'enter' && this.t > TIMES.name; }
  /** the picture is his: everybody stands and looks */
  get holds(): boolean { return this.st === 'enter' || this.st === 'turn' || this.st === 'end'; }
  get share(): number { return this.foe ? Math.max(0, this.foe.hp / this.foe.maxHp) : 0; }
  private get turns(): number { return TIMES[this.plan?.parts[this.part].turn ?? 'cape']; }
  private key(f: Foe): string { return `${f.den}|${f.kind.id}`; }
  /** as if nobody had ever met him */
  forget(): void { this.reached.clear(); this.clear(); }

  /** once a tick, after everybody; `pressed`: the player would go on */
  tick(pressed: () => boolean): void {
    const { fight } = this;
    if (this.st === 'none') { for (const f of fight.foes) if (f.alive && f.awake && f.boss) { this.begin(f, f.boss); break; } return; }
    this.t += M.tick;
    const f = this.foe!, skip = this.t > TIMES.skip && pressed();
    if (this.st === 'end') { if (this.t > TIMES.end || (this.t > 1.5 && skip)) this.clear(); return; }
    // (the hero fell, or he is gone with his ground: the next time begins where this one was)
    if (f.gone || !f.alive || fight.fighter.down || !f.awake) return this.clear();
    Object.assign(this.last, f.pos);
    if (this.holds) for (const x of fight.foes) if (x.alive) x.hold(0.2);
    if (this.st === 'enter') {
      if (f.grounded && !this.down) { this.down = true; this.cue('land', f.pos); }
      if (this.t > TIMES.enter || (skip && this.down)) this.go('fight');
    } else if (this.st === 'turn') {
      if (this.t > this.turns || (skip && this.t > 0.8)) { this.go('fight'); this.next = 0.6; }
    } else {
      const n = this.plan!.parts[this.part + 1];
      if (n && this.share <= n.at + 1e-6) this.turn();
      else this.blow(f);
    }
  }
  private begin(f: Foe, plan: BossPlan): void {
    const { fight } = this, been = this.reached.get(this.key(f));
    this.plan = plan; this.foe = f; this.down = false; this.part = 0; Object.assign(this.last, f.pos);
    if (been !== undefined) {
      this.part = been; f.hp = Math.min(f.hp, Math.floor(f.maxHp * plan.parts[been].at));
      this.dress(f); this.next = 1;
      return this.go('fight');
    }
    this.reached.set(this.key(f), 0);
    this.dress(f);
    if (!plan.enters) return this.go('fight');
    // in front of the hero, where there is room to come down
    const h = fight.heroGround, to = Math.atan2(f.pos.x - h.x, f.pos.z - h.z), far = Math.min(OFF[1], Math.max(OFF[0], Math.hypot(f.pos.x - h.x, f.pos.z - h.z)));
    let at: Vec = f.pos;
    for (let k = 0; k < 16; k++) {
      const a = to + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (TAU / 16), p = f.nav.nearest({ x: h.x + Math.sin(a) * far, y: h.y, z: h.z + Math.cos(a) * far }, 0.6);
      if (p && f.nav.lineClear(h, p) && !fight.phys.cast(p.x, p.y + 0.5, p.z, 0, 1, 0, HIGH, G_WORLD | G_PLATFORM)) { at = p; break; }
    }
    f.dropIn(at, HIGH);
    fight.shots.clear();
    this.cue('enter', at); this.go('enter');
  }
  /** what he does in this part, and no blow takes him past its end */
  private dress(f: Foe): void {
    const { parts } = this.plan!, p = parts[this.part], n = parts[this.part + 1];
    f.change(p.attacks, p.speed, n ? Math.floor(f.maxHp * n.at) : 0);
    this.jets = p.jets ? this.where(f) : [];
  }
  private turn(): void {
    const f = this.foe!, { fighter, shots } = this.fight;
    this.part++; this.reached.set(this.key(f), this.part);
    this.dress(f); shots.clear();
    fighter.hp = Math.min(fighter.maxHp, fighter.hp + fighter.maxHp * BREATH);
    this.cue(this.plan!.parts[this.part].turn ?? 'cape', f.chest); this.go('turn');
  }
  private go(to: Boss['st']): void { this.st = to; this.t = 0; }
  private cue(what: BossCue, at: Vec): void { this.fight.emit({ type: 'boss', what, at: { ...at }, foe: this.foe! }); }
  private over(): void {
    Object.assign(this.last, this.foe!.pos); this.reached.delete(this.key(this.foe!));
    this.cue('over', this.last);
    for (const j of this.jets) { j.st = 'blow'; j.t = 0; j.met = true; }
    for (const x of this.fight.foes) if (x.alive) x.hold(0.2);
    this.go('end');
  }
  clear(): void { this.plan = null; this.foe = null; this.jets = []; this.part = 0; this.go('none'); }

  // ---------------------------------------------------------------- the jets
  private where(f: Foe): Jet[] {
    const jet = (at: Vec): Jet => ({ at: { ...at }, st: 'still', t: 0, met: false }), given = this.fight.dens.jets(f.den);
    if (given.length) return given.map(jet);
    const out: Jet[] = [], c = f.nav.nearest(f.home, 2) ?? f.home, { phys } = this.fight;
    for (let r: number = JET.from; r <= JET.to; r += 1.5) for (let k = 0; k < 12 && out.length < JET.most; k++) {
      const a = ((k + r) / 12) * TAU, p = f.nav.nearest({ x: c.x + Math.sin(a) * r, y: c.y, z: c.z + Math.cos(a) * r }, 0.5);
      if (!p || Math.abs(p.y - c.y) > 1 || !f.nav.lineClear(c, p) || out.some((j) => Math.hypot(j.at.x - p.x, j.at.z - p.z) < JET.apart) || phys.cast(p.x, p.y + 0.3, p.z, 0, 1, 0, JET.air, G_WORLD | G_PLATFORM)) continue;
      out.push(jet(p));
    }
    return out;
  }
  /** two at a time, the ones nearest to the hero that did not blow last: a hiss and a ring first, then up with whoever stands there */
  private blow(f: Foe): void {
    const { hero } = this.fight, h = hero.pos, in_ = (p: Vec, j: Jet, more = 0): boolean => Math.hypot(p.x - j.at.x, p.z - j.at.z) < JET.r + more && Math.abs(p.y - j.at.y) < 1.2;
    for (const j of this.jets) {
      if (j.st === 'still') continue;
      j.t += M.tick;
      if (j.st === 'hiss' && j.t > JET.hiss) { j.st = 'blow'; j.t = 0; j.met = false; this.cue('blow', j.at); }
      else if (j.st === 'blow' && j.t > JET.blow) { j.st = 'still'; j.t = 0; }
      if (j.st !== 'blow') continue;
      if (in_(h, j) && hero.grounded && hero.toss(JET.lift)) this.cue('thrown', h);
      if (!j.met && f.grounded && in_(f.pos, j, f.kind.radius)) { j.met = true; f.crack(JET.reel); this.cue('caught', f.chest); }
    }
    if (!this.jets.length || (this.next -= M.tick) > 0) return;
    this.next = JET.hiss + JET.blow + JET.rest;
    const far = (j: Jet): number => Math.hypot(j.at.x - h.x, j.at.z - h.z) + (j.met ? 5 : 0), from = this.jets.filter((j) => j.st === 'still').sort((a, b) => far(a) - far(b));
    for (const j of this.jets) j.met = false;
    for (const j of from.slice(0, Math.max(1, Math.min(2, Math.floor(this.jets.length / 2))))) { j.st = 'hiss'; j.t = 0; this.cue('hiss', j.at); }
  }
}
