// One Tap (docs/research/v2-for-real/story-v2/bosses-and-zone.md, 5; row O15). The water comes on an hour short, and two ring streets have one tap between
// them. Two queues that do not talk, a line of chalk between them, and a gang on its way with a padlock. He keeps them off while the cans fill. At the
// sixtieth it is over, and not by him: an old woman steps over the line and sets her can down among the others', a boy does the same the other way, and both
// streets close up round the tap. Nobody says a word in it.
//
// Won, the tap is red, with a bench from one street and an awning from the other. Lost, it wears the padlock, and people carry water up from two rings
// below, until he breaks it. Walked past, the line of chalk is painted anew. Nobody in the queues can be hurt.
import * as THREE from 'three/webgpu';
import type { Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import { FEELS } from '../../faces/feel';
import { OWN } from '../../foes/kinds';
import type { Den } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { hairOf } from '../../hero/cuts';
import { P } from '../../look/hall/paints';
import type { Outfit } from '../../hero/garments';
import type { RGB } from '../../look/things/make';
import { PAGE } from '../../sound/page';
import { headed, shot, type Standing } from '../../one/standing';
import { remaining, returning, until, type Been, type BigEvent, type How, type Staged } from '../../zone/big';
import type { StreetEntry, StreetStep } from '../../zone/street-life';
import { onPhone } from '../../zone/city/now';
import type { Zone } from '../../zone/open';
import { Ahead, Warm } from '../../zone/warm';
import { brings, street } from '../../zone/people';
import { atEnd } from '../../zone/public/wire';
import { Cast } from '../../zone/stories/cast';
import { Props } from '../../zone/stories/props';
import type { Role } from '../../zone/stories/story';
import { at, CHALK, Queues, TAPS, Waiter } from './queue';
import { bench, can, CANS, canTint, chain, chalk, FRONT, padlock, RACK, rack, red, roof, row, SEAT, stream, upBy } from './tap-things';
import { cans } from './tap';
import { type Tins, tins } from './tins';
import { AT, RAD } from './where';

/** `water`: s a can. `peace`: at so many it is theirs. `sign`: s the queues wait for him, and he for them. `far`: m from the tap, and so long (s), and he has given it up */
export const TAP_RULES = { all: CANS * 2, water: 1.5, peace: 60, sign: 240, nears: { m: 9, s: 14 }, gone: { m: 60, s: 12 }, far: { m: 30, s: 8 }, /** s the man with the padlock needs */ lock: 14, reach: 2.6, /** m: nobody comes into being nearer to him */ appears: 28, ends: 9.2 } as const;
/** who comes, and when: so many cans full. `lock`: one with a padlock, who minds nothing but the tap until he is struck */
export const WAVES: readonly { at: number; men: readonly string[]; lock?: true; /** the men of the yard come first, if they stand there */ yard?: true }[] = [
  { at: 1, men: ['cleaver', 'runner', 'docker'], yard: true }, { at: 16, men: [], lock: true }, { at: 30, men: ['cleaver', 'docker'] }, { at: 44, men: ['runner'], lock: true }, { at: 53, men: ['cleaver', 'runner'], lock: true },
];
const YARD = 'the-well.toll', TAP = at(TAPS.deg, 37.2, 0.05), SPOUT = at(TAPS.deg, 38.25, 0), OUT = (TAPS.deg + 180) * RAD, LOCKS = at(TAPS.deg, 37.35, 0.05);
/** where a gang comes from: the yard, the street's two ends */
const WAYS = [at(-88, 43, 0.05), at(-86, 38.6, 0.05), at(-43, 36.2, 0.05), at(-98, 35.4, 0.05)];
const HAND = new THREE.Vector3(), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), S = 'she', B = 'he';
const LEGS: RGB = [0.04, 0.042, 0.05], coat = (col: RGB, hem: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col, trim: col.map((v) => v * 0.6) as unknown as RGB, hem, flare: 0.08, sleeve: 1.8, sash: null, belt: null }, trousers: LEGS, boots: { col: [0.04, 0.03, 0.025], top: 1.2, sole: 0.016 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more } as Outfit);
/** the two who begin it. They have no names, and need none */
export const WHO: Readonly<Record<string, Role>> = {
  /* (her own head and no finished one: none of those is an old woman without a name) */
  [S]: { seed: 5611, params: { height: 1.5, build: 0.1, muscle: -0.3, sex: 1, age: 76, skin: 0.42, headScale: 1.05, face: { fat: -0.15, cheek: 0.15, jawWidth: -0.3, chin: -0.2, brow: -0.3, noseLen: 0.1 } }, outfit: coat([0.055, 0.23, 0.24], 0.62, hairOf('knot', 0.95)) },
  [B]: { face: 'boy', seed: 5623, params: { height: 1.32, build: -0.6, muscle: -0.3, sex: 0, age: 10, skin: 0.43, headScale: 1.15 }, outfit: coat([0.52, 0.28, 0.065], 0.76, { col: [0.014, 0.012, 0.012], style: 'short' }) },
};
/** where each of the two steps from and to, and when (s into the film) */
export const STEPS = { [S]: { from: at(-64.9, 36.5), to: at(-66.35, 34.35), t: [0.25, 2] }, [B]: { from: at(-67, 34.85), to: at(-64.15, 36.55), t: [2.9, 4.9] }, all: 5, foes: 6.3 } as const;
const YAW = (a: Vec, b: Vec): number => Math.atan2(b.x - a.x, b.z - a.z);

