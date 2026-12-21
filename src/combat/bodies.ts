// The foes that are people: real bodies on the Courier's rig (hero/gang.ts) for the fight view, in place of its stand-ins.
// They are made once, before play, with the street's own worker and the street's own shaders (town/shared.ts), then lent to
// whoever of their kind needs one most (lend.ts): so nothing is built while anybody plays, and a body near costs four draws
// (skin and clothes and what it holds, the head, the lids' shade, the coat's skirt). A kind with no body here is drawn as
// before. A body reads the fight and keeps nothing the fight does not know, but one thing: somebody killed lies where he
// fell a little longer than the fight remembers him.
import * as THREE from 'three/webgpu';
import { MaskBreak } from './mask-pieces';
import { Shadows } from '../town/light';
import type { Vec } from '../core/hook';
import { FOES } from '../foes/data';
import type { Foe } from '../foes/foe';
import { tellProgress } from '../foes/foe';
import type { FacePose } from '../hero/anim/face';
import { AdversaryKit } from '../hero/adversary';
import { GANG, type GangKind, type GangRole } from '../hero/gang';
import { create, type Hero } from '../hero/hero';
import { headsUrl } from '../heads/urls';
import { BLOW } from '../hero/anim/animator';
import { finisherOf, setPiece } from '../hero/anim/clips';
import type { FallWay, HeroActionName, HeroState } from '../hero/state';
import { Shapes, Shared } from '../town/shared';
import { headOf, type Made, type Order } from '../town/tailor';
import { Lending } from './lend';
import { kitOf, tailoring } from '../town/tailoring';

/**
 * How many of each there are: all that Through-Tower Station can have about at once, where three yards stand a street apart
 * (toll yard 2 and 1, customs alley 1 and 1, freight lane 2 and 1 up on a roof), and a friend who is called. With fewer,
 * the yards round the corner held the bodies and the one being fought had none. A Runner for the freight lane and one for
 * the yard after it; and the one Red Pole there is in the first Districts. Of the Neon Visors, what two of their dens within
 * sight of each other hold (game/dens.ts: two Blades and a Gunner each at most, and the Blades come first). Of the Painted
 * Faces, Mr. Ho's court and the laundry lane beside it, less a Knife (two Knives each, a Rope Dart each, one Lantern Smoker),
 * and the one Red Mask.
 */
export const POOL: Readonly<Record<GangKind, number>> = { cleaver_boy: 6, toll_shooter: 3, runner: 2, red_pole: 1, visor_blade: 3, visor_gunner: 2, lookout: 1, neon_hawk: 1, painted_knife: 3, rope_dart: 2, lantern_smoker: 1, red_mask: 1, hopper: 3 };
/**
 * Those nobody meets in the first minutes: made after all the others are there, one a frame's turn at a time, so that the
 * title does not wait for them (`ready`). Until one is made its foe is what a kind without bodies is: the fight view's own shape.
 */
