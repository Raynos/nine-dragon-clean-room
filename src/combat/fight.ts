// A fight, whole: the Courier, the foes, what flies between them, and who may attack. The game calls tick()
// in place of the Mover's own, once per M.tick. No renderer: the tests and a bot run the same thing.
import type { Look, Mover } from '../actors/mover';
import type { Vec } from '../core/hook';
import type { Physics } from '../core/physics';
import type { Place } from '../core/place';
import { angDiff, Rng, TAU } from '../core/rng';
import { FOES, type KindId } from '../foes/data';
import { PERKS } from '../game/items';
import { Dens, type Den } from '../foes/dens';
import { Reach } from '../foes/reach';
import { Foe } from '../foes/foe';
import type { Nav } from '../foes/nav';
import type { MoveLayer } from '../moves/layer';
import { M } from '../metrics';
import { expectedTier, foeXp } from './balance';
import { Boss, PRESSES } from './boss';
import { EASE, eased, type Ease } from './ease';
import { tellLive, type Cause, type FightEvent, type Tell, type Tip, type WallStrike } from './events';
import { Fighter, type FightControls } from './fighter';
import { Hold } from './hurt';
import { Pace } from './pace';
import { Shots } from './shots';
import { TrainFight } from './train';

export interface FightSetup {
  place: Place; hero: Mover; nav: Nav; level: number;
  /** the six-weapon campaign kit */
  stackKit?: boolean;
  dens?: readonly Den[];
  /** weapon tier; what the main quest would have given by this level unless said */
  tier?: number;
  seed?: number | string;
  /** is this ground wet? (the arc crossbow's current runs on it) */
  wet?: (p: Vec) => boolean;
  /** is the ground here in? In the city, dens wake and sleep with the streaming cells */
  ready?: (p: Vec) => boolean;
  /** once the hero has moved and before anybody else does: rides, rescue */
  moved?: () => void;
  /** Is he on something that moves, with a fight on it (src/move/deck.ts)? Then `moved` comes last, before the world's step: all swing and step against one and the same deck */
  aboard?: () => boolean;
}

const STILL: FightControls = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
/** a boss lies there for as long as his end is looked at (s) */
const LAID = 6;

export class Fight {
  readonly place: Place;
  readonly phys: Physics;
  readonly hero: Mover;
  readonly nav: Nav;
  readonly rng: Rng;
  readonly fighter: Fighter;
  /** easy, normal or hard (ease.ts); it may change at any time, and nothing that has already begun gets worse for him by it: not
   *  a blow in the air (`costs`), nor a fall that easy would have saved him from */
  get ease(): Ease { return this.easeNow; }
  set ease(e: Ease) {
    this.easeNow = e;
    if (!('easy' in this.hero)) return; // (move/climber.ts)
    this.falling = !e.saves && !!this.hero.easy && !this.hero.grounded;
    if (!this.falling) this.hero.easy = e.saves;
  }
  private easeNow: Ease = EASE.normal;
  /** easy was left in the middle of a jump: it still holds until he stands */
  private falling = false;
  /** the level each blow was shown on */
  private readonly shown = new WeakMap<Tell, Ease>();
  /** so much of its worth a blow has for whoever has lost here before (zone/open.ts) */ kinder = 1;
  /** what a blow takes: by the gentler of the level it was shown on and the one there is now */
  costs(tell: Tell, blow: number, full: number): number { const made = blow * this.kinder; return Math.min(tell.foe.rank === 'common' && this.most < 1 ? Math.max(1, Math.floor(full * this.most)) : Infinity, eased(this.easeNow, made, full), eased(this.shown.get(tell) ?? this.easeNow, made, full)); }
  /** the share of his health one blow of an ordinary man takes at the most (1: whatever it takes). The open city sets it (zone/grounds.ts) */
  most = 1;
  readonly director = new Pace(() => this.ease, (f) => !!f.kind.hops || this.inView(f));
  readonly train = new TrainFight(this);
  readonly shots: Shots;
  readonly dens: Dens;
  /** whoever was sent and finds no way to him */ private readonly reach = new Reach(this);
  /** whoever in it has a name */
  readonly boss: Boss;
  /** what the bosses have taught him (src/moves/); none: he fights as he always did */
  moves: MoveLayer | null = null;
  /** what he is told to do now, as long as it stands here. Whoever sets it takes it away again */ tip: Tip | null = null;
  foes: Foe[] = [];
  readonly clouds: { at: Vec; r: number; until: number }[] = [];
  /** who has marked the courier, and until when */
  markedBy: Foe | null = null;
  private markedTo = 0;
  time = 0;
  look: Look = { yaw: 0, pitch: 0 };
  /** the last floor the hero stood on: what a foe on foot makes for */
  readonly heroGround: Vec;
  /** nobody is hurt and no blow begins: a scene has just given him back */
  shield = false;
  /** aim help for a thumb, not a mouse */
  thumb = false;
  readonly wet: (p: Vec) => boolean;
  readonly ready: (p: Vec) => boolean;
  private readonly moved?: () => void;
  private readonly onDeck?: () => boolean;
  /** the jiangshi's beat falls on this tick */
  beatNow = false;
  private beats = 0;
  /** a blow holds the two it is between, and nobody else (combat/hurt.ts) */
  private readonly hold = new Hold();
  private ids = 0;
  private ears: readonly { readonly f: (e: FightEvent) => void; readonly of: Foe | undefined }[] = [];