type Phase = 'rest' | 'sign' | 'runs' | 'film' | 'after' | 'home';
export class OneTap implements Staged {
  /** The existing toll yard owns its bodies. A return can reawaken that yard only once. */
  private yard = false;
  phase: Phase = 'rest'; filled = 0; private t = 0; private near = 0; private gone = 0; private far = 0; private beat = 1; private readonly q: Queues; private readonly things: Record<string, THREE.Group> = {}; private readonly dens: string[] = []; /** what the fight has of them: nobody in it wakes by himself once it is `passive` */ private readonly gangs = new Map<string, Den>(); private wave = 0; private sent = 0; private locks: { den: string; k: number; tick: number } | null = null; private peace = false; private over = false; private ended: How | null = null;
  private readonly rowAt = [0, 0]; private sound: Tins | null = null; private readonly cleanup: (() => void)[] = []; private stage: 'none' | 'won' | 'lost' | 'left' | null = null; private readonly sits: Waiter[]; private readonly carries: Waiter[]; private step = 0; private film = false; private mending: 'no' | 'broken' = 'no'; /** the two who come when it is broken */ private last = ''; private clears = 0; private guests = false;
  /** how many of the queues are there already: one comes after the other, out of his sight */ private come = 0; private readonly warm: Warm; private readonly ahead: Ahead;
  private constructor(private readonly o: Zone, private readonly mends: () => void, private readonly props: Props, private readonly cast: Cast) {
    this.warm = new Warm(o.game.camera, (g) => props.makes(g)); this.ahead = new Ahead(o.game.camera, (g) => props.makes(g));
    this.q = new Queues(onPhone() ? 5 : 8); this.sits = [new Waiter(0, 2), new Waiter(1, 5)]; this.carries = [new Waiter(0, 11), new Waiter(1, 12), new Waiter(0, 14)];
  }
  static async of(o: Zone, mends: () => void): Promise<OneTap> {
    const props = new Props(o.game), cast = new Cast(o.game), one = new OneTap(o, mends, props, cast), T = one.things, floor = cast.floor(TAP.x, TAP.z, TAP.y), up = floor - AT.y;
    T.rowA = props.add(row(0), AT); T.rowB = props.add(row(1), AT); T.ten = props.add(cans, AT); T.chalk = props.add(chalk(false), { ...AT, y: floor + 0.008 }); T.bold = props.add(chalk(true), { ...AT, y: floor + 0.009 }); for (const [name, draw] of [['stream', stream], ['chain', chain], ['red', red]] as const) T[name] = props.add(draw, SPOUT, OUT);
    T.fills = props.add((s) => { can(s, canTint(0, 3)); }, at(TAPS.deg, 38.2, 0.07), OUT); T.lies = props.add((s) => { s.at([0, 0.022, 0], 0, () => { padlock(s); }); }, { ...at(-66.3, 35.2), y: floor }, 0.7); T.lies.rotation.x = -Math.PI / 2;
    T.rack = props.add(rack,AT);
    T.sling = props.add(s => can(s, canTint(0,5)),at(RACK.deg,RACK.r,RACK.deck),OUT);
    T.cord = props.add(s => s.tube([[0,0,0],[0,-1,0]], .012, P.red, 5), at(RACK.deg,RACK.r,RACK.pulley));
    for (const id of ['rack','sling','cord']) T[id]!.name = 'one-tap/' + id;
    T.bench = props.add(bench, at(SEAT.deg, SEAT.r, up), (SEAT.deg + 180) * RAD);
    T.roof = props.add(roof, at(-64, 38.62, 2.95), (-64 + 180) * RAD);
    for (let i = 0; i < 6; i++) T[`can${i}`] = props.add((s) => { can(s, canTint((i % 2) as 0 | 1, i * 7 + 2)); });
    for (const [who, { face, ...role }] of Object.entries(WHO)) {
      await cast.makes(who, role as Role, () => Promise.resolve()); const s = cast.get(who); s.looks = null; if (face && typeof document !== 'undefined') await headed(s.body, face); one.warm.adds(s.body.group, () => { s.draw(0); });
    }
    // (all of it is drawn beforehand, a mesh in a picture, and not when it begins; so are the bodies of the gang)
    for (const g of Object.values(T)) one.warm.adds(g); void o.game.readies?.({ cleaver: 2, runner: 1, docker: 2 })?.catch(() => undefined);
    for (const w of one.sits) { const n = one.sits.indexOf(w), deg = SEAT.deg + (n ? -0.62 : 0.62); w.put({ at: at(deg, SEAT.r-.15), facing: (deg + 180 + (n ? 24 : -24)) * RAD }); w.doing = 'sit'; w.seat = 0.45; w.job = 'sit'; w.pose = n ? 'chats' : 'fan'; w.holds = n ? [] : ['fan']; }
    one.cleanup.push(brings(o.game.scene, { on: 'the-well', box: { min: { x: TAP.x - 14, y: TAP.y - 1, z: TAP.z - 14 }, max: { x: TAP.x + 14, y: TAP.y + 3, z: TAP.z + 14 } }, wakes: 30, now: () => { if (one.guests) one.come += 0.34; return one.who(); } })); return one;
  }
  /** who is there now, for the street's crowd */
  private who(): Waiter[] { return [...(this.guests ? this.q.all.slice(0, Math.floor(this.come)) : []), ...(this.phase === 'rest' && this.stage === 'won' ? this.sits : []), ...(this.phase === 'rest' && this.stage === 'lost' ? this.carries : [])]; }
  private get hero(): Vec { return this.o.game.hero.pos; }
  private get m(): number { return Math.abs(this.hero.y - TAP.y) > 4 ? Infinity : flat(this.hero, TAP); }
  private get ears(): number { const { hero } = this; return Math.hypot(hero.x - TAP.x, hero.y - TAP.y, hero.z - TAP.z); }
  private show(name: string, yes: boolean): void { const g = this.things[name]; if (g) g.visible = yes; }
  private get tins(): Tins | null { if (!this.sound) { const to = PAGE.audio?.into('ambience'); if (to) this.sound = tins(to.ctx, to.to); } return this.sound; }
  private men(den: string): Foe[] { return this.o.fight.dens.of(den).filter((f) => f.alive); }

