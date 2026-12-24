// Where foes live. A den is a volume, not a circle on a map: walking over a den, or under it, wakes nobody.
// Foes come into the world when the hero is near and go again when the hero is far.
import type { Vec } from '../core/hook';
import { crowds } from '../core/levels';
import type { Fight } from '../combat/fight';
import { FOES, KINDS, type KindId } from './data';
import type { Foe } from './foe';
import type { VariantId } from './variants';
import type { OwnKind } from './mind';
import { pathLength, type Box3, type Nav } from './nav';

export interface DenFoe { kind: KindId; /** one of kinds/, in place of `kind` */ own?: OwnKind; variant?: VariantId; at: Vec; facing?: number; /** stays up here: a sniper, or one who drops */ perch?: boolean; rare?: boolean; /** he is somebody, with an entrance, a bar and an end (combat/boss.ts) */ boss?: boolean; /** the first time it comes running to its place from here */ from?: Vec }
export interface Den {
  id: string; name: string; level: number;
  /** step into this and they come */
  box: Box3;
  foes: readonly DenFoe[];
  /** where a runner runs to, and the friend comes from */
  callAt?: Vec;
  /** the ground its foes keep to, if not the fight's own */
  nav?: Nav;
  /** Sent by a quest: once cleared, cleared for good; they do not give a fight up; and what was done to them stays done when
   *  the hero goes away */
  once?: boolean;
  /** A patrol: all of it walks so far and back again, until he is within `notices` of one of them (m). `box` holds the whole way */
  walks?: { by: Vec; pace: number; notices: number };
  /** They stand where the main way leads through: whoever is of this level or below isn't worth their while, and goes by unhurt until he strikes one of them */
  lets?: number;
  /** nobody comes here yet, for as long as this says so */
  waits?: () => boolean;
  /** as long as some of it are down, the rest keep their wounds */
  wounds?: boolean;
  /** Bystanders can walk past. Fight only after an intervention or a hit. */
  passive?: boolean;
  /** Delay after a clear, in fight seconds. Never refill on top of the player. */
  respawn?: number;
  /** They come back only while he cannot see it: nobody stands there from one picture to the next. From `SEEN` m on he may: a place he walks towards is not empty when he gets there. */
  unseen?: boolean; /** it belongs to the street, not to a mission or a story: it lets him be who has just been set down beside it (`breathes`) */ street?: boolean;
  /** He waits for them: the rest of a gang whose first men have just fallen, or the next gang while his contract still needs men of it. They come although he stands there and looks (`entry`) */
  late?: boolean;
  /** He has looked at their place for so long that they come although he does: the next time from the edge, on their feet */
  enters?: boolean;
  /** Wait for an entrance that can dispatch the whole party. */
  reinforce?: boolean;
  /** Pale Sister’s shield drone was broken during this visit. */
  mirrorBroken?: boolean;
  /** where steam can come up through the floor: a boss may use it */
  jets?: readonly Vec[];
  /** they come for the hero as soon as they are there, the first time */
  coming?: boolean;
}

const outside = (p: Vec, b: Box3) => Math.hypot(
  Math.max(b.min.x - p.x, 0, p.x - b.max.x), Math.max(b.min.y - p.y, 0, p.y - b.max.y), Math.max(b.min.z - p.z, 0, p.z - b.max.z),
);

interface Camp {
  den: Den; foes: Foe[]; clearedAt: number; in: boolean;
  /** Which members were defeated, and how much health each survivor still has. */
  dead: Set<number>; deadAt: number; left: Map<number, number>;
  first: boolean; engage: boolean; retryAt: number;
  /** since when the late ones look for a way in, and how many places they have tried */
  due?: number; tries: number;
  /** since when only he keeps them away: he stands there, or looks */
  kept?: number;
}