export const LATER: readonly GangKind[] = ['visor_blade', 'visor_gunner', 'lookout', 'neon_hawk', 'painted_knife', 'rope_dart', 'lantern_smoker', 'red_mask', 'hopper'];
/** look/kit.ts's, by value: what a phone's wet ground does not mirror */
const LAYER_SMALL = 1;
const asked: Partial<Record<'phone' | 'desktop', { kind: GangKind; role: GangRole; o: Order; done: Promise<Made> }[]>> = {};
/** The gang's heads and faces, asked of the street's worker once. Call it early: it works while the city loads. */
export function gang(tier: 'phone' | 'desktop'): NonNullable<(typeof asked)['phone']> {
  return (asked[tier] ??= (Object.keys(GANG) as GangKind[]).flatMap((kind) => Array.from({ length: POOL[kind] }, (_, i) => {
    const { role, o } = foeOrder(tier, kind, i);
    return { kind, role, o, done: tailoring().make(o) };
  })));
}
function foeOrder(tier: 'phone' | 'desktop', kind: GangKind, i: number): { role: GangRole; o: Order } {
  const role = GANG[kind][i % GANG[kind].length];
  const part = tier === 'phone' && kind === 'cleaver_boy' ? 'cleavers' : 'rest';
  return { role, o: { key: `foe ${kind} ${i}`, seed: role.seed, tier: kitOf(tier), params: role.params as Order['params'], outfit: role.outfit, heads: headsUrl(tier, part) } };
}
/** farther off than these (m) a body moves on every second frame, and on every fourth */
const HALF = 26, QUARTER = 50;
/** somebody killed lies this long, then is gone in this (s): dark, and thinner grain by grain, where he lies and as big as he was */
const LIES = 3.2, GOES = 1.3;
/** the glow of a blow that is coming (the fight view's WARN), and how a face takes each thing */
const WARN = new THREE.Color(0xff5a1f);
const FACES = {
  wind: { browDown: 0.9, squint: 0.4, upper: 0.5, jaw: 0.2 }, blow: { browDown: 1, jaw: 0.7, wide: 0.6, upper: 0.6, lower: 0.5 }, spent: { browDown: 0.3, jaw: 0.3, funnel: 0.3 },
  hurt: { shut: 0.8, browSad: 0.7, jaw: 0.5, wide: 0.5 }, down: { shut: 0.6, browSad: 0.6, jaw: 0.4 }, dead: { shut: 1, jaw: 0.35 }, fight: { browDown: 0.55, squint: 0.2 },
} satisfies Record<string, FacePose>;
/** which clip a blow is (hero/anim/clips.ts); what is not here is a chop, or from a gun's owner a swing of the gun */
const CLIP: Record<string, HeroActionName> = {
  bouncer_sweep: 'cleave', mask_feint: 'thrust', duelist_rise: 'sweep', jiangshi_pulse: 'slam',
  han_overhead: 'chop', han_back: 'backhand', han_cleave: 'cleave',
  mask_ambush: 'sweep', mask_sweep: 'sweep', mask_thrust: 'thrust', mask_overhead: 'cleave',
  shield_train: 'shove', trolley: 'whistle', feint: 'cleave', ripple: 'cast', shield_line: 'shove',
  bell: 'plunge', ward_drop: 'plunge', fog: 'halt', staff: 'sweep', mirror_step: 'thrust',
  vent: 'slam', freeze: 'aim', grenade: 'cast', scope: 'aim',
  thread: 'cast', silk_step: 'plunge', toll_rush: 'shove', live_rail: 'thrust', discharge: 'slam', chop: 'chop', run_chop: 'chop', toll: 'aim', whip: 'club', shove: 'shove', whistle: 'whistle', hook: 'haymaker', backhand: 'backhand', slam: 'slam', slash: 'sweep', lunge: 'thrust', drop: 'plunge', burst: 'aim', butt: 'club' };
/** a kind's own names for its blows, where another kind means something else by the same name */
const CLIP_OF: Partial<Record<GangKind, Record<string, HeroActionName>>> = {
  hopper: { claw: 'claw' },
  // (the Lookout's lamp is aimed as a gun is; the Hawk's three cuts are three different ones)
  lookout: { mark: 'aim', kick: 'club' }, neon_hawk: { dash: 'thrust', dash2: 'sweep', dash3: 'chop', slash: 'sweep' },
  painted_knife: { stab: 'thrust', stab2: 'thrust', drop: 'plunge' }, rope_dart: { dart: 'cast', reap: 'sweep' },
  // (his lantern is lifted and swung by the carry itself, whatever the other hand does: hero/state.ts, `carry`)
  lantern_smoker: { lantern: 'halt', swing: 'shove' }, red_mask: { sweep: 'club', shaft: 'shove', cleave: 'cleave', vault: 'cleave' },
};
/** what somebody's own lights do when he is dead (Hero.neon: under 0 they go out) */
const OUT = -0.3;

/** what the fight view tells a body each frame, besides the foe itself */
/**
 * Where each of the hero's blows comes from and lands, as his body plays them (game/courier.ts, SWING): `side`, round from
 * his right (1) or his left (-1) or straight in; `high`, the head (1), the body, the legs (-1); `down`, it drives whoever
 * it kills to his knees. Anything not here is straight in, at the body.
 */
const CUTS: Record<string, { side: number; high: number; down?: boolean }> = {
  cut: { side: 0.9, high: 0.6 }, 'back cut': { side: -0.9, high: 0 }, thrust: { side: 0, high: 1, down: true }, 'draw cut': { side: 0, high: 1, down: true },
  left: { side: 0.9, high: 0.6 }, right: { side: -0.9, high: 0 }, 'left again': { side: 0.9, high: 0.6 }, scissor: { side: 0, high: 1, down: true }, 'slip cut': { side: 0, high: -0.8 },
  counter: { side: -0.9, high: 0.7 },
  launch: { side: -0.4, high: -0.9 }, 'sky cut': { side: 0.85, high: 0.25 }, 'sky fall': { side: 0, high: 1, down: true },
  'hook throw': { side: -0.7, high: -0.4 },
}, PLAIN = { side: 0, high: 0.2 };
/** how long a finished foe keeps the last of that clip on him as he begins to fall (s): the fall takes him from it, not from standing */
const KEEPS = 0.18;