  private crossing = false;
  private resumedLock = 0;
  /** Only full cans have changed hands. Carry the unfinished lock separately from the other men. */
  save(): StreetStep {
    const { phase, o, locks } = this, warning = phase === 'sign', over = phase === 'film' || phase === 'after';
    const blocked = locks && !o.fight.dens.cleared(locks.den) && !o.fight.dens.of(locks.den).some(f => f.awake || !f.alive || f.yielded);
    return {
      step: over ? 'peace' : warning ? 'warning' : 'fill',
      where: this.crossing ? 'crossing' : 'tap', progress: Math.floor(this.filled), load: this.yard ? 'yard' : 'can',
      who: blocked ? 'lock' : '', windup: blocked ? Math.max(0, TAP_RULES.lock - (locks.k || this.resumedLock)) : 0,
      threats: remaining(o, this.gangs, blocked ? locks.den : undefined),
      due: warning ? until(o, TAP_RULES.sign - this.t) : null,
      grace: this.crossing ? until(o, warning ? TAP_RULES.gone.s - this.gone : TAP_RULES.far.s - this.far) : null,
    };
  }
  resume(saved: Readonly<StreetEntry>): How | void {
    if (saved.step === 'peace') return 'won';
    const warning = saved.step === 'warning';
    if (Math.min(saved.due ?? Infinity, saved.grace ?? Infinity) <= this.o.visit.earner.person.played) return warning ? 'left' : 'lost';
    this.begins();
    if (warning) {
      const seconds = (saved.due ?? Infinity) - this.o.visit.earner.person.played;
      this.t = Math.max(0, TAP_RULES.sign - seconds);
      return;
    }
    this.opens(true);
    this.filled = clamp(Math.floor(saved.progress ?? 0), 0, TAP_RULES.peace);
    this.wave = WAVES.filter(w => w.at <= this.filled).length;
    const { dens } = this.o.fight;
    if (saved.load === 'yard' && this.wave && dens.box(YARD) && !dens.cleared(YARD)) {
      this.yard = true;
      dens.engage(YARD);
    }
    this.rows(0); this.tells();
    const men = returning(saved);
    if (men.length) this.sends(men, false);
    if (saved.who === 'lock') {
      this.resumedLock = clamp(TAP_RULES.lock - (saved.windup ?? TAP_RULES.lock), 0, TAP_RULES.lock);
      this.locks = { den: this.sends(['docker'], true), k: 0, tick: 0 };
    }
  }
  away(): How | null {
    if (!this.o.beside || this.phase === 'film' || this.phase === 'after') return this.leaves();
    this.crossing = true; return null;
  }