/** m: nobody comes in nearer to him than that, if there is any other place; and never nearer than `NEAREST`. s: so late, and they come in any case */
const EDGE = 7, NEAREST = 4.5; export const DUE = 12;
/** s: so long he can keep a gang away by looking at its place. After that it walks in (`entry`) */
export const PATIENCE = 10;
/** m: a man who appears farther off than this is a few dots in the picture */
/** so far (m) from their ground he has to be before a gang comes back that kept off it for a story */ const LEFT = 12;
const SEEN = 45;
/** Whoever has just been set down (the page opened, a travel stop, set free, up again after a defeat) gets a breath: s of play, and m he may come nearer to one of them before they notice him after all */
export const BREATH = { secs: 10, nearer: 2, /** s after which they walk in from the edge, if he opened the page on their ground and is still there: he may have a contract against them */ back: 20 } as const;

export class Dens {
  /** ground where nobody fights him: no camp wakes while he stands there, and whoever followed him turns back */
  quiet: ((at: Vec) => boolean) | null = null;
  /** For whoever has just begun: this camp does not come at him now, for others are on him. And so many may be awake at once before nobody can call a friend */
  holds: ((id: string) => boolean) | null = null; most: (() => number) | null = null;
  /** Until his first win a gang does not come at him together: one steps up, and the next when that one is down or after so many seconds. 0: all at once */
  steps: (() => number) | null = null; private readonly next = new Map<string, number>();
  /** A story has their ground for itself now: these camps don't come and don't wake, and whoever stands there goes once nobody looks */
  readonly rests = new Set<string>(); /** Patrols that let him by, for as long as he leaves them alone */ readonly passes = new Set<string>(); /** those who kept off, until he has left their ground: they don't stand there all at once as the story ends */ private readonly away = new Set<string>();
  private live = new Map<string, Camp>(); private breath: { at: Vec; from: number; opened: boolean } | null = null; private readonly walksIn = new Map<string, number>();
  constructor(private fight: Fight, dens: readonly Den[]) { for (const den of dens) this.add(den); }
  add(den: Den): void { if (!this.live.has(den.id)) this.live.set(den.id, { den, foes: [], clearedAt: -Infinity, in: false, dead: new Set(), deadAt: 0, left: new Map(), first: true, engage: !!den.coming, retryAt: 0, tries: 0 }); }
  has(id: string): boolean { return this.live.has(id); }
  /** He has just been set down where he stands: the street's gangs let him be for a while. Whoever a mission or a story sends does not.
   *  `opened`: the page has just been opened there. Then whoever has his ground right there isn't back yet, and comes when he has left it */
  breathes(opened = false): void {
    // (the city sets him down once more where he stood, a moment after the page has opened: that is still the opening)
    const { time, hero } = this.fight, still = !!this.breath?.opened && time - this.breath.from < BREATH.secs; this.breath = { at: { ...hero.pos }, from: time, opened: opened || still };
  }
  private notBack(d: Camp): void {
    const b = this.breath; if (!b?.opened || !(d.den.unseen || d.den.street) || this.fight.time - b.from >= BREATH.secs || outside(b.at, d.den.box) > 0 || d.foes.some((x) => x.awake)) return;
    if (d.in) this.empty(d); this.away.add(d.den.id); this.walksIn.set(d.den.id, b.from + BREATH.back);
  }
  private backNow(d: Camp, far: number): void {
    const { id } = d.den, at = this.walksIn.get(id); if (at === undefined) return; if (far >= LEFT) { this.walksIn.delete(id); return; }
    if (this.fight.time >= at) { this.walksIn.delete(id); this.away.delete(id); d.den.enters = true; }
  }
  private lets(d: Camp, h: Vec): boolean {
    const b = this.breath; if (!b || !(d.den.unseen || d.den.street)) return false; if (this.fight.time - b.from >= BREATH.secs) { this.breath = null; return false; }
    // (by his own steps, not by theirs: a patrol that comes along the street hasn't been walked up to)
    return !d.foes.some((x) => x.awake || Math.hypot(b.at.x - x.pos.x, b.at.z - x.pos.z) - Math.hypot(h.x - x.pos.x, h.z - x.pos.z) > BREATH.nearer);
  }
  remove(id: string): void {
    const d = this.live.get(id);
    if (d) { this.empty(d); this.live.delete(id); }
  }
  /** A chapter verdict settles this den even when a loaded scene has no live fight body. */
  retire(id: string, keep: Foe | null): void {
    const d = this.live.get(id);
    if (!d) return;
    for (const foe of d.foes) if (foe !== keep) this.fight.remove(foe);
    d.foes = []; d.in = false; d.clearedAt = this.fight.time; d.dead.clear(); d.left.clear();
    d.den = { ...d.den, once: true };
  }
  /** A saved camp retains its cooldown and the posts that are already empty. `left`: the health of the others, 0 to 1, by place */
  restore(id: string, remaining: number, missing: readonly number[] = [], left: Readonly<Record<number, number>> = {}): void {
    const d = this.live.get(id);
    if (!d || d.in || d.den.once) return;
    const since = this.fight.time + remaining - (d.den.respawn ?? FOES.respawn);
    if (missing.length) {
      d.dead = new Set(missing);
      d.left = new Map(Object.entries(left).map(([n, x]) => [Number(n), x]));
      d.deadAt = since;
    } else {
      d.clearedAt = since;
      d.first = false;
    }
  }
  /** whoever still stands there goes, and in so many seconds they are back */
  leaves(id: string, remaining: number): void { const d = this.live.get(id); if (!d || d.den.once) return; this.empty(d); d.in = false; d.dead.clear(); d.left.clear(); this.restore(id, remaining); }
  returnIn(id: string): number | null {
    const d = this.live.get(id);
    return d && !d.in && d.clearedAt > -Infinity ? Math.max(0, d.clearedAt + (d.den.respawn ?? FOES.respawn) - this.fight.time) : null;
  }
  /** Capture a hunting foe on the kill frame, before a save or streaming tick. */
  noteReinforcementDefeat(foe: Foe): boolean {
    const d = this.live.get(foe.den);
    if (!d?.den.reinforce || foe.place < 0) return false;
    this.remember(d, foe.place);
    return true;
  }
  reinforcementState(id: string): { remaining: number; missing?: number[] } | null {
    const d = this.live.get(id);
    if (!d?.den.reinforce) return null;
    const ready = this.returnIn(id);
    if (ready !== null) return { remaining: ready };
    if (!d.dead.size) return null;
    const remaining = Math.max(0, d.deadAt + (d.den.respawn ?? FOES.respawn) - this.fight.time);
    if (d.dead.size === d.den.foes.length) return { remaining };
    return remaining > 0 ? { remaining, missing: [...d.dead] } : null;
  }
  private remember(d: Camp, place: number): void {
    if (d.dead.has(place)) return;
    d.dead.add(place);
    d.deadAt = this.fight.time;
  }
  /** A distant work board can dispatch the next wave. Streaming and the
   * ordinary checks around an entrance still decide when it can appear. */
  prepare(id: string): void {
    const d = this.live.get(id);
    if (!d || d.den.once || !this.cleared(id) || (!d.den.late && outside(this.fight.hero.pos, d.den.box) < 6)) return;
    d.clearedAt = Math.min(d.clearedAt, this.fight.time - (d.den.respawn ?? FOES.respawn));
  }
  /** Whoever gave up and still stands there goes before the next ones come, once he looks away: otherwise they would wait their whole time for him.
   *  `late`: the next ones come while the hero stays, so after a while (`DUE`) he goes in any case */
  sweeps(id: string, late = false): void {
    const d = this.live.get(id), f = this.fight; if (!d?.in || !this.over(d) || d.foes.some((x) => x.alive && !x.yielded)) return;
    if (d.foes.some((x) => x.alive && f.seesAt(x.pos)) ? late && f.time - d.deadAt >= DUE : late || outside(f.hero.pos, d.den.box) > 0) this.empty(d);
  }
  /** An interaction may trigger a fight before the next streaming tick. */
  engage(id: string): void {
    const d = this.live.get(id);
    if (!d || this.cleared(id)) return;
    if (d.in) this.wake(d); else d.engage = true;
  }