export interface Shown { /** fight seconds */ now: number; /** 0..1: struck this long ago, fading */ flash: number; flashColor: THREE.Color; flashStrength: number; hero: Vec; eye: Vec; frame: number; seen: boolean }

export class FoeBody {
  readonly st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' };
  /** whose it is now; and, of somebody killed, how long he has lain */
  foe: Foe | null = null;
  lain = -1;
  /** frames since it was handed over, and seconds since it last moved */
  private age = 0; private due = 0;
  /** the last blow that landed on him (the foe's own record of it, and what the body is given); how he falls if it fells him */
  private last: Foe['struck'] = null;
  private readonly blow = { from: 0, t: 9, power: 1, high: 0 };
  private way: FallWay = 'back';
  /** the fight's clock last frame; a finisher was being done to him last frame, and how long he had been dead when it let go; how long he has been down */
  private was = -1; private held = false; private rose = 0; private fell = 1.2;
  private readonly shapes: Shapes | null;
  private readonly look: Vec = { x: 0, y: 0, z: 0 };
  private readonly aim: Vec = { x: 0, y: 0, z: 0 };
  private readonly fights: boolean;
  readonly mask: MaskBreak | null;

  constructor(readonly kind: GangKind, readonly hero: Hero, readonly tall: number, private readonly kit?: AdversaryKit) {
    this.mask = kind === 'red_mask' && hero.mask ? new MaskBreak(hero) : null;
    this.shapes = hero.head?.geometry.morphAttributes.position ? new Shapes(hero.head) : null;
    // (what he was made holding says how he carries himself; a Runner has nothing, and no guard)
    this.fights = !!hero.anim.carry;
    this.st.carry = hero.anim.carry ?? undefined;
    if (kit) kit.attach((hero.meshes.find(m => m.name === 'skin') as THREE.Mesh).geometry);
  }
  give(f: Foe): void {
    this.mask?.reset(f.maskCracked);
    const style = f.variant === 'rail_captain' || f.variant === 'stair_marshal' ? 'shield'
      : f.variant === 'grenadier' ? 'pitch' : f.variant === 'night_porter' ? 'porter'
      : this.kind === 'red_mask' ? 'general' : this.kind === 'neon_hawk' ? 'hawk'
      : f.boss?.weapon === 'chopper' ? 'han' : this.hero.anim.carry === 'long' ? 'gun' : 'other';
    this.st.opponent = { style, phase: 0, wind: 1, attack: '' };
    this.foe = f; this.lain = -1; this.age = 0; this.due = 0; this.last = f.struck; this.blow.t = 9; this.way = 'back'; this.held = false; this.rose = 0; this.fell = 1.2; this.hero.group.scale.setScalar(f.rare ? 1.08 : 1); this.hero.lit.setRGB(0, 0, 0); this.hero.neon.value = 0; this.hero.fade(0); this.hero.group.visible = false;
  }
  free(): void {
    this.mask?.reset(false);
    this.foe = null; this.lain = -1; this.hero.group.visible = false;
  }

