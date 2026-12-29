// Everything on the Cart (docs/research/v2-for-real/story-v2/bosses-and-zone.md, 5; row O15). Somebody has put a family's whole home on a handcart, the only one
// that ever came up to this street, and left their bed standing in the road. He takes the handles and brings it back up the street, in twelve stages. Those
// who took it hang on to it, stop it and throw things off. At every second stage somebody comes out of a door and puts a hand to it, and it goes more lightly.
//
// Won, their lamp is on, the bed is back upstairs, and a child waves whenever he comes by. Lost, there are boards on the window and a number in chalk. Walked
// past, the cart stands at the bottom of the street with a birdcage on it. Nobody who helps can be hurt, and nobody says a word in it.
import * as THREE from 'three/webgpu';
import type { Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import { FEELS } from '../../faces/feel';
import type { Den } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { hairOf } from '../../hero/cuts';
import type { Outfit } from '../../hero/garments';
import type { Person } from '../../kit/carry';
import type { RGB } from '../../look/things/make';
import { headed, shot } from '../../one/standing';
import { remaining, returning, until, type Been, type BigEvent, type How, type Staged } from '../../zone/big';
import type { StreetEntry, StreetStep } from '../../zone/street-life';
import { onPhone } from '../../zone/city/now';
import type { Zone } from '../../zone/open';
import { brings, street } from '../../zone/people';
import { atEnd } from '../../zone/public/wire';
import { Cast } from '../../zone/stories/cast';
import { Props } from '../../zone/stories/props';
import type { Role } from '../../zone/stories/story';
import { Warm } from '../../zone/warm';
import { CART, Cart, Neighbour, north, place, STAGES, stageAt, THINGS, WAY } from './cart';
import { AXLE, bay, bed, boards, cage, doorLamp, frame, HOME, number, wheels } from './cart-things';
import { east, outOf, SHELF, spot } from './where';

const RAD = Math.PI / 180;
/** `leaps`: s off the ground, and he has let go (less is a kerb or a seam). `least`: with fewer things left on it there is no home to bring back. `grabs`: m from the cart, and s until the next thing flies. `sign`: s it stands there. `far`: m from the cart, and s until he has given it up */
export const CART_RULES = { least: 5, grabs: { m: 1.9, first: 3, next: 2.6 }, sign: 260, gone: { m: 70, s: 12 }, far: { m: 32, s: 10 }, appears: 26, ends: 9.5, leaps: 0.25 } as const;
/** who comes, by the stage it has reached; he of `holds` hangs on to the cart */
export const GANGS: readonly { stage: number; men: readonly string[]; holds: string }[] = [{ stage: 2, men: ['cleaver'], holds: 'docker' }, { stage: 5, men: ['cleaver', 'runner'], holds: 'docker' }, { stage: 9, men: ['cleaver', 'cleaver'], holds: 'docker' }];
const PATROL = 'west-market.patrol', M = 'mother', K = 'child', DOOR = { s: 71.6, q: -8.55 }, BAY = { s: 73.15, up: 3.75 };
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), LEGS: RGB = [0.045, 0.045, 0.05];
const coat = (col: RGB, hem: number, hair: Outfit['hair']): Outfit => ({ coat: { col, trim: col.map((v) => v * 0.6) as unknown as RGB, hem, flare: 0.07, sleeve: 1.6, sash: null, belt: null }, trousers: LEGS, boots: { col: [0.05, 0.035, 0.03], top: 1.1, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null } as Outfit);
/** They have no names, and need none */
export const WHO: Readonly<Record<string, Role>> = {
  [M]: { seed: 7211, params: { height: 1.6, build: -0.1, muscle: -0.1, sex: 1, age: 34, skin: 0.41 }, outfit: coat([0.34, 0.08, 0.06], 0.62, hairOf('knot')) },
  [K]: { face: 'smallest-girl', seed: 7223, params: { height: 1.16, build: -0.4, muscle: -0.4, sex: 1, age: 7, skin: 0.4, headScale: 1.18, legRatio: -0.3 }, outfit: coat([0.52, 0.3, 0.07], 0.68, hairOf('fringe')) },
};

type Phase = 'rest' | 'sign' | 'goes' | 'film' | 'home';
export class OnTheCart implements Staged {
  phase: Phase = 'rest'; readonly cart = new Cart(); held = false; private t = 0; private gone = 0; private far = 0; private wave = 0; private sent = 0; private ended: How | null = null; private over = false; private stage: How | 'none' | null = null; private step = 0; private guests = false; private hurt = 0; /** s his feet have been off the road */ private air = 0; private load: Person | null = null;
  private readonly helps: Neighbour[]; private readonly things: Record<string, THREE.Group> = {}; private readonly home: THREE.Group[] = []; private readonly flies = new Map<number, { t: number; from: THREE.Vector3; to: THREE.Vector3; spin: number }>();
  private readonly dens: string[] = []; private readonly gangs = new Map<string, Den>(); /** he who hangs on to it */ private grab: { den: string; next: number; on: boolean } | null = null; private clears = 0; /** where his hands are, and he who holds the cart: what he can press goes along with them */ private readonly grip: Vec = { x: 0, y: 0, z: 0 }; private readonly his: Vec = { x: 0, y: 0, z: 0 }; private readonly cleanup: (() => void)[] = []; private readonly warm: Warm; private patrol = false; private follows = 0; private waves = 0;
  private constructor(private readonly o: Zone, private readonly props: Props, private readonly cast: Cast) { this.warm = new Warm(o.game.camera, (g) => props.makes(g)); this.helps = Array.from({ length: onPhone() ? 4 : 6 }, (_, n) => new Neighbour(n)); }
  static async of(o: Zone): Promise<OnTheCart> {
    const props = new Props(o.game), cast = new Cast(o.game), one = new OnTheCart(o, props, cast), T = one.things, wall = (s: number, up: number, q = DOOR.q): Vec => { const [x, , z] = spot(s, q); return { x, y: SHELF + up, z }; }, out = (s: number): number => east(s) * RAD;
    T.frame = props.add(frame); T.wheels = props.add(wheels); T.wheels.rotation.order = 'YXZ'; T.cage = props.add(cage); for (const h of HOME) { const g = props.add(h.draw); g.rotation.order = 'YXZ'; one.home.push(g); } T.bed = props.add(bed, place(11.6, -2.5), out(11.6) + 0.5);
    T.bay = props.add(bay, wall(BAY.s, BAY.up), out(BAY.s)); T.lit = props.add(doorLamp(true), wall(DOOR.s, 2.62), out(DOOR.s)); T.dark = props.add(doorLamp(false), wall(DOOR.s, 2.62), out(DOOR.s)); /* (over one of the two windows that the bay takes in after a win) */ T.boards = props.add(boards, wall(BAY.s + 1.02, BAY.up + 0.5), out(BAY.s + 1.02)); T.number = props.add(number, wall(72.65, 1.75), out(72.65));
    for (const [who, { face, ...role }] of Object.entries(WHO)) { await cast.makes(who, role as Role, () => Promise.resolve()); const s = cast.get(who); if (face && typeof document !== 'undefined') await headed(s.body, face); one.warm.adds(s.body.group, () => { s.draw(0); }); }
    for (const g of props.group.children) one.warm.adds(g); void o.game.readies?.({ cleaver: 2, runner: 1, docker: 1 })?.catch(() => undefined); const a = place(WAY.from, 0), b = place(WAY.to, 0);
    one.cleanup.push(brings(o.game.scene, { on: 'west-market', box: { min: { x: Math.min(a.x, b.x) - 8, y: a.y - 1, z: Math.min(a.z, b.z) - 4 }, max: { x: Math.max(a.x, b.x) + 8, y: a.y + 3, z: Math.max(a.z, b.z) + 4 } }, wakes: 30, now: () => (one.guests ? one.helps.filter((h) => h.out) : []) })); return one;
  }
  private get hero(): Vec { return this.o.game.hero.pos; }
  private show(name: string, yes: boolean): void { const g = this.things[name]; if (g) g.visible = yes; }
  private men(den: string): Foe[] { return this.o.fight.dens.of(den).filter((f) => f.alive); }
  private get fights(): boolean { const { pos } = this.cart; return this.o.fight.foes.some((f) => f.alive && f.awake && !f.yielded && flat(f.pos, pos) < 9 && Math.abs(f.pos.y - pos.y) < 3); }
  private get m(): number { return Math.hypot(this.hero.x - this.cart.pos.x, this.hero.y - this.cart.pos.y, this.hero.z - this.cart.pos.z); }

  private crossing = false;
  /** A push resumes at the last complete landing. Hands and physics handles never survive a reload. */
  save(): StreetStep {
    const { cart, phase, o, grab } = this, warning = phase === 'sign', home = phase === 'film' || this.ended === 'won';
    const held = grab && !o.fight.dens.cleared(grab.den) && !o.fight.dens.of(grab.den).some(f => f.awake || !f.alive || f.yielded);
    return {
      step: home ? 'home' : warning ? 'warning' : 'push',
      where: this.crossing ? 'crossing' : 'landing/' + cart.stage, progress: cart.stage, load: String(cart.left),
      who: held ? grab.on ? 'grabbing' : 'approaching' : '', windup: held ? Math.max(0, grab.next) : 0,
      threats: remaining(o, this.gangs, held ? grab.den : undefined),
      due: warning ? until(o, CART_RULES.sign - this.t) : null,
      grace: this.crossing ? until(o, warning ? CART_RULES.gone.s - this.gone : CART_RULES.far.s - this.far) : null,
    };
  }
  resume(saved: Readonly<StreetEntry>): How | void {
    if (saved.step === 'home') return 'won';
    const warning = saved.step === 'warning', { o, cart } = this;
    if (Math.min(saved.due ?? Infinity, saved.grace ?? Infinity) <= o.visit.earner.person.played) return warning ? 'left' : 'lost';
    const count = Number(saved.load);
    if (!warning && Number.isInteger(count) && count < CART_RULES.least) return 'lost';
    this.open(false);
    const men = returning(saved);
    if (warning) {
      const seconds = (saved.due ?? Infinity) - o.visit.earner.person.played;
      this.t = Math.max(0, CART_RULES.sign - seconds);
      if (men.length) this.sends(men, null, WAY.from + 2.4, true);
      return;
    }
    this.phase = 'goes';
    const n = cart.stage = clamp(Math.floor(saved.progress ?? 0), 0, STAGES);
    cart.stands(stageAt(n), WAY.q); cart.rolled = cart.s - WAY.from;
    if (Number.isInteger(count)) for (let i = count; i < THINGS; ++i) cart.on[i] = false;
    this.carries(true);
    this.wave = GANGS.filter(g => g.stage <= n).length;
    for (const h of this.helps.slice(0, Math.floor(n / 2))) h.comes(cart);
    this.cast.put(M, { ...place(cart.s - 3.4, cart.q - 0.7), facing: cart.yaw });
    this.cast.put(K, { ...place(cart.s - 3.1, cart.q + 0.4), facing: cart.yaw });
    if (men.length) this.sends(men, null, cart.s + 8, false);
    if (saved.who === 'grabbing' || saved.who === 'approaching') {
      this.sends([], 'docker', cart.s + (saved.who === 'grabbing' ? 1.2 : 9), false);
      if (this.grab) this.grab.next = clamp(saved.windup ?? CART_RULES.grabs.first, 0, CART_RULES.grabs.first);
    }
    this.tells(); this.asks();
  }
  /** Crossing a stream boundary is not yet walking away. The same played-time grace applies on the next side. */
  away(): How | null {
    if (!this.o.beside || this.phase === 'film') return this.leaves();
    this.crossing = true; return null;
  }

  can(): boolean { const { o } = this, at = place(WAY.from, 0, 1.2), d = Math.hypot(this.hero.x - at.x, this.hero.y - at.y, this.hero.z - at.z); return this.warm.done && !o.fight.fighting && this.phase === 'rest' && d < 120 && (d > 60 || (d > CART_RULES.appears && !o.fight.seesAt(at))); }
  begins(): void { this.open(true); }
  private open(first: boolean): void {
    this.crossing = false;
    const { cart } = this; this.warm.stop(); this.phase = 'sign'; this.t = this.gone = this.far = this.wave = this.step = 0; this.ended = null; this.grab = null; this.held = false; this.flies.clear(); this.dress('none'); cart.begins(); for (const h of this.helps) h.out = false; this.guests = true;
    this.carries(true); this.show('bed', true); this.show('dark', true); if (first) this.sends(['cleaver', 'cleaver'], null, WAY.from + 2.4, true); this.keeps();
    this.cast.put(M, { ...place(13.6, -3), facing: north(13) + Math.PI - 0.4 }); this.cast.put(K, { ...place(13.1, -2.2), facing: north(13) + Math.PI - 0.2 }); for (const w of [M, K]) { const s = this.cast.get(w); s.looks = () => (this.m < 9 && this.phase !== 'film' ? this.hero : cart.pos); s.feels = () => (this.phase === 'film' ? FEELS['open smile'] : null); } this.tells(); this.asks();
  }
  /** the frame, the wheels, the birdcage and all that is still on it */
  private carries(yes: boolean): void { this.show('frame', yes); this.show('wheels', yes); this.show('cage', yes); this.home.forEach((g, i) => { g.visible = yes && (this.cart.on[i]! || this.flies.has(i)); }); }
  /** the company's patrol doesn't come by while it goes on; if he is fighting it, it finishes that first */
  private keeps(): void { this.patrol = true; for (const f of this.o.fight.dens.of(PATROL)) if (f.alive && !f.awake) f.hold(2); }
  private frees(): void { if (!this.patrol) return; this.patrol = false; for (const f of this.o.fight.dens.of(PATROL)) if (f.alive) f.hold(0); }

  private tells(): void {
    const { o, cart } = this, at = this.held ? place(WAY.to, WAY.q, 1.2) : { ...cart.handles, y: cart.pos.y + 1 }; o.marks([{ id: 'cart', kind: 'goal', at, name: this.held ? 'Their door' : 'The cart', rim: true }]);
    o.tasks([{ id: 'cart', kind: 'event', name: 'Everything on the Cart', at, lines: [{ text: this.grab?.on ? 'He is holding the cart: pull him off' : 'Take the cart back up the street' }, { text: 'Still on the cart', have: cart.left, of: THINGS }] }]);
  }
  private asks(): void {
    const { o, cart } = this; if (this.phase !== 'sign' && this.phase !== 'goes') { o.offers([]); return; } const him = this.grab?.on ? this.men(this.grab.den)[0] : undefined; this.grips();
    o.offers([...(him ? [{ id: 'cart-pull', at: this.his, /* (from the handles over the cart to him who stands before it) */ reach: 4, word: 'Pull him off the cart', always: true, first: true, press: (): void => { if (this.held) this.drops(); him.wake(); him.reel(0.7, false); o.game.sound('block', { ...him.pos, y: him.pos.y + 1 }); } }] : []),
      this.held ? { id: 'cart-drop', at: this.grip, reach: 3, word: 'Let go', always: true, press: (): void => { this.drops(); } } : { id: 'cart-take', at: this.grip, reach: 1.7, word: 'Take the handles', press: (): void => { this.takes(); } }]);
  }
  private grips(): void { const { cart, grip, his } = this, at = cart.handles, him = this.grab?.on ? this.men(this.grab.den)[0]?.pos : undefined; grip.x = at.x; grip.y = at.y + 0.9; grip.z = at.z; if (him) { his.x = him.x; his.y = him.y + 0.9; his.z = him.z; } }
  private takes(): void {
    const { o, cart } = this, { hero } = o.game; if (this.held || this.grab?.on) return; const at = cart.handles; hero.teleport({ ...at, y: Math.max(at.y, hero.pos.y) }, cart.yaw); this.air = 0; const load: Person = { id: 'cart', kilos: this.kilos, how: 'front' }; if (!hero.take(load, true)) return;
    this.load = load; this.held = true; this.hurt = o.fight.fighter.hp; if (this.phase === 'sign') { this.phase = 'goes'; this.t = 0; } o.game.sound('lever', { ...cart.pos, y: cart.pos.y + 0.8 }); this.tells(); this.asks();
  }
  private get kilos(): number {
    const hands = this.helps.filter(h => h.hand).length + Number(atEnd(this.o.visit, 'on-the-cart'));
    return Math.max(18, CART.kilos - CART.hand * hands);
  }
  private drops(): void { if (!this.held) return; this.held = false; this.load = null; this.o.game.hero.empty(); this.cart.rests(); street.runs = null; this.o.game.sound('block', { ...this.cart.pos, y: this.cart.pos.y + 0.4 }); if (this.phase === 'goes') { this.tells(); this.asks(); } }

  tick(dt: number): How | null {
    if (this.o.played && this.phase !== 'film') return null;
    const { o, cart, phase } = this, done = this.ended; if (done) { this.ended = null; return done; } this.t += dt; if (phase === 'film') { this.scene(); this.moves(dt); return null; }
    if (this.patrol) this.keeps();
    if (phase === 'sign') { this.gone = this.m > CART_RULES.gone.m ? this.gone + dt : 0; this.moves(dt); return this.t > CART_RULES.sign || this.gone > CART_RULES.gone.s ? this.closes('left') : null; }
    this.far = this.m > CART_RULES.far.m ? this.far + dt : 0; if (o.fight.fighter.down || this.far > CART_RULES.far.s || cart.left < CART_RULES.least) return this.closes('lost');
    if (this.held) {
      const { hero } = o.game, hp = o.fight.fighter.hp;
      this.air = hero.grounded ? 0 : this.air + dt; if (hp < this.hurt - 0.5 || this.air > CART_RULES.leaps) this.drops();
      else { this.hurt = hp; if (this.load) this.load.kilos = this.kilos; const was = cart.stage; if (this.grab?.on) { hero.teleport({ ...cart.handles, y: hero.pos.y }, cart.yaw); cart.rests(); } else cart.pushed(hero.pos, hero.facing, dt); street.runs = cart; if (cart.stage > was) this.reached(cart.stage); }
    } else cart.rests();
    this.grabs(dt); this.grips(); this.moves(dt); if (cart.stage >= STAGES && !this.grab?.on) this.arrives(); return null;
  }
  /** a stage behind him: at every second one somebody comes out, and at some of them a gang does */
  private reached(n: number): void {
    const { cart } = this; this.o.game.sound('cup', { ...cart.pos, y: cart.pos.y + 1 }); if (n % 2 === 0) this.helps.find((h) => !h.out)?.comes(cart); const w = GANGS[this.wave]; if (w && n >= w.stage) { this.wave++; this.sends(w.men, w.holds, cart.s + 15, false); } this.tells();
  }
  /** they stand in the road ahead of it, and one of them minds nothing but the cart */
  private sends(men: readonly string[], holds: string | null, s: number, first: boolean): void {
    const { o } = this, add = (names: readonly string[], q: number, more: Partial<Den>): string => {
      const id = `west-market.cart.${this.sent++}`, at = place(s, q), den: Den = { id, name: 'The cart', level: clamp(o.haul.level, 1, 3), once: true, ...more, box: { min: { x: at.x - 26, y: at.y - 2, z: at.z - 26 }, max: { x: at.x + 26, y: at.y + 3, z: at.z + 26 } }, foes: names.map((own, i) => ({ kind: 'cleaver_boy' as const, own: OWN[own]!, at: place(s + (i % 2) * 0.8, q + (i - (names.length - 1) / 2) * 1.5), facing: north(s) + Math.PI })) };
      this.dens.push(id); this.gangs.set(id, den); o.fight.dens.add(den); return id;
    };
    if (men.length) add(men, first ? 0.6 : -0.3, first ? {} : { coming: true }); if (holds && !this.grab) this.grab = { den: add([holds], WAY.q, { passive: true }), next: CART_RULES.grabs.first, on: false };
  }
  /** he has hold of it: it stands, nothing can be done with it, and every few seconds something flies off */
  private grabs(dt: number): void {
    const { o, cart, grab: g } = this; if (!g) return; const him = o.fight.dens.of(g.den)[0];
    if (o.fight.dens.cleared(g.den) || him?.awake || (him && !him.alive)) { this.gangs.get(g.den)!.passive = false; this.grab = null; this.tells(); this.asks(); return; } if (!him) return;
    if (!g.on) { if (flat(him.pos, cart.pos) < CART_RULES.grabs.m || outOf(him.pos.x, him.pos.z).s < cart.s) { g.on = true; o.game.sound('block', { ...cart.pos, y: cart.pos.y + 0.7 }); this.tells(); this.asks(); } return; }
    if ((g.next -= dt) > 0) return; g.next = CART_RULES.grabs.next; const n = cart.loses(); if (n < 0) return; this.flings(n); this.tells();
  }
  private flings(n: number): void {
    const { cart } = this, g = this.home[n]!, side = n % 2 ? 1 : -1, to = place(cart.s + 0.6 - (n % 3) * 1.1, cart.q + side * (1.7 + (n % 4) * 0.25)); this.flies.set(n, { t: 0, from: g.position.clone(), to: new THREE.Vector3(to.x, to.y + HOME[n]!.low, to.z), spin: side }); this.o.game.sound('steel_snap', { ...cart.pos, y: cart.pos.y + 1.2 });
  }

  private moves(dt: number): void {
    const { cart, cast, phase } = this, fights = phase !== 'film' && this.fights; for (const h of this.helps) h.tick(dt, cart, fights, phase === 'film' || phase === 'home');
    // (the two go behind it, and stand still while they fight)
    if (phase === 'goes' && (this.follows -= dt) <= 0) { this.follows = 0.4; if (!fights) for (const [who, back, side] of [[M, 3.4, -0.7], [K, 3.1, 0.4]] as const) { const to = place(cart.s - back, cart.q + side), s = cast.get(who), d = flat(s.pos, to); if (d > 0.7) s.goes(to.x, to.z, cart.yaw, clamp(d * 0.9, 1.1, 4.2)); } }
  }

  /** At the door. It has his hands for nine seconds, ends by itself, and may be passed over */
  private arrives(): void {
    const { o, cart } = this; this.drops(); this.phase = 'film'; this.t = 0; this.step = 0; o.marks([]); o.tasks([]); this.asks(); this.yields(); cart.stands(WAY.to, WAY.q); const out = (s: number): number => east(s) * RAD;
    // (a line of hands from the cart to their door)
    this.helps.forEach((h, i) => { h.out = true; const k = (i + 0.6) / this.helps.length, at = place(WAY.to + 0.9 + k * 2.2, -1.4 - k * 6.2); h.put(at, 0); h.stands(at, out(WAY.to) + (i % 2 ? 0.7 : -2.4), 'chats'); });
    this.cast.put(M, { ...place(DOOR.s + 0.9, -7.4), facing: out(DOOR.s) }); this.cast.put(K, { ...place(WAY.to - 1.2, -2.3), facing: out(WAY.to) + Math.PI });
    const p: Playing = { film: true, hands: 'none', tick: () => (this.phase === 'film' && !this.ended ? 'on' : 'done'), lens: () => this.lens(), skip: () => { for (; this.t < CART_RULES.ends && !this.ended; this.t += 0.1) this.scene(); }, stop: () => undefined }; if (o.plays(p)) o.game.hero.teleport(place(WAY.to - 1.9, 0.2, 0.05), north(WAY.to));
  }
  private scene(): void {
    const { t, cart, cast, o } = this, each = 4.6 / THINGS;
    while (this.step < THINGS && t >= 0.5 + this.step * each) { const n = cart.loses(); this.step = n < 0 ? THINGS : this.step + 1; if (n < 0) break; const g = this.home[n]!, to = place(DOOR.s, -8.2); this.flies.set(n, { t: 0, from: g.position.clone(), to: new THREE.Vector3(to.x, to.y + 0.9, to.z), spin: 0 }); o.game.sound('cup', { ...cart.pos, y: cart.pos.y + 1 }); }
    if (this.step === THINGS && t >= 5.6) { this.step++; this.dressed('won'); this.show('bed', false); this.show('cage', false); o.game.sound('lever', place(DOOR.s, -8, 2.6)); cast.put(K, this.window); } if (this.step === THINGS + 1 && t >= 6.4) { this.step++; this.greets(); } if (t >= CART_RULES.ends && !this.ended) this.ended = this.closes('won');
  }
  /** where the child stands up there */
  private get window(): { x: number; y: number; z: number; facing: number } { const [x, , z] = spot(BAY.s - 0.36, DOOR.q + 0.4); return { x, y: SHELF + BAY.up, z, facing: east(BAY.s) * RAD }; }
  private greets(): void { this.waving = 3; }
  /** two pictures: the home goes from hand to hand into the house; and over it a lamp, and who waves */
  private lens(): Lens | null {
    const { t } = this, a = this.o.game.camera.aspect, up = (s: number, q: number, y: number): Vec => place(s, q, y); if (t < 5.6) return shot(up(64.6 + t * 0.06, 2.4, 2.3), up(70.3, -4.6, 1), 46, a); const k = (t - 5.6) / (CART_RULES.ends - 5.6); return shot(up(70.7 + k * 0.25, -2.6, 3.1 + k * 0.15), up(72.7, -8.4, 3.75), 40, a);
  }

  /** the gang goes home */
  private yields(): void { const to = place(WAY.from - 18, 0); this.grab = null; for (const id of this.dens) { this.gangs.get(id)!.passive = true; for (const f of this.men(id)) f.leave(to); } this.clears = 14; }
  private closes(how: How): How { const { o } = this; this.drops(); this.phase = 'home'; this.t = 0; o.marks([]); o.tasks([]); o.offers([]); this.yields(); this.frees(); street.runs = null; if (how !== 'won') this.helps.forEach((h, i) => { if (h.out) h.stands(place(this.cart.s + i * 1.1 - 3, -7.6), 0, 'fold'); }); return how; }
  leaves(): How { const how: How = this.phase === 'film' ? 'won' : this.phase === 'sign' ? 'left' : 'lost'; this.closes(how); return how; }

  /** what stands there since */
  private familyHome = false;
  private dressed(to: How | 'none'): void {
    this.stage = to;
    if (to === 'won') this.familyHome = true;
    const boarded = !this.familyHome && to === 'lost';
    this.show('lit', this.familyHome); this.show('bay', this.familyHome);
    this.show('dark', boarded); this.show('boards', boarded); this.show('number', boarded);
  }
  private dress(to: How | 'none'): void {
    if (this.stage === to) return; this.dressed(to); if (to === 'none') return; if (to === 'left') { this.cart.begins(); this.cart.on.fill(false); this.cart.on[0] = this.cart.on[1] = this.cart.on[2] = true; this.flies.clear(); } this.carries(to === 'left');
    if (to === 'won') { this.cast.put(K, this.window); this.cast.get(K).looks = () => (flat(this.hero, this.window) < 16 ? this.hero : null); } else this.cast.hide(K);
  }
  private get unseen(): boolean { const { fight } = this.o, seen = (p: Vec): boolean => fight.seesAt({ ...p, y: p.y + 1.2 }); return !seen(this.cart.pos) && !seen(place(DOOR.s, -8)) && !this.helps.some((h) => h.out && seen(h.pos)) && ![M, K].some((w) => this.cast.has(w) && seen(this.cast.get(w).pos)); }
  rests(dt: number, been: Been | null): void {
    if (been?.won || been?.how === 'won') this.familyHome = true;
    this.t += dt; if (this.clears > 0 && (this.clears -= dt) <= 0) { const { dens } = this.o.fight, left = this.dens.filter((id) => this.men(id).some((f) => this.o.fight.seesAt(f.pos))); for (const id of this.dens) if (!left.includes(id)) dens.remove(id); if (left.length) this.clears = 1; this.dens.splice(0, Infinity, ...left); }
    if (this.phase === 'home') { this.moves(dt); if (this.t > 6 && (this.unseen || (this.t > 90 && this.m > 40))) this.empties(); return; }
    const to = been?.how ?? 'none'; if (this.stage === null || (this.stage !== to && this.unseen)) this.dress(to);
    // (whenever he comes by, once)
    if (this.stage === 'won' && (this.waves -= dt) < 0) { const near = flat(this.hero, this.window) < 13; this.waves = near ? 25 : 0.5; if (near) this.greets(); }
  }
  private empties(): void { this.phase = 'rest'; this.guests = false; for (const h of this.helps) h.out = false; this.cast.hide(M, ...(this.stage === 'won' ? [] : [K])); this.flies.clear(); this.carries(false); this.show('bed', false); if (this.stage !== 'won') this.stage = null; }

  /** s she still waves */ private waving = 0;
  draw(dt: number): void {
    this.warm.draw(); if (this.waving > 0) { this.waving -= dt; this.cast.get(K).st.action = this.waving > 0 ? { name: 'beckon', t: (3 - this.waving) % 1.5 } : null; } const { cart, things: T, home } = this; if (!T.frame!.visible) return;
    const { x, y, z } = cart.pos, s = Math.sin(cart.yaw), c = Math.cos(cart.yaw), on = (g: THREE.Group, [a, up, b]: readonly [number, number, number], turn = 0): void => { g.position.set(x + c * a + s * b, y + up, z - s * a + c * b); g.rotation.set(0, cart.yaw + turn, 0); };
    on(T.frame!, [0, 0, 0]); on(T.wheels!, [0, AXLE, 0]); T.wheels!.rotation.x = cart.rolled / AXLE;
    // (it hangs from the handle's end, and swings a little)
    if (T.cage!.visible) { on(T.cage!, [0.46, 1.62, -0.9]); T.cage!.rotation.z = Math.sin(cart.rolled * 2.1) * 0.06 * Math.min(1, cart.speed); }
    home.forEach((g, i) => {
      const h = HOME[i]!, f = this.flies.get(i); if (!f) { if (cart.on[i]) on(g, h.at, h.turn * RAD); else g.visible = false; return; }
      g.visible = true; f.t += dt; const k = Math.min(1, f.t / (f.spin ? 0.62 : 0.95)); g.position.lerpVectors(f.from, f.to, k); g.position.y += Math.sin(k * Math.PI) * (f.spin ? 0.7 : 0.35); if (f.spin) { g.rotation.x = f.spin * k * 1.5; g.rotation.z = f.spin * k * 0.3; } else if (k >= 1) { this.flies.delete(i); g.visible = false; }
    });
  }
  end(): void { if (this.over) return; this.over = true; this.drops(); this.frees(); street.runs = null; for (const f of this.cleanup) f(); for (const id of this.dens) this.o.fight.dens.remove(id); this.o.marks([]); this.o.tasks([]); this.o.offers([]); this.warm.stop(); this.cast.stop(); this.props.stop(); }
}

export const event: BigEvent = { id: 'on-the-cart', name: 'Everything on the Cart', level: 1, first: 60, again: { won: 2400, lost: 1500, left: 900 }, makes: (o) => OnTheCart.of(o) };