  can(): boolean { const { o } = this, d = Math.hypot(this.hero.x - TAP.x, this.hero.y - TAP.y, this.hero.z - TAP.z); return this.warm.done && !o.fight.fighting && this.phase === 'rest' && !this.guests && d > 12 && d < 110 && (d > TAP_RULES.appears || !o.fight.seesAt({ ...TAP, y: TAP.y + 1.2 })); }
  begins(): void {
    this.crossing = this.yard = false; this.resumedLock = 0;
    const { o } = this; this.warm.stop(); this.phase = 'sign'; this.t = this.near = this.gone = this.far = this.filled = this.wave = 0; this.peace = false; this.ended = null; this.locks = null; this.dress('none'); this.q.begins(); this.guests = true; this.come = 0; this.rowAt.fill(0); this.rows(0); for (const n of ['rowA', 'rowB', 'fills', 'chalk']) this.show(n, true); this.tells(); this.asks(true);
    // (who rounds this corner and who looks over the rail beside them stand at the end of the queue meanwhile)
    for (const [i, id] of ['up-down', 'looks-2'].entries()) street.posts.set(`the-well/${id}`, { ...this.spot(-55.4 + i * 1.2, 36), look: { ...TAP, y: TAP.y + 1 }, pose: 'fold' }); this.waits();
  }
  private spot(deg: number, r: number): { x: number; z: number } { const { x, z } = at(deg, r); return { x, z }; }
  /** the two stand in the queue as everybody does, so that they are nobody new in the film */
  private waits(): void { for (const [who, deg, r, turn] of [[S, -58.6, 36.35, -70], [B, -71.4, 34.75, 120]] as const) this.cast.put(who, { ...at(deg, r), facing: (deg + turn) * RAD }); for (const who of [S, B]) { const s = this.cast.get(who); s.feels = null; s.looks = () => (flat(s.pos, this.hero) < 3 && this.phase !== 'film' ? this.hero : null); } }
  private tells(): void {
    const { o } = this, n = Math.floor(this.filled), sign = this.phase === 'sign'; o.marks([{ id: 'one-tap', kind: 'goal', at: TAP, name: this.locks?.k ? 'The padlock' : 'One Tap', rim: true }]);
    o.tasks([{ id: 'one-tap', kind: 'event', name: 'One Tap', at: TAP, lines: sign ? [{ text: 'Two queues, one tap: turn it on' }] : [{ text: this.locks?.k ? 'He is locking the tap: stop him' : 'Keep the padlock off the tap' }, { text: 'Cans filled', have: n, of: TAP_RULES.all }] }]);
  }
  private asks(on: boolean): void { this.o.offers(on ? [{ id: 'one-tap', at: at(TAPS.deg, 37.5, 0.9), reach: TAP_RULES.reach, word: 'Turn on the tap', press: () => { this.opens(); } }] : []); }
  /** A blow does it too, but beside a man who fights one's blows go to that one: so there is a button, in the middle of the fight */
  private pulls(him: Foe): void { this.o.offers([{ id: 'one-tap-pull', at: { ...LOCKS, y: LOCKS.y + 0.9 }, reach: 2.7, word: 'Pull him off the tap', always: true, press: () => { him.wake(); him.reel(0.7, false); this.o.game.sound('block', { ...LOCKS, y: LOCKS.y + 1 }); this.asks(false); } }]); }
  private opens(resumed = false): void { if (this.phase !== 'sign') return; this.phase = 'runs'; this.t = 0; this.asks(false); this.q.opens(); /* (the film looks where he may never have looked) */ this.ahead.sees(this.o.game.scene, [0, STEPS[B].t[0], STEPS.all].map((t) => this.lens(t))); if (!resumed) this.o.game.sound('lever', { ...SPOUT, y: SPOUT.y + 1 }); this.tells(); }