  tick(): void {
    const f = this.fight, h = f.hero.pos;
    for (const d of this.live.values()) {
      const far = outside(h, d.den.box), rests = this.rests.has(d.den.id);
      if (rests && d.in && !d.foes.some((x) => x.alive && (x.awake || (Math.hypot(h.x - x.pos.x, h.y - x.pos.y, h.z - x.pos.z) < SEEN && f.seesAt(x.pos))))) this.empty(d);
      this.notBack(d); this.backNow(d, far); if (rests) this.away.add(d.den.id); else if (far >= LEFT) this.away.delete(d.den.id);
      if (!rests && !this.away.has(d.den.id) && !d.in && far < FOES.spawnFrom && this.ready(d, far)) this.fill(d);
      // (in a street camp who gave up is out of it like the dead: he goes with the others, and they come back without him)
      if (d.in && d.den.wounds) for (const x of d.foes) if (x.yielded && x.place >= 0) this.remember(d, x.place);
      // the hero is well away, or the ground under one of them has gone with its cell: all of them, till next time
      if (d.in && this.over(d) && (far > 0 || d.den.late) && f.time - d.deadAt >= (d.den.respawn ?? FOES.respawn)) { this.empty(d); /* (whoever keeps them says first who is next) */ if (d.den.late) d.retryAt = f.time + .5; }
      else if (d.in && (d.den.wounds || !d.foes.some((x) => x.yielded)) &&
          ((far > FOES.spawnTo && !d.foes.some((x) => x.awake)) || !d.foes.every((x) => f.ready(x.pos)))) this.empty(d);
      if (!d.in) continue;
      d.foes = d.foes.filter((x) => { if (!x.alive && x.place >= 0) this.remember(d, x.place); return x.alive; });
      if (!d.foes.length) { d.in = false; d.clearedAt = f.time; d.dead.clear(); d.left.clear(); continue; }
      if (!rests && !d.den.passive && far === 0 && !f.fighter.down && this.noticed(d, h) && !this.lets(d, h) && !this.quiet?.(h) && !this.holds?.(d.den.id)) this.comes(d, h);
    }
  }
  private noticed({ den: { id, walks, lets = 0 }, foes }: Camp, h: Vec): boolean { if (this.fight.fighter.level <= lets && !foes.some((x) => x.awake)) return false; return !walks || foes.some((x) => x.awake || !this.passes.has(id) && Math.hypot(x.pos.x - h.x, x.pos.z - h.z) < walks.notices); }
  private ready(d: Camp, far: number): boolean {
    const { den, clearedAt, first } = d, f = this.fight;
    if (d.retryAt > f.time || den.waits?.()) return false;
    if (clearedAt !== -Infinity) {
      if (den.once || f.time - clearedAt < (den.respawn ?? FOES.respawn)) return false;
      const h = f.hero.pos, near = (p: Vec) => Math.hypot(h.x - p.x, h.y - p.y, h.z - p.z) <= 3;
      if (!den.late && den.callAt && (near(den.callAt) || !f.ready(den.callAt))) return false;
      if (den.late || !(far === 0 || den.foes.some((x) => near(x.at)) || (den.unseen && this.watched(den)))) d.kept = undefined;
      else { d.kept ??= f.time; if (!den.unseen || f.time - d.kept < PATIENCE) return false; den.enters = true; }
    }
    return den.foes.every((x) => f.ready(x.at) && (!first || !x.from || f.ready(x.from)));
  }
  /** he sees one of their places from near by */
  private watched(den: Den): boolean { const f = this.fight, h = f.hero.pos; return den.foes.some(({ at }) => Math.hypot(h.x - at.x, h.y - at.y, h.z - at.z) < SEEN && f.seesAt(at)); }
  /** Reinforcements file in through the call point when they can walk back to their posts.
   *  Give each a separate patch of solid floor even in a crowded doorway. */
  private arrival(d: Camp, at: Vec, to: Vec, reserved: readonly Vec[] = []): Vec | undefined {
    const nav = d.den.nav ?? this.fight.nav;
    const fringe = d.den.reinforce ? [[-2, 0], [2, 0], [0, -2], [0, 2]] : [];
    for (const [x, z] of [[0, 0], [-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1], ...fringe]) {
      const p = nav.nearest({ x: at.x + x * 1.25, y: at.y, z: at.z + z * 1.25 }, 0.5);
      if (!p || !this.fight.ready(p) || d.foes.some((f) => crowds(f.pos, p, 1.05))) continue;
      if (d.den.reinforce && (Math.hypot(this.fight.hero.pos.x - p.x, this.fight.hero.pos.y - p.y, this.fight.hero.pos.z - p.z) < 3 ||
          reserved.some((q) => crowds(q, p, 1.05)))) continue;
      if (nav.lineClear(p, to) || nav.path(p, to)) return p;
    }
  }
  /** Where the late ones come in: from the edge of the box, else from round him, out of his sight if there is such a place. Too near on every side: the farthest that he doesn't
   *  look at. Two places a try, for a way that isn't there takes longest to find; and once they are `DUE` late they stand at their posts, whatever he sees */
  private entry(d: Camp, foes: readonly DenFoe[]): Vec[] | null {
    const f = this.fight, h = f.hero.pos, nav = d.den.nav ?? f.nav, { min, max } = d.den.box, to = foes[0]!.at, off = (p: Vec): number => Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z);
    d.due ??= f.time; if (f.time - d.due >= DUE) return foes.map(({ at }) => (off(at) > 3 ? at : this.aside(nav, at, off) ?? at));
    const all: { p: Vec; worth: number }[] = [], adds = (p: Vec, edge: boolean): void => { const m = off(p), far = m > EDGE + 2; if (m >= NEAREST) all.push({ p, worth: Math.min(m, 18) - Math.max(0, m - 18) + (f.seesAt(p) ? 0 : 100) + (far ? (edge ? 200 : 40) : 0) }); };
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), k = 1 / Math.max(Math.abs(x), Math.abs(z)); adds({ x: (min.x + max.x) / 2 + (x * k * (max.x - min.x)) / 2, y: to.y, z: (min.z + max.z) / 2 + (z * k * (max.z - min.z)) / 2 }, true); if (i % 2) for (const m of [12, 9.5, 7.5, 5.5]) adds({ x: h.x + x * m, y: h.y, z: h.z + z * m }, false); }
    all.sort((a, b) => b.worth - a.worth); const n = d.tries; d.tries += 2;
    for (const { p } of all.slice(n % all.length, (n % all.length) + 2)) {
      const at = nav.nearest(p, 2.5); if (!at || off(at) < NEAREST || !f.ready(at)) continue; const way = nav.lineClear(at, to) ? [to] : nav.path(at, to, 4000); if (!way || pathLength(at, way) > 45) continue;
      const in_ = [at]; for (const x of foes.slice(1)) in_.push(this.beside(nav, at, in_) ?? x.at);
      // (in a narrow passage there is no room beside the first: the next one stands at his post then, and if he himself is there, they come in by another way)
      if (in_.some((q) => off(q) < 3)) continue; return in_;
    }
    return null;
  }
  /** room for the next one, next to where the first comes in */
  private beside(nav: Nav, at: Vec, taken: readonly Vec[]): Vec | null { for (const m of [1.3, 2.4]) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, p = nav.nearest({ x: at.x + Math.sin(a) * m, y: at.y, z: at.z + Math.cos(a) * m }, 0.5); if (p && this.fight.ready(p) && !taken.some((q) => crowds(q, p, 1.05)) && nav.lineClear(p, at)) return p; } return null; }
  /** he stands on that very post: a few steps from it */
  private aside(nav: Nav, at: Vec, off: (p: Vec) => number): Vec | null { for (const m of [5, 4]) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, p = nav.nearest({ x: at.x + Math.sin(a) * m, y: at.y, z: at.z + Math.cos(a) * m }, 1); if (p && off(p) > 3 && this.fight.ready(p) && nav.lineClear(p, at)) return p; } return null; }
  private empty(d: Camp): void {
    const whole = this.whole(d);
    for (const x of d.foes) { if (!whole && x.alive && !x.yielded && x.place >= 0) d.left.set(x.place, x.hp / x.maxHp); this.fight.remove(x); }
    d.foes = []; d.in = false;
    if (this.over(d)) { d.clearedAt = d.deadAt; d.dead.clear(); d.left.clear(); }
  }
  /** a street camp with nobody left in it who fights */
  private over(d: Camp): boolean { return !!d.den.wounds && d.dead.size === d.den.foes.length; }
  private fill(d: Camp): void {
    const entrance = d.clearedAt !== -Infinity ? d.den.callAt : undefined;
    const arrivals: Vec[] = [];
    if ((d.den.enters || (d.den.late && d.clearedAt !== -Infinity)) && (outside(this.fight.hero.pos, d.den.box) < 6 || this.watched(d.den))) { const at = this.entry(d, d.den.foes); if (!at) { d.retryAt = this.fight.time + .5; return; } arrivals.push(...at); }
    d.due = d.kept = undefined; d.tries = 0; d.den.enters = false;
    if (entrance && d.den.reinforce) for (const x of d.den.foes) {
      const at = this.arrival(d, entrance, x.at, arrivals);
      if (!at) { d.retryAt = this.fight.time + .5; return; }
      arrivals.push(at);
    }
    d.in = true;
    d.clearedAt = -Infinity;
    // (the dead stay dead: for good, if a quest sent them; else until somebody else has had time to come)
    if (!d.den.once && this.fight.time - d.deadAt >= (d.den.respawn ?? FOES.respawn)) { d.dead.clear(); d.left.clear(); }
    let lead = FOES.race.lead;
    for (const [n, x] of d.den.foes.entries()) {
      if (d.dead.has(n)) continue;
      const r = x.own || x.variant || x.boss ? undefined : KINDS[x.kind].rare;
      const from = arrivals[n] ?? (d.first ? x.from : !x.perch && entrance ? this.arrival(d, entrance, x.at) : undefined);
      d.foes.push(this.fight.spawn(x.kind, d.den.level, from ?? x.at, { own: x.own, variant: x.variant, facing: x.facing, perch: x.perch, den: d.den.id, nav: d.den.nav, boss: x.boss, rare: x.rare ?? (!!r && this.fight.rng.chance(r.chance)) }));
      { const f = d.foes[d.foes.length - 1], w = d.den.walks; if (w) f.round = { to: { x: x.at.x + w.by.x, y: x.at.y + w.by.y, z: x.at.z + w.by.z }, back: { ...x.at }, pace: w.pace, rest: 1 }; f.place = n; f.hp = Math.max(1, Math.round(f.maxHp * (d.left.get(n) ?? 1))); }
      if (from) { const f = d.foes[d.foes.length - 1]; f.home = { ...x.at }; f.race = { to: x.at, lead }; lead += 3; }
    }
    d.first = false;
    if (d.engage) { d.engage = false; this.wake(d); }
  }
  private wake(d: Camp): void {
    const asleep = !d.foes.some((x) => x.awake);
    for (const x of d.foes) x.wake();
    if (asleep && d.foes.some((x) => x.awake)) this.fight.emit({ type: 'wake', den: d.den.id });
  }
  /** he has been noticed: all of them, or one after the other (`steps`), the nearest first */
  private comes(d: Camp, h: Vec): void {
    const secs = this.steps?.() ?? 0; if (!secs) { this.wake(d); return; } const { time } = this.fight, up = d.foes.filter((x) => x.alive && !x.yielded), rest = up.filter((x) => !x.awake);
    if (!rest.length || (rest.length < up.length && time < (this.next.get(d.den.id) ?? time + secs))) { if (!this.next.has(d.den.id)) this.next.set(d.den.id, time + secs); return; }
    this.next.set(d.den.id, time + secs); rest.reduce((a, b) => (Math.hypot(b.pos.x - h.x, b.pos.z - h.z) < Math.hypot(a.pos.x - h.x, a.pos.z - h.z) ? b : a)).wake(); if (rest.length === up.length) this.fight.emit({ type: 'wake', den: d.den.id });
  }
  /** one of them was hurt: they all know */
  alarm(foe: Foe): void { const d = this.live.get(foe.den); if (d && !this.holds?.(foe.den) && !this.steps?.()) this.wake(d); else foe.wake(); }
  callAt(foe: Foe): Vec | null { return this.live.get(foe.den)?.den.callAt ?? null; }
  /** a friend joins for this fight */
  join(foe: Foe): void { this.live.get(foe.den)?.foes.push(foe); }
  /** back home after a chase: the friend of a call goes his own way */
  settle(foe: Foe): void { if (!foe.friend) return; const d = this.live.get(foe.den); if (d) d.foes = d.foes.filter((x) => x !== foe); this.fight.remove(foe); }
  /** the hero fell: whoever still lives is back where they were, whole; whoever was beaten stays beaten */
  reset(): void { for (const d of this.live.values()) { for (const x of d.foes) if (!x.alive && x.place >= 0) this.remember(d, x.place); this.empty(d); d.left.clear(); } }
  /** sent here for a fight that has to be fought */
  keeps(id: string): boolean { return !!this.live.get(id)?.den.once; }
  /** do those who go home get well there? */
  heals(id: string): boolean { const d = this.live.get(id); return !d || this.whole(d); }
  private whole(d: Camp): boolean { return !d.den.once && !(d.den.wounds && (d.dead.size > 0 || d.foes.some((x) => x.place >= 0 && (x.yielded || !x.alive)))); }
  /** what health each who still stands has, 0 to 1, by his place, whether he is there now or not. Nothing, if they get well */
  wounds(id: string): Record<number, number> {
    const d = this.live.get(id);
    if (!d || this.whole(d)) return {};
    return Object.fromEntries(d.in ? d.foes.filter((x) => x.alive && !x.yielded && x.place >= 0).map((x) => [x.place, x.hp / x.maxHp]) : d.left);
  }
  mirrorBroken(id: string): boolean { return this.live.get(id)?.den.mirrorBroken === true; }
  jets(id: string): readonly Vec[] { return this.live.get(id)?.den.jets ?? []; }
  /** Distance from uncleared ground. A voluntary challenge that is still
   * asleep may have a smaller buffer for a peaceful walk past it. */
  inside(p: Vec, r = 0, unchallenged = r): boolean {
    for (const d of this.live.values()) {
      if (this.cleared(d.den.id)) continue;
      const quiet = d.den.passive && !d.foes.some(f => f.awake);
      if (outside(p, d.den.box) <= (quiet ? unchallenged : r)) return true;
    }
    return false;
  }
  /** its ground */
  box(id: string): Box3 | null { return this.live.get(id)?.den.box ?? null; }
  cleared(id: string): boolean {
    const d = this.live.get(id);
    return !!d && (d.in ? d.foes.some((f) => f.yielded) && d.foes.every((f) => f.yielded || !f.alive) : d.clearedAt > -Infinity);
  }
  of(id: string): readonly Foe[] { return this.live.get(id)?.foes ?? []; }
}