  constructor(s: FightSetup) {
    this.place = s.place; this.phys = s.place.phys; this.hero = s.hero; this.nav = s.nav;
    this.rng = new Rng(s.seed ?? 1);
    this.wet = s.wet ?? (() => false);
    this.ready = s.ready ?? (() => true);
    this.moved = s.moved; this.onDeck = s.aboard;
    this.heroGround = { ...s.hero.pos };
    this.fighter = new Fighter(this, s.hero, s.level, s.tier ?? expectedTier(s.level), !!s.stackKit);
    this.shots = new Shots(this.phys, () => this.hero.pos, () => this.foes, (p) => this.inSmoke(p));
    this.dens = new Dens(this, s.dens ?? []);
    this.boss = new Boss(this);
    this.on((e) => { if (e.type === 'hurt') this.director.landed(this.time); if (e.type === 'tell') this.shown.set(e.tell, this.easeNow); });
  }

  /** Hears all that happens, until what it gives back is called. The city's fight lives as long as the city: whoever comes and goes there has to stop listening, or he stays in memory
   *  with all that is his (23 December 2026: every boss who had ever stood there, head and all). A fighter names himself in `of`: with him it ends by itself */
  on(f: (e: FightEvent) => void, of?: Foe): () => void { const ear = { f, of }; this.ears = [...this.ears, ear]; return () => { this.ears = this.ears.filter((x) => x !== ear); }; }
  private readonly fittings = new Set<(wall:WallStrike)=>void>();
  /** Thin fittings like a brass bolt sit proud of the collision slab.
   * Resolve them before sound, haptics and particles see the contact. */
  onWall(f:(wall:WallStrike)=>void):()=>void {
    this.fittings.add(f);
    return () => { this.fittings.delete(f); };
  }
  emit(e: FightEvent): void {
    if (e.type==='clang' && e.wall) for (const fit of this.fittings) fit(e.wall);
    for (const { f } of this.ears) f(e);
  }
  /** how many listen */ get heard(): number { return this.ears.length + this.fittings.size; }
  nextId(): number { return ++this.ids; }

  /** One tick of M.tick seconds: the hero, the foes, the shots, the physics. */
  tick(c: FightControls, look: Look): void {
    this.look = look;
    // hit-stop holds him and whoever it was, but not the buttons: what is pressed now still counts after it
    this.hold.next();
    if (this.hold.himNow && this.threatened() && this.fighter.slipsOut(c)) this.hold.letGo();
    this.time += M.tick;
    const beat = Math.floor(this.time / FOES.beat);
    this.beatNow = beat !== this.beats;
    this.beats = beat;
    if (this.beatNow && this.foes.some((f) => f.kind.hops && f.awake && f.alive)) this.emit({ type: 'beat' });

    // (while the picture is his, the hero stands and looks)
    const held = this.boss.holds;
    const forced = this.hero.st === 'dodge' || this.hero.st === 'stun';
    if (this.hold.himNow) this.fighter.stands(); // (mercy is in everybody's time, not only in his)
    else this.hero.tick(this.fighter.before(held ? STILL : this.moves?.hands(c, look) ?? c, look), look);
    if (this.train.aboard) this.train.guardRoof(forced);
    if (!this.hold.himNow) { this.fighter.after(look); this.moves?.after(look); }
    // Aboard, run every capsule and sweep against the same car pose. Shift
    // the whole encounter together just before the physics step.
    const aboard = this.train.aboard || !!this.onDeck?.();
    if (!aboard) { this.moved?.(); this.train.moved(); }
    if (this.hero.grounded) Object.assign(this.heroGround, this.hero.pos);
    if (this.falling && this.hero.grounded && 'easy' in this.hero) { this.falling = false; this.hero.easy = this.easeNow.saves; }
    this.cutLine();

    this.dens.tick();
    for (const f of [...this.foes]) if (!this.hold.waits(f)) f.tick();
    this.reach.tick();
    if (!this.shield) this.director.grant(this.time, this.fighter.level, (foe, a, at) => foe.begin(a, at), (foe) => !!foe.kind.hops || this.inView(foe)); // (who hops on the beat cannot wait for anybody)
    this.boss.tick(() => PRESSES.some((a) => c.consume(a, 0.1)));
    this.shots.tick();
    for (let i = this.clouds.length - 1; i >= 0; i--) if (this.clouds[i].until < this.time) this.clouds.splice(i, 1);
    if (this.inSmoke(this.hero.pos)) this.hero.stamina = Math.max(0, this.hero.stamina - M.staminaRegen * M.tick);
    for (const f of this.foes) if (!f.alive && f.stT > (f.boss ? LAID : 1.2)) this.remove(f);
    if (aboard) {
      this.moved?.(); this.train.moved();
      if (this.hero.grounded) Object.assign(this.heroGround, this.hero.pos);
    }
    this.phys.step();
  }