  /** a blow of the hero's has landed on him (the foe's `struck`): which of his moves it was says the side it came round from and how high */
  private hitBy(f: Foe, move: string): void {
    const b = this.blow, c = CUTS[move] ?? PLAIN, { x, z, hard } = f.struck!;
    // (it went (x, z); a cut comes round from the striker's right or left, and his right is (-z, x) seen from here)
    const sx = -x - c.side * z, sz = -z + c.side * x, cf = Math.cos(f.facing), sf = Math.sin(f.facing);
    b.from = Math.atan2(sx, sz); b.t = 0; b.high = c.high; b.power = hard ? 1.15 : 0.8;
    // in his own frame: from in front of him, from his left
    const l = Math.hypot(sx, sz) || 1, front = (sx * sf + sz * cf) / l, left = (sx * cf - sz * sf) / l;
    this.way = c.down ? 'knee' : front > 0.55 ? 'back' : front < -0.55 ? 'front' : left > 0 ? 'right' : 'left';
  }
  /** once a frame, for a foe the fight still has */
  show(f: Foe, dt: number, s: Shown): void {
    const { st, hero } = this, act = f.act, mine = f.fight.fighter.act, fin = mine?.kill === f ? mine : null, dead = f.st === 'dead', thrown = f.st === 'air';
    // (a finisher holds him up while it is done; he falls when it lets go of him)
    if (this.held && !fin) this.rose = dead ? f.stT : 0;
    this.held = !!fin;
    const lying = (f.st === 'down' || f.st === 'fallen' || dead) && !fin;
    // a blow has landed: he goes with it, and if it fells him he falls away from it. Its clock is the picture's own: while the
    // fight holds its breath on a hit he is held at the furthest of it
    if (f.struck !== this.last) { this.last = f.struck; if (f.struck && !fin) this.hitBy(f, mine?.move.id ?? ''); }
    this.blow.t = s.now === this.was ? Math.min(this.blow.t + dt, Math.max(this.blow.t, BLOW.peak + BLOW.hold * 0.5)) : this.blow.t + dt; this.was = s.now;
    const hit = this.blow.t < BLOW.dur && f.st !== 'down' && f.st !== 'fallen' && !fin, busy = f.st === 'attack' || f.st === 'stagger' || f.st === 'broken' || hit || thrown || !!fin;
    const far = Math.hypot(f.pos.x - s.eye.x, f.pos.y - s.eye.y, f.pos.z - s.eye.z), every = !s.seen ? 8 : busy || lying || far < HALF ? 1 : far < QUARTER ? 2 : 4;
    hero.group.visible = s.seen && this.age > 1;
    // the light is the fight's, and is never a frame late
    const tell = act && !act.tell.struck ? tellProgress(act.tell, s.now) : 0;
    // Only the striking edge and wrist carry the bright signal (hero/materials.ts).
    // Keep the actor's expression and the local cloth colours through the tell.
    if (s.flash > 0) hero.lit.copy(s.flashColor).multiplyScalar(s.flashStrength * 0.5); else hero.lit.copy(WARN).multiplyScalar(f.awake ? tell * tell * 0.55 : 0);
    // what he wears that is lit flares as the blow comes, is brightest as it lands, and goes out with him
    hero.neon.value = f.st === 'dead' ? OUT : act ? (!act.tell.struck ? tell * tell : Math.max(0, 1 - act.t / 0.3)) : 0;
    // (a jiangshi's one light is the seal on its paper: it shines for as long as the paper can be torn off, and is out once it is)
    if (f.kind.talisman) hero.neon.value = f.st === 'dead' || !f.talisman ? OUT : f.loose ? 1 : hero.neon.value * 0.5;
    this.due += dt;
    if (this.age++ > 1 && (s.frame + hero.group.id) % every) return;
    Object.assign(st.pos, f.pos);
    st.facing = f.facing;
    // (a blow's step in is the clip's own; a body that is hit or lies does not walk)
    const walks = !lying && !busy;
    st.vel.x = walks ? f.vel.x : 0; st.vel.z = walks ? f.vel.z : 0; st.vel.y = f.grounded ? 0 : f.vel.y;
    st.grounded = (f.grounded && !thrown) || lying;
    // (thrown, he flies as he is thrown, and lands the way he flew: on his face if it was forward)
    if (thrown) this.way = f.vel.x * Math.sin(f.facing) + f.vel.z * Math.cos(f.facing) > 0 ? 'front' : 'back';
    st.mode = lying || thrown ? 'down' : 'move';
    // (somebody who gets up again does not go by the knee: that is for the dead)
    const way: FallWay = this.way === 'knee' && !dead ? 'back' : this.way, downT = dead ? f.stT - this.rose : f.stT;
    st.down = thrown ? { t: 0, way } : lying ? { t: downT, up: f.st === 'down' && !f.yielded ? FOES.down - 0.55 : f.st === 'fallen' ? FOES.risesAfter - 0.55 : undefined, way } : null;
    if (dead) this.fell = downT;
    st.blow = hit ? this.blow : null;
    st.armed = f.awake && !lying && !f.broken && this.fights;
    const cleaver = f.boss?.weapon === 'chopper';
    const throwing = f.variant === 'grenadier' && act && !act.tell.struck;
    const pose = st.opponent!;
    pose.phase = f.boss && f.fight.boss.foe === f ? f.fight.boss.part : 0;
    if (cleaver) this.kit?.wear(pose.phase ? 'han_unbound' : 'han');
    else if (this.kind === 'neon_hawk') this.kit?.wear(pose.phase > 1 ? 'pipe' : pose.phase ? 'crossing' : null);
    else this.kit?.wear(throwing ? 'throwing' : f.variant ?? null);
    st.carry = cleaver || f.variant === 'brass_butcher' ? 'chopper' : hero.anim.carry ?? undefined;
    st.lookAt = f.gaping ? Object.assign(this.look, f.gaping.at) : f.awake && !lying ? Object.assign(this.look, { x: s.hero.x, y: s.hero.y + 1.5, z: s.hero.z }) : null;
    st.action = null; st.hookTarget = null;
    pose.attack = '';
    pose.burstTime = undefined;
    let face: FacePose | null = f.awake ? FACES.fight : null;
    if (fin) {
      // a finisher is done to him: his half of it, on the hero's clip's clock
      const k = finisherOf(f.id);
      st.action = { name: k.foe, t: setPiece(k.hero, fin.t, fin.move.wind, fin.move.end) }; st.lookAt = null; this.way = k.way; face = fin.t < fin.move.wind ? FACES.hurt : FACES.dead;
    } else if (lying) {
      face = dead ? FACES.dead : FACES.down;
      // (finished, he begins to fall with the last of that clip still on him)
      if (dead && this.rose > 0 && downT < KEEPS) { const k = finisherOf(f.id); st.action = { name: k.foe, t: setPiece(k.hero, 9, 1, 2) }; }
    }
    else if (f.st === 'stagger') { st.action = { name: 'stagger', t: Math.min(0.999, f.stT / FOES.stagger) }; face = FACES.hurt; }
    // (broken: thrown open, and it stays open, for as long as the fight has him so)
    else if (f.broken) { st.action = { name: 'broken', t: Math.min(0.88, f.stT / FOES.broken[f.rank]) }; st.lookAt = null; face = FACES.hurt; }
    else if (act) {
      const a = act.a, name = CLIP_OF[this.kind]?.[a.id] ?? CLIP[a.id] ?? (a.strike === 'shot' ? 'aim' : this.kind === 'toll_shooter' || this.kind === 'visor_gunner' ? 'club' : this.kind === 'cleaver_boy' ? 'chop' : this.kind === 'visor_blade' ? 'sweep' : 'shove');
      // (the clip's clock: hero/state.ts)
      st.action = { name, t: !act.tell.struck ? tell : act.t < 0.25 ? 1 + Math.max(0, act.t) : 1.25 + Math.min(0.999, (act.t - 0.25) / Math.max(0.1, a.recover - 0.15)) * 0.75 };
      pose.attack = a.id;
      pose.wind = act.tell.strikeAt - act.tell.t0;
      if (act.shots > 0 && a.every && a.shots && a.shots > 1) {
        // Short recoil between rounds, then release the stock after the final shot.
        const elapsed = Math.max(0, act.t - (act.shots - 1) * a.every);
        const rest = Math.max(.26, a.recover - (act.shots - 1) * a.every);
        pose.burstTime = act.shots < a.shots ? 1 + .009 * Math.sin(Math.PI * Math.min(1, elapsed / a.every))
          : elapsed < .25 ? 1 + elapsed : 1.25 + .75 * Math.min(1, (elapsed - .25) / (rest - .25));
      }
      const to = act.tell.to;
      st.hookTarget = to ? Object.assign(this.aim, to) : Object.assign(this.aim, { x: s.hero.x, y: s.hero.y + 1.2, z: s.hero.z });
      face = !act.tell.struck ? FACES.wind : act.t < 0.3 ? FACES.blow : FACES.spent;
    }
    if (hit && !act && !lying) face = FACES.hurt;
    st.face = face;
    hero.update(Math.min(0.1, this.due), st);
    if (f.maskCracked) this.mask?.expose(f.pos.y, hero.group.visible);
    if (far < 16) this.shapes?.apply();
    this.due = 0;
  }
  /** once a frame, for somebody killed whom the fight has let go; false when he is gone */
  lie(dt: number): boolean {
    const { st, hero } = this;
    this.lain += dt;
    if (this.lain > LIES + GOES) return false;
    st.mode = 'down'; st.down = { t: this.fell + this.lain, way: this.way }; st.blow = null; st.action = null; st.face = FACES.dead; st.armed = false; st.lookAt = null; st.vel.x = st.vel.y = st.vel.z = 0;
    hero.lit.setRGB(0, 0, 0); hero.neon.value = OUT;
    hero.fade(Math.max(0, Math.min(1, (this.lain - LIES) / GOES)));
    hero.update(dt, st);
    return true;
  }
}