  tick(dt: number): How | null {
    if (this.o.played && this.phase !== 'film') return null;
    const { o, m } = this, done = this.ended; if (done) { this.ended = null; return done; } this.t += dt; if (this.phase === 'film') { this.moves(dt); return this.ended; }
    if (this.phase === 'sign') {
      if ((this.beat -= dt) <= 0) { this.beat = 5 + Math.random() * 3; if (this.ears < 60) this.tins?.beats(this.ears); }
      this.near = m < TAP_RULES.nears.m ? this.near + dt : 0; this.gone = this.ears > TAP_RULES.gone.m ? this.gone + dt : 0; this.moves(dt); if (this.near > TAP_RULES.nears.s && o.calm) this.opens(); if (this.t > TAP_RULES.sign || this.gone > TAP_RULES.gone.s) return this.closes('left'); return null;
    }
    this.far = m > TAP_RULES.far.m ? this.far + dt : 0; if (o.fight.fighter.down || this.far > TAP_RULES.far.s) return this.closes('lost'); const was = Math.floor(this.filled); if (this.locking(dt)) return this.closes('lost');
    if (this.yard && o.fight.dens.cleared(YARD)) this.yard = false;
    if (!this.locks?.k && !this.resumedLock) {
      const hands = atEnd(this.o.visit, 'one-tap') ? 1.25 : 1;
      this.filled = Math.min(TAP_RULES.peace, this.filled + dt * hands / TAP_RULES.water);
    }
    if (Math.floor(this.filled) !== was) { this.tells(); this.o.game.sound('cup', { ...SPOUT, y: SPOUT.y + 0.5 }); }
    const w = WAVES[this.wave]; if (w && this.filled >= w.at) { this.wave++; this.comes(w); } this.moves(dt); if (this.filled >= TAP_RULES.peace && !this.locks?.k) this.makesPeace(); return null;
  }
  /** a way he doesn't see, or the one farthest from him */
  private from(): Vec { const { fight } = this.o, far = (p: Vec): number => Math.hypot(p.x - this.hero.x, p.z - this.hero.z), all = [...WAYS].sort((a, b) => Number(fight.seesAt(a)) - Number(fight.seesAt(b)) || WAYS.indexOf(a) - WAYS.indexOf(b)); return all.find((p) => far(p) > 10 && !fight.seesAt(p)) ?? [...WAYS].sort((a, b) => far(b) - far(a))[0]!; }
  private sends(men: readonly string[], lock: boolean): string {
    const { o } = this, id = `the-well.one-tap.${this.sent++}`, from = this.from(), to = YAW(from, TAP), side = { x: Math.cos(to), z: -Math.sin(to) }; this.dens.push(id);
    const den: Den = { id, name: 'One Tap', level: clamp(o.haul.level, 4, 6), once: true, ...(lock ? { passive: true } : { coming: true }), box: { min: { x: TAP.x - 24, y: TAP.y - 2, z: TAP.z - 24 }, max: { x: TAP.x + 24, y: TAP.y + 3, z: TAP.z + 24 } },
      foes: men.map((own, i) => { const d = (i - (men.length - 1) / 2) * 1.3, p = { x: from.x + side.x * d, y: from.y, z: from.z + side.z * d }; return { kind: 'cleaver_boy' as const, own: OWN[own]!, at: lock ? LOCKS : p, facing: lock ? TAPS.deg * RAD : to, ...(lock && { from: p }) }; }) }; this.gangs.set(id, den); o.fight.dens.add(den); return id;
  }
  private comes(w: (typeof WAVES)[number]): void {
    const { dens } = this.o.fight;
    if (w.yard && dens.of(YARD).some(f => f.alive && !f.yielded)) { this.yard = true; dens.engage(YARD); }
    else if (w.men.length) this.sends(w.men, false);
    if (w.lock && !this.locks) this.locks = { den: this.sends(['docker'], true), k: 0, tick: 0 };
  }
  /** the man with the padlock; true: it is shut */
  private locking(dt: number): boolean {
    const l = this.locks; if (!l) return false; const him = this.o.fight.dens.of(l.den)[0]; if (this.o.fight.dens.cleared(l.den) || him?.awake || (him && !him.alive)) { this.locks = null; this.resumedLock = 0; this.show('chain', false); if (l.k) { this.asks(false); this.tells(); } return false; }
    if (!him || flat(him.pos, LOCKS) > 1.1) return false; const first = !l.k; l.k += dt + this.resumedLock; this.resumedLock = 0; if (first) { this.tells(); this.pulls(him); } if ((l.tick -= dt) <= 0) { l.tick = 0.85; this.o.game.sound('hit_metal', { ...SPOUT, y: SPOUT.y + 1.1 }); } this.show('chain', l.k > 2.5); return l.k > TAP_RULES.lock;
  }