  /** a blow lands: he stands still for so many ticks, and so does the foe it was with, if he was near enough to feel it */
  freeze(ticks: number, foe?: Foe): void { this.hold.begin(ticks, foe); }
  /** the same blow went through this one too */
  joins(foe: Foe): void { this.hold.join(foe); }
  /** another one's blow is on its way: held by his own, he may still dodge it */
  private threatened(): boolean { return this.director.tells.some((t) => !t.struck && !t.cancelled && t.attack.mul > 0 && !this.hold.has(t.foe)); }
  private drag = { k: 1, left: 0 };
  /** time drags: this share of it, for so many real seconds */
  slow(k: number, secs: number): void { if (this.drag.left <= 0 || k <= this.drag.k) this.drag = { k, left: secs }; }
  /** for the page's clock: how much of these `dt` real seconds goes by in the game */
  pace(dt: number): number { if (this.drag.left <= 0 || this.frozen) return dt; // (a hold is as long as it says: the drag comes after it)
    this.drag.left -= dt; return dt * this.drag.k; }
  /** the same for who only draws: nothing is counted down */
  slowed(dt: number): number { return this.drag.left > 0 && !this.frozen ? dt * this.drag.k : dt; }
  /** he is held */
  get frozen(): boolean { return this.hold.him; }
  /** ... and is this foe? */
  holds(f: Foe): boolean { return this.hold.has(f); }
  /** whom this fight is about now, at most two: the attackers, the next blow first, then whoever was hit last or is nearest */
  focus(attacker: number, near: number): Foe[] {
    const h = this.hero.pos, far = (f: Foe) => Math.hypot(f.pos.x - h.x, f.pos.y - h.y, f.pos.z - h.z);
    const out: Foe[] = [];
    for (const t of this.director.tells.filter(tellLive).sort((a, b) => a.strikeAt - b.strikeAt)) if (t.foe.open && !out.includes(t.foe) && far(t.foe) < attacker) out.push(t.foe);
    const next = this.director.waiting;
    if (next?.open && next.awake && !out.includes(next) && far(next) < 2 * attacker) out.push(next);
    let best: Foe | null = null, bd = Infinity;
    for (const f of this.foes) {
      if (!f.open || !f.awake || out.includes(f)) continue;
      const d = far(f) - (this.time - f.hurtAt < 1.5 ? 3 : 0);
      if (d < bd && far(f) < near) { bd = d; best = f; }
    }
    if (best) out.push(best);
    return out.slice(0, 2);
  }
  /** somebody is after the hero */
  get fighting(): boolean { return this.foes.some((f) => f.alive && f.awake); }