export class FoeBodies {
  /** all of them are made, and have been drawn once: nothing of theirs is left to build */
  there = false;
  /** Only the bodies the title actually waits for, excluding LATER. */
  private required = 0;
  get prepared(): number { return this.required ? Math.min(1, this.all.length / this.required) : Number(this.there); }
  /** ms the slowest of them held a frame while it was put together; ms from the first asked for to the last drawn; and the bytes they hold on the graphics card, points and pictures */
  slowest = 0; took = 0; bytes = 0;
  /** the same once those made later (LATER) are there too: ms from the first asked for, and when */
  tookAll = 0; everybody: Promise<void> = Promise.resolve();
  private readonly all: FoeBody[] = [];
  private readonly lend = new Lending<Foe, FoeBody>(() => this.all);
  private readonly hands = { give: (b: FoeBody, f: Foe): void => b.give(f), free: (b: FoeBody): void => b.free(), lie: (b: FoeBody): void => { b.lain = 0; } };
  private readonly seen = (p: Vec): boolean => this.inSight(p);
  private readonly shade: Shadows;
  private readonly m = new THREE.Matrix4();
  private readonly frustum = new THREE.Frustum();
  private readonly ball = new THREE.Sphere();
  private readonly s: Shown = { now: 0, flash: 0, flashColor: new THREE.Color(1, 1, 1), flashStrength: 0.9, hero: { x: 0, y: 0, z: 0 }, eye: { x: 0, y: 0, z: 0 }, frame: 0, seen: true };
  private readonly ordered = new Map<GangKind, number>();
  private fitting: Promise<unknown> = Promise.resolve();
  readonly ready: Promise<void>;