  /** The sixtieth can. It has his hands for nine seconds, ends by itself, and may be passed over */
  private makesPeace(): void {
    const { o } = this; this.peace = true; this.phase = 'film'; this.t = 0; this.step = 0; this.locks = null; this.show('chain', false); this.asks(false); o.marks([]); o.tasks([]); for (const id of [...this.dens, YARD]) for (const f of this.men(id)) f.hold(STEPS.foes);
    for (const who of [S, B] as const) { const a = STEPS[who], s = this.cast.get(who); s.put(a.from.x, a.from.z, YAW(a.from, a.to)); s.looks = null; }
    const p: Playing = { film: true, hands: 'none', tick: () => (this.phase === 'film' && !this.ended ? 'on' : 'done'), lens: () => this.lens(), skip: () => { this.skips(); }, stop: () => { this.film = false; } }; this.film = o.plays(p); this.q.hushes(this.film); if (this.film && this.m < 3.4) o.game.hero.teleport(at(-69.6, 36.3, 0.05));
  }
  private skips(): void { for (; this.t < TAP_RULES.ends && !this.ended; this.t += 0.1) this.moves(0.1); for (const [who, x] of [[S, 0.4], [B, -0.4]] as const) { const s = this.cast.get(who), p = this.first(x); s.put(p.x, p.z, p.facing); } }
  /** the two stand in the middle, before all the others */
  private first(aside: number): { x: number; z: number; facing: number } { const p = at(TAPS.deg, 37.75 - 2.72); return { x: p.x + Math.cos(OUT) * aside, z: p.z - Math.sin(OUT) * aside, facing: OUT }; }
  /** what happens in it, second by second: the same with the lens or without */
  private scene(): void {
    const { cast, t } = this, does = (n: number, when: number, f: () => void): void => { if (this.step === n && t >= when) { this.step = n + 1; f(); } };
    does(0, STEPS[S].t[0], () => { cast.get(S).goes(STEPS[S].to.x, STEPS[S].to.z, YAW(STEPS[S].to, STEPS[B].from), 1.25); });
    does(1, STEPS[S].t[1] + 0.25, () => { this.sets('can4', FRONT.theirs, 5); cast.get(S).looks = () => cast.get(B).pos; });
    does(2, STEPS[B].t[0], () => { const b = cast.get(B); b.looks = () => cast.get(S).pos; b.feels = () => FEELS['half smile']; b.goes(STEPS[B].to.x, STEPS[B].to.z, YAW(STEPS[B].to, STEPS[S].to), 1.45); });
    does(3, STEPS[B].t[1] + 0.1, () => { this.sets('can5', FRONT.mine, 8); cast.get(B).feels = () => FEELS['open smile']; cast.get(S).feels = () => FEELS['half smile']; });
    does(4, STEPS.all, () => { this.q.closes(); this.tins?.run(this.ears); for (const [who, x] of [[S, 0.4], [B, -0.4]] as const) { const p = this.first(x); cast.get(who).goes(p.x, p.z, p.facing, 1.5); } });
    does(5, STEPS.foes, () => { this.yields(); }); does(6, STEPS.foes + 0.9, () => { this.show('lies', true); this.o.game.sound('hit_metal', { ...this.things['lies']!.position }); }); if (t >= TAP_RULES.ends) this.ended = this.closes('won');
  }
  private sets(name: string, [deg, r]: readonly [number, number], note: number): void { const g = this.things[name]!, p = at(deg, r, 0.05); g.position.set(p.x, p.y, p.z); g.rotation.y = deg * RAD; this.tins?.tin(note, 0.3, Math.min(6, this.ears)); }
  /** the gang goes home: nobody has said that it is over, and everybody knows */
  private yields(): void { for (const id of this.dens) { this.gangs.get(id)!.passive = true; for (const f of this.men(id)) f.leave(WAYS[1]!); } for (const f of this.men(YARD)) if (f.awake) f.leave({ ...f.home }); this.clears = 14; }
  /** three pictures: her step over the line, his the other way with her behind him, and from over the edge how the two streets become one */
  private lens(t = this.t): Lens {
    const a = this.o.game.camera.aspect, up = (deg: number, r: number, y: number): Vec => at(deg, r, y); if (t < STEPS[B].t[0]) return shot(up(-69 + t * 0.03, 36.3, 1), up(-65.5, 35.35, 0.82), 38, a);
    if (t < STEPS.all) return shot(up(-65.75, 37.55 - (t - STEPS[B].t[0]) * 0.05, 1.2), up(-65.95, 35.2, 0.82), 46, a); const k = (t - STEPS.all) / (TAP_RULES.ends - STEPS.all); return shot(up(-65.4, 32.9 - k * 0.3, 3.9), up(-65.4, 36.4, 0.9), 46, a);
  }

  private closes(how: How): How {
    const { o } = this; this.phase = how === 'won' ? 'after' : 'home'; this.t = 0; o.marks([]); o.tasks([]); this.asks(false); for (const id of ['up-down', 'looks-2']) street.posts.delete(`the-well/${id}`); this.locks = null;
    if (how !== 'won') { /* (the gang has what it came for, or nothing to come for) */ this.yields(); this.q.leaves(); this.cast.get(S).goes(at(-50, 36.4).x, at(-50, 36.4).z, 0); this.cast.get(B).goes(at(-72, 35).x, at(-72, 35).z, 0); this.show('chain', how === 'lost'); if (how === 'lost') o.game.sound('block', { ...SPOUT, y: SPOUT.y + 1 }); } return how;
  }
  leaves(): How { const how: How = this.phase === 'film' ? 'won' : this.phase === 'sign' ? 'left' : 'lost'; this.closes(how); return how; }