  // ---------------------------------------------------------------- what everyone asks
  clear(a: Vec, b: Vec, short = 0.05): boolean {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz);
    return d <= short || !this.phys.cast(a.x, a.y, a.z, dx / d, dy / d, dz / d, d - short);
  }
  /** half the width of the picture (rad): a phone held upright shows little to the sides. The camera's framing says */
  halfView: number = (FOES.view / 360) * TAU;
  /** roughly on the screen */
  inView(f: Foe): boolean {
    const h = this.hero.pos, dx = f.pos.x - h.x, dz = f.pos.z - h.z;
    if (Math.hypot(dx, dz) < (f.mind?.looms ?? 1)) return true;
    return Math.abs(angDiff(this.look.yaw + Math.PI, Math.atan2(dx, dz))) < this.halfView;
  }
  /** could he see a man who stood there: in the picture, and nothing in between */
  seesAt(p: Vec): boolean {
    const h = this.hero.pos, y = 1.5;
    return Math.abs(angDiff(this.look.yaw + Math.PI, Math.atan2(p.x - h.x, p.z - h.z))) < this.halfView + 0.15 && this.clear({ x: h.x, y: h.y + y, z: h.z }, { x: p.x, y: p.y + y, z: p.z }, 0.3);
  }
  inSmoke(p: Vec): boolean { return this.clouds.some((c) => Math.hypot(p.x - c.at.x, p.y + 0.5 - c.at.y, p.z - c.at.z) < c.r); }
  /** lost in the smoke: either one is in it, and they are not face to face */
  hidden(f: Foe): boolean {
    if (!this.clouds.length) return false;
    const h = this.hero.pos;
    const sight = this.fighter.hasPerk('pale-sister') ? PERKS['pale-sister'].sight : FOES.smokeSight;
    return Math.hypot(f.pos.x - h.x, f.pos.z - h.z) > sight && (this.inSmoke(f.pos) || this.inSmoke(h));
  }

  // ---------------------------------------------------------------- what foes do besides hitting
  smoke(at: Vec, r: number): void { this.clouds.push({ at: { ...at }, r, until: this.time + FOES.smoke }); this.emit({ type: 'smoke', at: { ...at }, r }); }
  mark(by: Foe): void { this.markedBy = by; this.markedTo = this.time + FOES.marked; this.emit({ type: 'marked', foe: by }); }
  /** a marked courier's next line is cut, while the one who marked them lives and can see it */
  private cutLine(): void {
    const by = this.markedBy, z = this.hero.zip;
    if (!by) return;
    if (!by.alive || !by.awake || this.time > this.markedTo) { this.markedBy = null; return; }
    if (!z || z.t < M.grappleWindup + FOES.cutAfter || z.a.id.startsWith('foe-')) return;
    this.markedBy = null;
    this.hero.cutLine();
    const v = this.hero.vel, k = FOES.cutKeeps;
    v.x *= k; v.y *= k; v.z *= k;
    this.emit({ type: 'line_cut' });
  }
  call(by: Foe): void {
    if (this.dens.most && this.foes.filter((f) => f.awake && f.alive && !f.yielded).length >= this.dens.most()) return;
    const there = this.dens.callAt(by), at = by.nav.nearest(there && this.ready(there) ? there : by.pos, 3) ?? by.pos;
    const friend = this.spawn(FOES.friend, by.level, at, { den: by.den, nav: by.nav });
    friend.friend = true;
    this.dens.join(friend);
    friend.wake();
    this.emit({ type: 'called', foe: by, friend });
  }

  // ---------------------------------------------------------------- coming and going
  spawn(kind: KindId, level: number, at: Vec, o: ConstructorParameters<typeof Foe>[5] = {}): Foe {
    const f = new Foe(this, this.nextId(), kind, level, { x: at.x, y: at.y + M.bodySkin, z: at.z }, o);
    this.foes.push(f);
    return f;
  }
  remove(f: Foe): void {
    const i = this.foes.indexOf(f);
    if (i < 0) return;
    if (f.act) f.act.tell.done = true;
    this.foes.splice(i, 1); if (this.ears.some((x) => x.of === f)) this.ears = this.ears.filter((x) => x.of !== f);
    f.dispose();
  }
  died(f: Foe, cause: Cause, credited: boolean): void {
    const earned = credited && !f.rewarded;
    const size = f.kind.elite || f.rare ? 3 : 1;
    const repeatable = this.dens.has(f.den) && !this.dens.keeps(f.den);
    const ordinary = this.fighter.stackKit && f.rank === 'common' && !repeatable;
    const share = f.level <= 2 ? 0.2 : f.level <= 4 ? 0.45 : 0.65;
    const xp = Math.max(1, Math.round(foeXp(f.level, this.fighter.level) * (ordinary ? share : size)));
    this.emit({ type: 'kill', foe: f, cause, credited: earned, xp: earned ? xp : 0 });
  }
  /** the hero fell: back on their feet at `at`, and every den whole again */
  revive(at: Vec): void {
    this.train.suspend();
    this.dens.reset();
    for (const f of [...this.foes]) this.remove(f);
    this.boss.clear(); this.shots.clear(); this.director.clear(); this.clouds.length = 0; this.markedBy = null; this.hold.clear();
    this.hero.teleport(at);
    Object.assign(this.heroGround, at);
    this.fighter.revive();
  }
}