  /** `shared`: the street's shaders, if there is a street: then a foe's body needs none of its own */
  constructor(private readonly scene: THREE.Scene, private readonly camera: THREE.Camera, private readonly tier: 'phone' | 'desktop', private readonly shared: Shared = new Shared(), private readonly nearby = false) {
    // a soft shade under each, as the street's people have: a phone gives them no other shadow
    const most = Object.values(POOL).reduce((a, b) => a + b, 0);
    this.shade = new Shadows(3 * most, null);
    this.shade.name = 'foe shade';
    if (tier === 'phone') this.shade.layers.set(LAYER_SMALL);
    scene.add(this.shade);
    this.there = nearby;
    this.ready = nearby ? Promise.resolve() : this.make();
  }

  private prepare(foes: readonly Foe[], hero: Vec, eye: Vec): void {
    const count = new Map<GangKind, number>();
    for (const foe of foes) {
      if (!foe.alive || foe.staged || !this.has(foe.kind.id)) continue;
      if (!foe.awake && !foe.yielded) {
        const d = Math.hypot(foe.pos.x - hero.x, foe.pos.y - hero.y, foe.pos.z - hero.z);
        // A nearby fighter can round the corner before a new body finishes.
        // The longer look-ahead is for fighters the lens can actually see.
        if (d > 16 && (d > 64 || !this.inSight(foe.pos) || !foe.fight.clear(eye, foe.chest, .15))) continue;
      }
      const kind = foe.kind.id as GangKind;
      count.set(kind, Math.min(POOL[kind], (count.get(kind) ?? 0) + 1));
    }
    for (const [kind, need] of count) {
      const ordered = this.ordered.get(kind) ?? 0;
      if (need <= ordered) continue;
      this.ordered.set(kind, need);
      for (let i = ordered; i < need; i++) {
        const { role, o } = foeOrder(this.tier, kind, i);
        const made = tailoring().make(o);
        this.fitting = this.fitting.then(async () => {
          const m = await made;
          await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
          this.all.push(this.build(kind, role, o, m, false));
        });
      }
    }
  }