  /** what stands there since; it changes only while he doesn't look */
  private dress(to: 'none' | 'won' | 'lost' | 'left'): void {
    if (this.stage === to) return; this.stage = to; for (const n of ['red', 'bench', 'roof']) this.show(n, to === 'won'); this.show('ten', to !== 'won'); this.show('bold', to === 'left'); this.show('chain', to === 'lost' && this.mending === 'no'); if (to !== 'lost') { this.o.offers([]); this.mending = 'no'; }
    if (to === 'won') this.show('lies', false); if (to === 'lost') { this.carries.forEach((w, i) => { w.put({ at: at(-76 + i * 9, 36.1), facing: 0 }); }); this.asksLock(); }
  }
  private get unseen(): boolean { const { fight } = this.o; return this.ears > 45 || (!fight.seesAt({ ...TAP, y: TAP.y + 1 }) && !fight.seesAt(at(SEAT.deg, SEAT.r, 1)) && !fight.seesAt(at(-61.9,37.5,RACK.deck))); }
  private asksLock(): void { if (this.mending !== 'no') return; const { o } = this; o.marks([{ id: 'one-tap', kind: 'goal', at: TAP, name: 'The padlock' }]); o.offers([{ id: 'one-tap-lock', at: at(TAPS.deg, 37.5, 0.9), reach: TAP_RULES.reach, word: 'Break the padlock', hold: 2.5, press: () => { this.breaks(); } }]); }
  private breaks(): void { if (this.mending !== 'no') return; this.mending = 'broken'; const { o } = this; o.offers([]); o.game.sound('steel_snap', { ...SPOUT, y: SPOUT.y + 1 }); this.show('chain', false); this.show('lies', true); this.last = this.sends(['cleaver', 'docker'], false); }

  rests(dt: number, been: Been | null): void {
    const { o } = this; this.t += dt;
    if (this.clears > 0 && (this.clears -= dt) <= 0) { const left = this.dens.filter((id) => (this.mending === 'broken' && id === this.last) || this.men(id).some((f) => o.fight.seesAt(f.pos) && this.phase !== 'rest')); for (const id of this.dens) if (!left.includes(id)) o.fight.dens.remove(id); if (left.length) this.clears = 1; else this.dens.length = 0; }
    if (this.phase === 'after') { // (the ring holds, and then the water runs on, for one queue in two rows)
      if (this.t > 5 && this.q.closed) { this.q.reopens(); for (const [who, n] of [[S, -58.6], [B, -71.4]] as const) { const p = at(n, who === S ? 36.35 : 34.75); this.cast.get(who).goes(p.x, p.z, (n + (who === S ? -90 : 90)) * RAD, 1.1); } }
      if (!this.q.closed) { const was = Math.floor(this.filled); this.filled = Math.min(TAP_RULES.all, this.filled + dt * 4); if (was < TAP_RULES.all && this.filled >= TAP_RULES.all) { this.phase = 'home'; this.t = 0; this.q.leaves(); for (const who of [S, B]) { const p = at(who === S ? -50 : -72, 36); this.cast.get(who).goes(p.x, p.z, 0); } } }
    }
    if (this.phase === 'home' && been?.how === 'lost' && this.t > 8 && this.t - dt <= 8) this.asksLock(); this.mended();
    if (this.phase === 'home' && this.t > 6 && (this.unseen || this.t > 60) && !this.q.all.some((w) => this.ears < 45 && o.fight.seesAt({ ...w.pos, y: w.pos.y + 1 }))) this.empties();
    if (this.phase !== 'rest') { this.moves(dt); return; }
    const to = been?.how ?? 'none'; if (this.stage === null || (this.stage !== to && this.unseen)) this.dress(to);
    if (this.stage === 'lost') this.lost(dt); this.water(0);
  }
  /** they are all gone, and with them what they brought */
  private empties(): void { this.phase = 'rest'; this.guests = false; this.cast.hide(S, B); for (const n of ['rowA', 'rowB', 'rack', 'sling', 'cord', 'fills', 'stream', 'chalk', 'lies', ...Array.from({ length: 6 }, (_, i) => `can${i}`)]) this.show(n, false); this.filled = 0; }
  /** three go up and down with cans from two rings below, and past a tap that has water */
  private lost(dt: number): void {
    this.carries.forEach((w, i) => { if (w.stands) { const back = w.laden; w.laden = !back; w.goes(back ? [at(-74, 35.4), at(-66, 35), at(-56, 36), at(-49.6 + i, 36.6)] : [at(-56, 36.6), at(-66, 36), at(-74, 36.4), at(-83 - i, 37)], (back ? -140 : 20) * RAD, 0.95 + i * 0.1); } w.tick(dt, this.hero, []); w.pose = w.laden ? 'bag' : null; });
  }
  private mended(): void {
    const { dens } = this.o.fight; if (this.mending === 'broken' && (dens.cleared(this.last) || (dens.of(this.last).length > 0 && !this.men(this.last).some((f) => !f.yielded)))) { this.clears = 6; this.o.marks([]); this.mends(); this.mending = 'no'; }
  }
  private rows(dt: number): void {
    // A tin comes down as the other queue draws. The same measure that stops at the
    // padlock stops this line. On a return the tin is already level with its saved turn.
    const { rack, sling, cord } = this.things;
    rack!.visible = true;
    const height = .472 + (RACK.deck-.472) * (.5+.5*Math.cos(Math.min(this.filled,TAP_RULES.peace)*Math.PI));
    sling!.position.y = AT.y + height;
    cord!.scale.y = RACK.pulley - height - .42;
    sling!.visible = cord!.visible = this.filled < TAP_RULES.peace;
    for (const side of [0, 1] as const) {
      const g = this.things[side ? 'rowB' : 'rowA']!, gone = Math.min(CANS, Math.floor((this.filled + side) / 2)), mesh = g.children[0] as THREE.Mesh, each = (mesh.geometry.index?.count ?? 0) / CANS; mesh.geometry.setDrawRange(gone * each, Infinity); if (gone >= CANS) g.visible = false;
      const want = upBy(side, gone), now = this.rowAt[side]!; this.rowAt[side] = dt ? now + clamp(want - now, -0.6 * dt, 0.6 * dt) : want; g.rotation.y = this.rowAt[side]! * RAD;
    }
  }
  private water(k: number): void { this.show('stream', k > 0); if (this.sound || k) this.tins?.water(k, this.ears); }
  private moves(dt: number): void {
    const { o, phase } = this, foes = this.peace ? [] : o.fight.foes.filter((f) => f.alive && f.awake).map((f) => f.pos), runs = (phase === 'runs' && !this.locks?.k && !this.resumedLock) || phase === 'after' || phase === 'film'; if (phase === 'film') this.scene();
    this.q.tick(dt, runs && phase !== 'film' && !this.q.closed, phase === 'after' ? 1.6 : 1, this.hero, foes, SPOUT); this.rows(dt); this.water(runs ? (phase === 'film' ? 0.45 : 1) : 0);
  }
  draw(): void {
    this.warm.draw(); this.ahead.draw();
    // (what somebody carries hangs from their left hand)
    let n = 0; if (this.guests || this.stage === 'lost') for (const w of this.who()) { if (!w.laden || n > 3) continue; this.hangs(`can${n++}`, w.pos, w.facing, 0.3); } for (; n < 4; n++) this.show(`can${n}`, false);
    if (this.phase === 'film') { const s = this.cast.get(S), b = this.cast.get(B); if (this.step < 2) this.holds('can4', s, 1); if (this.step < 4) this.holds('can5', b, 0.8); }
  }
  /** from a true hand, where it is in this picture. `size`: his is a child's can */
  private holds(name: string, who: Standing, size: number): void { const g = this.things[name]!, p = who.body.sockets.gripL.getWorldPosition(HAND); g.scale.setScalar(size); g.position.set(p.x, p.y - 0.425 * size, p.z); g.rotation.y = who.facing; g.visible = true; }
  private hangs(name: string, p: Vec, facing: number, y: number): void { const g = this.things[name]!; g.position.set(p.x + Math.cos(facing) * 0.25 + Math.sin(facing) * 0.06, p.y + y, p.z - Math.sin(facing) * 0.25 + Math.cos(facing) * 0.06); g.rotation.y = facing; g.visible = true; }
  end(): void { if (this.over) return; this.over = true; for (const f of this.cleanup) f(); for (const id of this.dens) this.o.fight.dens.remove(id); for (const id of ['up-down', 'looks-2']) street.posts.delete(`the-well/${id}`); this.o.marks([]); this.o.tasks([]); this.o.offers([]); this.sound?.stop(); this.ahead.stop(); this.warm.stop(); this.cast.stop(); this.props.stop(); }
}

export const event: BigEvent = { id: 'one-tap', name: 'One Tap', level: 4, first: 45, again: { won: 2400, lost: Infinity, left: 600 }, makes: (o, mends) => OneTap.of(o, mends) };
export { CHALK };