  /** Puts each together in a frame of its own, as their heads and faces come from the street's worker. */
  private async make(): Promise<void> {
    const from = performance.now(), jobs: Promise<void>[] = [], frame = (): Promise<void> => new Promise((go) => requestAnimationFrame(() => go()));
    let turn: Promise<unknown> = Promise.resolve(), first = 0;
    for (const { kind, role, o, done } of gang(this.tier)) {
      const built = turn.then(async () => { const m = await done; await frame(); return this.build(kind, role, o, m); });
      turn = built;
      // drawn a few times where nobody sees it (under the ground: nothing of a body is culled), so that its buffers are there.
      // The next is built meanwhile: a first look round has few frames, and long ones
      jobs.push(built.then(async (b) => { for (let n = 0; n < 3; n++) await frame(); b.hero.group.visible = false; b.hero.group.position.y = 0; this.all.push(b); }));
      // (GANG has those of LATER last: the last of the others is who the title waits for)
      if (!LATER.includes(kind)) first = jobs.length;
    }
    this.everybody = Promise.all(jobs).then(() => { this.tookAll = performance.now() - from; });
    this.required = first;
    await Promise.all(jobs.slice(0, first));
    this.took = performance.now() - from;
    this.there = true;
  }
  private build(kind: GangKind, role: GangRole, o: Order, m: Made, warm = true): FoeBody {
    const from = performance.now(), face = new THREE.Texture(m.face as unknown as HTMLImageElement);
    face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 4; face.generateMipmaps = true; face.needsUpdate = !!m.face;
    const kit = new AdversaryKit(kind);
    const hero = create(role.params, role.seed, o.tier, { outfit: role.outfit, face, head: headOf(m), oneBody: true, fittings: w => kit.prepare(w) });
    this.shared.dress(hero, face);
    const b = new FoeBody(kind, hero, hero.rig.m.H + hero.rig.m.sole, kit);
    if (b.mask) {
      if (this.tier === 'phone') b.mask.group.traverse(x => x.layers.set(LAYER_SMALL));
      this.scene.add(b.mask.group);
    }
    hero.group.traverse((x) => { if (this.tier === 'phone') { x.castShadow = false; x.layers.set(LAYER_SMALL); } });
    if (this.tier === 'phone') hero.shadows = false;
    if (warm) hero.group.position.y = -400;
    hero.group.visible = warm;
    b.hero.update(1 / 60, b.st);
    this.scene.add(hero.group);
    this.slowest = Math.max(this.slowest, performance.now() - from);
    for (const x of hero.meshes as THREE.Mesh[]) { for (const a of Object.values(x.geometry.attributes)) this.bytes += (a as THREE.BufferAttribute).array.byteLength; this.bytes += x.geometry.index?.array.byteLength ?? 0; }
    const pic = m.face as unknown as { width?: number; height?: number } | null;
    this.bytes += Math.round((pic?.width ?? 0) * (pic?.height ?? 0) * 4 * 1.33);
    return b;
  }

  /** is this a kind that has bodies? (then it is a person or nothing: lend.ts) */
  has(kind: string): boolean { return kind in GANG; }
  /** whose body this foe has now, if any */
  of(f: Foe): FoeBody | null { return this.lend.of(f); }
  /** Once a frame, before the foes are drawn: where the lens and the hero are, and who has a body. */
  begin(now: number, foes: readonly Foe[], hero: Vec, eye: Vec): void {
    const s = this.s;
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse), this.camera.coordinateSystem, this.camera.reversedDepth);
    if (this.nearby) this.prepare(foes, hero, eye);
    s.now = now; s.frame++; Object.assign(s.hero, hero); Object.assign(s.eye, eye);
    this.lend.assign(foes, hero, this.seen, this.hands);
  }
  /** what a body is told as it is drawn */
  get shown(): Shown { return this.s; }
  inSight(p: Vec): boolean { return this.frustum.intersectsSphere((this.ball.center.set(p.x, p.y + 0.9, p.z), (this.ball.radius = 2.2), this.ball)); }
  /** after them: the dead, and the shades */
  end(dt: number): void {
    for (const b of this.all) if (b.lain >= 0 && !b.lie(dt)) { this.lend.drop(b); b.free(); }
    let n = 0;
    this.shade.begin();
    for (const b of this.all) {
      b.mask?.tick(dt);
      const g = b.hero.group;
      if (!g.visible || !b.st.grounded) continue;
      this.shade.setMatrixAt(n++, this.m.makeScale(g.scale.x, 1, g.scale.x).setPosition(b.st.pos.x, b.st.pos.y, b.st.pos.z));
      if (g.position.distanceToSquared(this.camera.position) < 169) n = this.shade.feet(n, b.hero);
    }
    this.shade.end(n);
  }
}
