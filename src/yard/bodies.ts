// The bodies of a fight in the yard, from what the fight says: the hero's and the foes', on their own rigs, with nothing of
// the city's in them. A body reads the fight and keeps nothing the fight does not know.
import { farForm } from '../hero/far';
import { Vector3 } from 'three/webgpu';
import type { Fight } from '../combat/fight';
import { rebound } from '../combat/impact';
import { HURT, type Reaction } from '../combat/hurt';
import type { Vec } from '../core/hook';
import { fromCar, type Pose } from '../core/rides';
import { angDiff, damp, smooth } from '../core/rng';
import { holds } from '../move/body';
import { Deck } from '../move/deck';
import { draftAt } from '../move/draft';
import { lukBlow, lukStands, turned } from '../foes/clips/luk';
import { COUNTED, tsangBlow, tsangStands } from '../foes/clips/tsang';
import { clockOf, FOE_BLOWS, FOE_CLIPS, STANDS } from '../foes/clips';
import { worn } from '../foes/clips/crew';
import { bodiesOf, thingOf, type Thing } from '../foes/clips/things';
import type { Wearer } from '../foes/looks';
import { FOES } from '../foes/data';
import { tellProgress, type Foe } from '../foes/foe';
import { BLOW } from '../hero/anim/animator';
import { MORE, phaseOf, type BlowName } from '../hero/anim/blows';
import { finisherOf, setPiece } from '../hero/anim/clips';
import { emptyHands } from '../hero/anim/pose';
import type { FacePose } from '../hero/anim/face';
import { HIM } from '../hero/him';
import { GANG, type GangKind, type GangRole } from '../hero/gang';
import { create, creating, type CreateOptions, type Hero, type Who } from '../hero/hero';
import type { Tier } from '../hero/params';
import type { FallWay, HeroActionName, HeroState, SwordSpace } from '../hero/state';
import { M } from '../metrics';
import { TIPS } from './fire';
import type { Parts } from './parts';

/** which blow of the one clip format each of the sword's moves is (hero/anim/blows.ts) */
export const SWORD: Readonly<Record<string, BlowName>> = { cut: 'cut', 'back cut': 'back', thrust: 'thrust', 'draw cut': 'cleave', launch: 'rise', 'rising cut': 'rise', 'sky cut': 'cut', counter: 'counter' };
/** those still one of the old clips, on a foe's clock (hero/state.ts) */
const OLD: Readonly<Record<string, HeroActionName>> = { 'hook reversal': 'backhand', 'lantern sweep': 'sweep', 'nine dragons': 'slam', 'sky fall': 'plunge', 'hook throw': 'shove' };
const oldClock = (u: number): number => (u < 1 ? u : u < 2 ? 1 + 0.25 * (u - 1) : 1.25 + 0.75 * (u - 2));

/** how far his body goes with a blow, by what it does to him (combat/hurt.ts) */
const TAKES: Readonly<Record<Reaction, number>> = { flinch: 0.4, stagger: 0.85, down: 1 };

/** Bones are solved once a picture, while the car may have advanced by
 *  several ticks. Carry the old plants through the full distance first. */
class Footing {
  private deck: Deck | null = null;
  private pose: Pose | null = null;
  reset(): void { this.deck = null; this.pose = null; }
  step(body: Hero, deck: Deck | null, at: Vec, k = 1): void {
    if (!deck || !deck.on(at)) return this.reset();
    const { prev, pose } = deck.ride.cars[deck.car];
    if (this.deck === deck && this.pose && this.pose !== pose) body.carried(this.pose, pose);
    this.deck = deck;
    this.pose = pose;
    // The cable cars draw at their current tick. Interpolate the player's
    // own stride, leaving the part of the movement due to the floor intact.
    if (k !== 1) {
      at.x += (pose.x - prev.x) * (1 - k);
      at.y += (pose.y - prev.y) * (1 - k);
      at.z += (pose.z - prev.z) * (1 - k);
    }
  }
}

export class HeroBody {
  readonly body: Hero;
  private readonly footing = new Footing();
  private blocked = 0;
  private readonly air = { x: 0, y: 0, z: 0 };
  readonly st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true };
  private hurt = Infinity; private from = 0; private power = 0; private wards = 0; private lain = 0;
  private readonly near = new Vector3(); private readonly far = new Vector3();
  private readonly room: SwordSpace = { left:0, right:0, front:0, overLeft:false, overRight:false, overFront:false, nx:0, nz:0, gap:Infinity };
  // The whole blade can run through a narrow post between the shoulder
  // probes while the grip and the tip each look clear. Check the carried
  // sword along its actual length after the walk and turn have blended.
  private readonly point = (palm: Vec, dir: Vec, length: number): void => {
    // Behind his shoulder a back cut can pick up the corner of a stall.
    // Ahead, the stroke follows its own contact plane and spring.
    const cut = this.fight.fighter.act;
    if (cut && (cut.pitch === undefined || cut.wall) && palm.z+dir.z*length>=0) return;
    const { facing, pos:p } = this.st, c = Math.cos(facing), s = Math.sin(facing);
    const x = c*palm.x+s*palm.z, z = c*palm.z-s*palm.x, y = p.y+palm.y;
    const { phys } = this.fight;
    let h = phys.cast(p.x+x,y,p.z+z,c*dir.x+s*dir.z,dir.y,c*dir.z-s*dir.x,length+.016);
    if (!h) return;
    let u = palm.x+dir.x*h.t, v = palm.z+dir.z*h.t;
    // A quick turn can put the uncorrected palm just inside a post.
    // The zero-distance hit has no normal. Find the near face from his ribs.
    if (h.t<.002) {
      const d = Math.hypot(x,z);
      if (d<.01) return;
      h = phys.cast(p.x,y,p.z,x/d,0,z/d,d+.002);
      if (!h || h.t<.002) return;
      u = palm.x*h.t/d; v = palm.z*h.t/d;
    }
    if (Math.abs(h.ny)>.01) return;
    const nx = s*h.nz-c*h.nx, nz = -s*h.nx-c*h.nz;
    this.room.nx = nx;
    this.room.nz = nz;
    this.room.gap = u*nx+v*nz-.017;
  };
  private recover = 0;
  private contact?: Vec;
  private readonly mark = new Vector3();
  private lag = 0;
  /** Keep the first picture of a checked cut at its sound and chip mark.
   * A 30 Hz picture can otherwise show the point a metre past that mark.
   * Lose speed on impact and recover the time in the follow-through.
   * Only this armature yields. The input and damage clocks run freely. */
  private checkedCut(t: number, wind: number, { at, rim }: { at:Vec; rim:boolean }): number {
    if (this.contact !== at) {
      this.contact = at;
      this.lag = Math.min(.045,t-wind);
    }
    const age = t - wind - this.lag;
    if (age < 1e-6) {
      const { facing, pos:p } = this.st, c = Math.cos(facing), s = Math.sin(facing);
      const x = at.x-p.x, z = at.z-p.z;
      this.room.touch = this.mark.set(x*c-z*s,at.y-p.y,x*s+z*c);
      this.room.rim = rim;
    }
    return t - (this.lag + .53*age)*(1-smooth(0,.109,age));
  }
  /** Room on either side while the sword is out, including the return
   * to rest after a draw cut. While walking, only check it if the guard
   * already found something in his way. */
  private elbowRoom(dt: number): HeroState['elbowRoom'] {
    const { st, fight } = this, a = fight.fighter.act;
    if (a) {
      // Return to guard takes longer than the move's input lockout.
      this.recover = a.weapon === 'jian' && !a.kill && !a.grab && (a.move.wide || a.move.id === 'thrust') ? .72 : 0;
    } else if (this.recover > 0) this.recover -= dt;
    if (!st.armed || !st.travelling || (!a && (st.action || st.clip))) return;
    const room = this.room;
    const carries = a ? this.recover>0 && a.move.wide : !fight.fighting;
    room.edge = carries && st.grounded && !st.blow && !st.load && !st.pole ? this.point : undefined;
    room.lifted = !a && !!st.guardRoom;
    room.overLeft = room.overRight = room.overFront = false;
    room.gap = Infinity;
    room.shin = undefined;
    if (this.recover<=0 && !st.guardRoom) {
      if (!room.edge) return;
      room.left = room.right = room.front = Infinity;
      return room;
    }
    const c = Math.cos(st.facing), s = Math.sin(st.facing), p = st.pos, y = p.y+.96+M.bodySkin;
    // On a slant, a box of reach in body space fits only up to the
    // corner touching the face. At a shallow angle a ray can miss the
    // wall entirely. Keep the actual plane to check the long point.
    const face = (h: { t:number; nx:number; nz:number }, front: boolean) => {
      const nx = s*h.nz-c*h.nx, nz = -s*h.nx-c*h.nz;
      const across = Math.abs(nx), along = Math.abs(nz);
      const d = h.t*(front ? along : across), slope = Math.min(across,along);
      if (slope>.025 && slope<.38 && d<room.gap) {
        room.gap = d-.014; room.nx = nx; room.nz = nz;
      }
      return d/Math.max(.01,across+along);
    };
    const side = (k: number) => {
      const h = fight.phys.cast(p.x,y,p.z,c*k,0,-s*k,1.74);
      if (!h || h.t < .1) return Infinity;
      room[k===1 ? 'overLeft' : 'overRight'] = !fight.phys.cast(p.x,y+.22,p.z,c*k,0,-s*k,h.t+.04);
      const follow = a?.move.wide && (a.move.id === 'back cut' ? -1 : 1) === k;
      const t = a && follow ? a.t - a.move.wind : -1;
      // The blade reaches the face on the first few pictures of contact.
      // The harder it rings, the farther it kicks back towards his centre.
      const spring = t < 0 ? .061 : .009 + smooth(.028,.109,t) *
        (.036 + .135*rebound[h.floor ?? 'stone'])*Math.exp(-6*Math.max(0,t-.12));
      return Math.max(.213,face(h,false)-Math.min(spring,.01+.36*Math.max(0,h.t-.35)));
    };
    room.left = side(1);
    room.right = side(-1);
    const h = fight.phys.cast(p.x,y,p.z,s,0,c,2.14);
    room.front = h && h.t>.1 ? Math.max(.213,face(h,true)-.011) : Infinity;
    if (h) room.overFront = !fight.phys.cast(p.x,y+.22,p.z,s,0,c,h.t+.04);
    // Fruit boxes and the lower rails can stop him below his hands.
    // Only look on an approach or cut already flagged above. A
    // walkable tread or pitched roof mustn't shorten the stride.
    if (st.grounded && room.front>.39) {
      const low = fight.phys.cast(p.x,p.y+M.stepHeight+M.bodySkin+.032,p.z,s,0,c,Math.min(.89,room.front));
      if (low && low.t>.1 && Math.abs(low.ny)<.1) {
        const along = Math.abs(s*low.nx+c*low.nz);
        const across = Math.abs(c*low.nx-s*low.nz);
        room.shin = Math.max(.213,low.t*along/(along+across)-.011);
      }
    }
    return room.edge || room.shin || room.front !== Infinity || room.left !== Infinity || room.right !== Infinity ? room : undefined;
  }
  /** Bring the blade inside before it reaches a wall or a counter.
   * Probe at knuckle height on the right and allow part of the stride
   * ahead of him for lifting. A short release keeps pillars from making
   * the arm pump. The guard only affects the carried weapon. */
  private guardRoom(dt: number): number {
    const { st, fight } = this;
    if (!st.travelling || !st.armed || !st.grounded || st.action || st.clip || st.blow ||
      st.load || st.pole || fight.fighting) return 0;
    const c = Math.cos(st.facing), s = Math.sin(st.facing);
    const ahead = Math.max(0,s*st.vel.x+c*st.vel.z);
    const reach = 1.15 + .36*ahead;
    const d = fight.phys.sweepBall(.172,st.pos.x-.23*c,st.pos.y+.625,st.pos.z+.23*s,
      .96*s-.28*c,0,.96*c+.28*s,reach);
    const want = 1-smooth(.85+.1*ahead,reach,d);
    const from = st.guardRoom ?? want;
    const close = want>from ? Math.min(want,from+dt*5.2) : damp(from,want,5,dt);
    return close<.002 ? 0 : close;
  }
  /** the outer half of the blade in the world, while it cuts; else null */
  edge(): [Vector3, Vector3] | null {
    const a = this.fight.fighter.act;
    if (!a || a.kill || a.grab || a.t < a.move.wind * 0.72 || a.t > a.move.wind + a.move.active + 0.05) return null;
    const grip = this.body.sockets.gripR;
    grip.updateWorldMatrix(true, false);
    return [this.near.set(0, 0.42, 0).applyMatrix4(grip.matrixWorld), this.far.set(0, 0.825, 0).applyMatrix4(grip.matrixWorld)];
  }
  /** `parts`: his head and face, made beforehand (parts.ts) */
  constructor(private readonly fight: Fight, tier: Tier = 'hero', parts?: Parts) {
    this.body = create(HIM.params, HIM.seed, tier, { outfit: HIM.outfit, ...parts });
    fight.on((e) => {
      if (e.type !== 'hurt' && e.type !== 'scathed') return;
      const me = fight.hero.pos, p = e.type === 'hurt' ? e.tell.foe.pos : { x: me.x - e.dx, z: me.z - e.dz }, far = Math.hypot(p.x - me.x, p.z - me.z);
      // (what hurts him from right under his feet comes from in front)
      this.hurt = 0; this.power = TAKES[e.how]; this.from = far > 0.05 ? Math.atan2(p.x - me.x, p.z - me.z) : fight.hero.facing;
    });
  }
  draw(dt: number, feet: Vec, deck: Deck | null = null, k = 1, bearing?: number): void {
    const { st, fight } = this, { hero: h, fighter } = fight, a = fighter.act;
    this.hurt += dt; this.wards = fighter.parrying > 0 ? this.wards + dt : 0; this.lain = fighter.down ? this.lain + dt : 0;
    // The controller keeps some speed into a wall to permit a sliding
    // turn. Give him time for a last step, then let the boots stand.
    // A deck carries him in its own frame, already handled by Footing.
    if (dt > 0) this.blocked = !deck && !a && h.grounded && h.st === 'move'
      && Math.hypot(feet.x-st.pos.x, feet.z-st.pos.z) < dt*.1 ? this.blocked + dt : 0;
    st.pos.x = feet.x; st.pos.y = feet.y - M.bodySkin; st.pos.z = feet.z; // (a body rides its skin's width over the floor; its soles do not)
    this.footing.step(this.body, h.grounded ? deck : null, st.pos, k);
    const wet = h.grounded ? (h as { wade?: number }).wade ?? 1 : 1; // (in water he strides as far as he gets; only move/climber.ts knows water)
    st.facing = bearing ?? h.facing; st.vel.x = h.vel.x * wet; st.vel.y = h.vel.y; st.vel.z = h.vel.z * wet; st.grounded = h.grounded; st.sprinting = h.sprinting; st.hookTarget = h.zip?.a ?? h.hook ?? null;
    if (this.blocked >= .07) st.vel.x = st.vel.z = 0;
    st.wind = h.st === 'glide' || h.st === 'dive' ? draftAt(feet, h.place.rising(feet), this.air) : null;
    // beaten he sinks to a knee and stays down; floored by a blow he lies the way it threw him, and is up again when his time on the ground ends
    const floored = fighter.down ? null : fighter.floored;
    st.mode = fighter.down || floored ? 'down' : h.st; st.down = fighter.down ? { t: this.lain, up: Infinity, knee: true } : floored ? { t: floored.t, up: HURT.down - HURT.rise, way: floored.way } : null;
    st.travelling = !fighter.down && !floored && h.st === 'move'; st.load = h.pose;
    st.action = null; st.clip = null;
    // Reach the last few centimetres with one foot. A free jump gains
    // speed over that distance. This changes only the pose.
    st.floorIn = undefined;
    if ((st.travelling || h.st === 'glide') && !h.grounded && h.vel.y < -.65) {
      const length = st.travelling ? Math.min(3,.65 - .16*h.vel.y) : 1.12;
      const floor = fight.phys.cast(st.pos.x,st.pos.y+.08,st.pos.z,0,-1,0,length);
      if (floor && floor.ny>.65) {
        const y = Math.max(0,floor.t-.08), v = -h.vel.y;
        st.floorIn = st.travelling ? 2*y / (Math.sqrt(v*v + 2*M.gravityDown*y)+v) : y/v;
      }
    }
    this.room.touch = undefined;
    if (a?.kill) { const name = finisherOf(a.kill.id).hero; st.action = { name, t: setPiece(name, a.t, a.move.wind, a.move.end) }; }
    else if (a) {
      const t = a.wall ? this.checkedCut(a.t,a.move.wind,a.wall) : a.t;
      const u = phaseOf(t, a.move.wind, a.move.active, a.move.end, a.late), old = OLD[a.move.id];
      if (old) st.action = { name: old, t: oldClock(u) }; else st.clip = { name: SWORD[a.move.id] ?? (a.move.id in MORE ? a.move.id : 'cut'), u };
    }
    else if (fighter.parrying > 0) st.action = { name: 'parry', t: Math.min(0.28, this.wards) };
    else if (h.zip && h.zip.t < M.grappleWindup) st.action = { name: 'hookFire', t: h.zip.t };
    st.blow = this.hurt < BLOW.dur ? { from: this.from, t: this.hurt, power: this.power } : null;
    holds(st, h);
    // A drawn blade used to pin the right arm at his side through the
    // entire climb. Keep his choice of weapon for the return to his feet.
    const armed = st.armed;
    if (st.wall || st.lip) st.armed = false;
    st.guardRoom = this.guardRoom(dt);
    st.elbowRoom = this.elbowRoom(dt);
    this.body.update(dt, st);
    st.armed = armed;
  }
}

/** which clip a foe's blow is; what is not here is a chop, a shot or a shove (as combat/bodies.ts has them) */
const CLIP: Readonly<Record<string, HeroActionName>> = { chop: 'chop', run_chop: 'chop', toll: 'aim', whip: 'club', shove: 'shove', whistle: 'whistle', hook: 'haymaker', backhand: 'backhand', slam: 'slam', slash: 'sweep', lunge: 'thrust', drop: 'plunge', burst: 'aim', butt: 'club' };
/** where the hero's blows come from and land: round from his right (1) or left (-1), and how high */
const CUTS: Readonly<Record<string, { side: number; high: number }>> = { cut: { side: 0.9, high: 0.6 }, 'back cut': { side: -0.9, high: 0.3 }, thrust: { side: 0, high: 0.4 }, 'draw cut': { side: 0.7, high: 0.4 }, counter: { side: -0.9, high: 0.7 } };
const FACES = {
  wind: { browDown: 0.9, squint: 0.4, upper: 0.5, jaw: 0.2 }, blow: { browDown: 1, jaw: 0.7, wide: 0.6, upper: 0.6, lower: 0.5 }, hurt: { shut: 0.8, browSad: 0.7, jaw: 0.5, wide: 0.5 }, dead: { shut: 1, jaw: 0.35 }, fight: { browDown: 0.55, squint: 0.2 },
} satisfies Record<string, FacePose>;

/** The old clips swing just after their wind-up is over (1 to about 1.1 of their clock). So the swing begins this long before the blow (s), and the blow lands as it arrives. */
const SWING = 0.1;
/** a foe's clip while his blow is on its way: `gone` of it (0 to 1), `left` seconds to go */
const coming = (gone: number, left: number, all: number): number => (left < SWING ? 1.08 - 0.08 * (left / SWING) : Math.min(1, (gone * all) / Math.max(0.05, all - SWING)));

Object.assign(MORE, FOE_BLOWS); const _end = new Vector3();

/** the last of his time on the floor (FOES.down) in which he is seen to get up (s) */
const GETS_UP = 0.95;
/** and up from the edge of a roof, off his line */
const EDGE = 0.95;
/** the way somebody goes down: as he flies, or as the last blow pushed him, seen from himself */
function wayOf(f: Foe): FallWay {
  const v = Math.hypot(f.vel.x, f.vel.z) > 0.4 ? f.vel : f.struck; if (!v) return 'back';
  const s = Math.sin(f.facing), c = Math.cos(f.facing), l = Math.hypot(v.x, v.z) || 1, left = (v.x * c - v.z * s) / l, on = (v.x * s + v.z * c) / l;
  return on > 0.55 ? 'front' : Math.abs(left) > 0.7 ? (left > 0 ? 'left' : 'right') : 'back';
}
const ownOf = (kind: string, look?: string) => (kind in FOE_CLIPS ? bodiesOf(kind, look) : null);
/** the clothes of his gang, if they are not his kind's (foes/looks) */
export const lookIn = (f: Pick<Foe, 'kind'>): string | undefined => (f.kind as { look?: string }).look;
/** who the n-th man of a kind is: what partsOf() (parts.ts) is asked for before his body is made */
export const roleOf = (kind: string, n: number, look?: string): GangRole & Pick<CreateOptions, 'fittings'> => { const roles: readonly (GangRole & Pick<CreateOptions, 'fittings'>)[] = ownOf(kind, look)?.roles ?? GANG[kind as GangKind] ?? GANG.cleaver_boy; return roles[n % roles.length]; };
/** what create() is asked for */
function asked(foe: Foe, tier: Tier, who?: GangRole & Pick<CreateOptions, 'fittings'> & { holds?: boolean }, parts?: Parts): Who {
  const look = lookIn(foe), role = roleOf(foe.kind.id, foe.id, look), { params, seed, outfit, fittings } = who ?? role;
  return [params, seed, tier, { outfit: { ...outfit, held: ownOf(foe.kind.id, look)?.bare ? null : who?.holds ? who.outfit.held : role.outfit.held }, fittings, ...parts }];
}
export class FoeBody {
  /** The same in pieces, for somebody who is only needed in a moment: `new Slowly(FoeBody.making(foe, 'npc', role, parts))` (core/breath.ts) */
  static *making(foe: Foe, tier: Tier = 'npc', who?: GangRole & Pick<CreateOptions, 'fittings'> & { holds?: boolean }, parts?: Parts): Generator<undefined, FoeBody> { const body = yield* creating(...asked(foe, tier, who, parts)); yield; return new FoeBody(foe, tier, who, parts, body); }
  readonly body: Hero;
  readonly st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true };
  private readonly footing = new Footing();
  /** which way he goes down, and how far over he is already as he lands (s) */
  private way: FallWay = 'back'; private tipped = 0; private flew = false; private fell = false; private wasY = 0; /** cut down and not thrown: his knees go first */ private sinks = false; /** s he has lain there, beaten and awake */ private lain = 0; /** he was up on something a moment ago: the last bit down is still its doing */ private rode = false; /** s he has stood where he is */ private stood = 0; /** s since he had his chest over the edge again */ private edge = Infinity;
  private last: Foe['struck'] = null; /** when he was last hit at all, taken or caught */ private touched = -Infinity; private readonly blow = { from: 0, t: 9, power: 1, high: 0, caught: false };
  /** `who`: he was somebody before he fought, and keeps that body and those clothes. What he holds and how he stands are his kind's; `holds`: what
   *  he holds is his own as well */
  constructor(public foe: Foe, tier: Tier = 'npc', who?: GangRole & Pick<CreateOptions, 'fittings'> & { holds?: boolean }, parts?: Parts, /** made already, by making() */ body?: Hero) {
    const look = lookIn(foe), own = ownOf(foe.kind.id, look), role = roleOf(foe.kind.id, foe.id, look);
    this.body = body ?? create(...asked(foe, tier, who, parts));
    this.st.carry = this.body.anim.carry ?? undefined;
    worn(who ?? role, this.body); farForm(this.body);
    this.thing = own?.bare ? thingOf(foe.kind.id, this.body, look) : null; this.mien = (role as Wearer).feels ?? null;
  }
  /** the next man in the same body: of the same kind, somewhere else, and with nothing of what was done to the last one (foes/m1.ts makes its bodies beforehand) */
  /** his own face, if his look has one */ private readonly mien: FacePose | null;
  /** the blow he was last seen at, when, and how often running he has struck it */ private acted: Foe['act'] = null; private actedAt = -9; private turns = 0;
  /** how far he is drawn turned into his run (radians) */ private into = 0;
  takes(foe: Foe): this { this.footing.reset(); this.foe = foe; this.last = foe.struck; this.touched = foe.hurtAt; this.lit = 0; this.blow.t = 9; this.kneels = 0; this.st.leads = undefined; return this; }
  private readonly life = { phase: 0, heat: 0 };
  /** what one of the newer kinds holds */
  readonly thing: Thing | null;
  /** struck: he is lit for three pictures */
  private lit = 0;
  private after = ''; private kneels = 0;
  /** Luk (foes/bosses/luk.ts, clips/luk.ts): how he stands goes by his part, his shoulder and his breath, and his knees by his mind */
  private luk(f: Foe, st: HeroState, dt: number): void {
    const { look, part = 1, shift = 0 } = f.mind as unknown as { look: { stance?: string; side?: number; k?: number }; part?: number; shift?: number }, side = look.side ?? 1, a = f.act?.a.id;
    if (a) this.after = a;
    st.dips = look.k ?? 0;
    if (look.stance === 'knee') { this.kneels += dt; st.mode = 'down'; st.grounded = true; st.armed = false; st.stance = st.clip = st.action = st.life = st.lookAt = null; st.down = { t: Math.min(1, this.kneels), knee: true }; return; }
    if (st.mode !== 'move') return;
    if (!st.action) { st.stance = lukStands({ stance: look.stance ?? 'cans', side, part, after: this.after }); this.life.heat = look.stance === 'spent' ? 0.1 : 0.5; st.life = this.life; }
    const clip = a && st.clip === null ? lukBlow(a, side) : null, act = f.act;
    if (clip && act) {
      const wind = act.tell.strikeAt - act.tell.t0, told = !act.tell.struck, u = clockOf(told ? Math.min(wind - 1e-3, f.fight.time - act.tell.t0) : wind + Math.max(0, act.t), wind, act.a.recover);
      st.action = null; st.clip = { name: clip as never, u }; st.facing = f.facing + turned(clip, u);
    } else if (look.stance === 'shift') { const u = 3 * (1 - shift / 0.9); st.clip = { name: 'luk_shift' as never, u: side > 0 ? 3 - u : u }; }
  }
  /** Tsang (foes/bosses/tsang.ts, clips/tsang.ts): the left foot ahead, his breath, and the count */
  private tsang(f: Foe, st: HeroState): void {
    const { look, down = 0 } = f.mind as unknown as { look: { stance?: string }; down?: number }, act = f.act, clip = act ? tsangBlow(act.a.id) : null; st.leads = true;
    if (down > 0) { st.mode = 'down'; st.grounded = true; st.armed = false; st.stance = st.clip = st.action = st.life = null; st.down = { t: COUNTED.of - down, up: COUNTED.of - COUNTED.gets, gets: COUNTED.gets, way: 'back' }; return; }
    if (st.mode !== 'move') return;
    if (!st.action) { st.stance = tsangStands(look.stance) as never; this.life.heat = look.stance === 'guard' ? 0.8 : 0.1; st.life = this.life; }
    if (clip && act && st.clip === null) { const wind = act.tell.strikeAt - act.tell.t0; st.action = null; st.clip = { name: clip as never, u: clockOf(!act.tell.struck ? Math.min(wind - 1e-3, f.fight.time - act.tell.t0) : wind + Math.max(0, act.t), wind, act.a.recover) }; }
  }
  draw(dt: number, hero: Vec, move: string): void {
    this.lit = this.foe.struck !== this.last ? 3 : this.lit - 1;
    this.body.lit.setScalar(this.lit > 0 ? 0.012 : 0);
    const { foe: f, st, blow: b } = this, { act } = f, dead = f.st === 'dead', thrown = f.st === 'air', lying = f.st === 'down' || f.st === 'fallen' || dead;
    if (f.struck !== this.last) {
      this.last = f.struck; this.touched = f.hurtAt; b.caught = false;
      if (f.struck) { const c = CUTS[move || (f.fight.fighter.act?.move.id ?? '')] ?? { side: 0, high: 0.2 }, { x, z, hard } = f.struck; b.from = Math.atan2(-x - c.side * z, -z + c.side * x); b.t = 0; b.high = c.high; b.power = hard ? 1.15 : 0.8; }
    } else if (f.hurtAt > this.touched) {
      // (caught on the stick or the shield: no light and no wound, but it was a blow, and he feels it in his arms)
      this.touched = f.hurtAt; if (f.awake && !act) { b.from = Math.atan2(hero.x - f.pos.x, hero.z - f.pos.z); b.t = 0; b.high = 0.15; b.power = 0.55; b.caught = true; }
    } else b.t += dt;
    const hit = b.t < BLOW.dur && !lying && !thrown, busy = lying || hit || thrown || f.st === 'attack' || f.st === 'stagger' || f.st === 'broken', fin = f.fight.fighter.act?.kill === f ? f.fight.fighter.act : null;
    st.pos.x = f.pos.x; st.pos.y = f.pos.y - M.bodySkin; st.pos.z = f.pos.z; st.facing = f.facing;
    this.footing.step(this.body, f.grounded && !f.line?.held && f.nav instanceof Deck ? f.nav : null, st.pos);
    // (stepping in to strike he strides; else what is done to him moves him, not his legs)
    const steps = f.st === 'attack' && Math.hypot(f.vel.x, f.vel.z) > 0.5, still = busy && !steps;
    const wet = f.grounded ? f.wade : 1;
    // (he falls the way he was sent: onto his face from a blow in the back, over one side from one that came round)
    const falls = thrown || lying; if (falls && !this.fell) { this.way = wayOf(f); this.sinks = dead && f.grounded && !f.struck?.hard; } this.fell = falls;
    if (lying && this.flew) this.tipped = 0.2; else if (!lying) this.tipped = 0; this.flew = thrown;
    const flies = thrown && !f.line?.held;
    st.vel.x = still && !flies ? 0 : f.vel.x * wet; st.vel.z = still && !flies ? 0 : f.vel.z * wet; st.vel.y = f.grounded ? 0 : f.vel.y; st.grounded = (f.grounded && !thrown) || lying;
    const line = f.line?.held ? f.line : null, grip = line?.guide ?? line?.at;
    st.rope = grip && line ? { x: grip.x, y: grip.y, z: grip.z, up: f.pos.y - this.wasY > 1.2 * dt, wall: line.wall(f.pos) } : null; this.wasY = f.pos.y;
    st.mode = (lying && !fin) || thrown ? 'down' : 'move';
    st.down = thrown ? { t: 0, way: this.way } : lying && !fin ? { t: f.stT + this.tipped, up: f.st === 'down' ? FOES.down - GETS_UP + this.tipped : undefined, gets: GETS_UP, way: this.way, lies: dead ? f.id % 3 : 0, crumples: dead && this.sinks } : null;
    // (over the edge he comes on hands and knees, and gets up from them, whatever his line does with him meanwhile)
    if (grip && !line?.guide && f.pos.y > grip.y - 0.05) { if (this.edge > 9) this.edge = 0; } else if (line || dead || f.st === 'attack') this.edge = Infinity;
    const crawls = (this.edge += dt) < EDGE && !fin; if (crawls) { st.rope = null; st.mode = 'down'; st.grounded = true; st.vel.x = st.vel.y = st.vel.z = 0; st.down = { t: 1 + this.edge, up: 1 - EDGE * 0.3, gets: EDGE * 1.3, way: 'front' }; }
    const own = FOE_CLIPS[f.kind.id];
    const as = f.mind?.look?.stance ?? '', flat = own?.lies !== undefined && as === own.lies; const rides = !!own?.perched?.includes(as); st.carried = (rides || this.rode) && !thrown && !lying; this.rode = rides; if (st.carried) st.grounded = true;
    // (beaten and awake: on his back, for as long as there is something to be said)
    this.lain = flat ? this.lain + dt : 0; if (flat) { st.mode = 'down'; st.grounded = true; st.down = { t: this.lain, way: 'back', gets: GETS_UP, lies: 1 }; }
    const away = Math.hypot(hero.x - f.pos.x, hero.z - f.pos.z);
    // (a kind that takes no turns waits too, when somebody stands in his way)
    this.stood = f.st === 'fight' && !act && Math.hypot(f.vel.x, f.vel.z) < 0.4 ? this.stood + dt : 0; const waits = as === 'wait' ? away > 3 : as !== 'guard' && this.stood > 0.5 && away > 2.6;
    // (who has not seen anybody yet has nothing to be on guard against)
    const stands = own ?? STANDS[f.kind.id], calm = !f.awake || (waits && as === 'wait'), easy = calm ? stands?.calm ?? stands?.waits : waits ? stands?.waits : null;
    st.stance = stands && (f.awake || f.st === 'idle') && !f.broken ? ((f.mind?.look?.k ?? 0) > 0 && own?.heavy?.[as]) || own?.stances?.[as] || (easy ? easy[f.id % easy.length] : stands.rest) : null; this.life.phase = f.id * 2.37; this.life.heat = calm ? 0.15 : 0.8; st.life = st.stance ? this.life : null;
    // His fighting stance would otherwise cross both arms over his
    // chest in mid-air and straighten his knees on the impact frame.
    st.landsIn = busy ? undefined : f.mind?.look?.landsIn;
    if (st.landsIn !== undefined && st.landsIn > -.18) st.stance = st.life = null;
    const chain = f.mind?.look?.chain, over = line?.over;
    if (st.lip) { st.armed = true; st.lip = null; }
    if (over !== undefined && line?.guide) {
      st.armed = false;
      st.mode = 'mantle';
      st.lip = { ...line.guide, over, rail: line.guide.inset };
      // Keep his last step braced against the wall as his arms change
      // from the line to the rail. A free fall here would kick through it.
      if (over > .18) st.rope = null;
      st.down = st.stance = st.life = null;
    } else if (chain && f.nav instanceof Deck) {
      const { pose } = f.nav;
      st.armed = false;
      // Stay in a single pose while he waits, so his hands and heels
      // never blend back toward a free fall as he begins to pull.
      st.mode = 'mantle';
      st.lip = { ...fromCar(pose, chain), over: chain.over, rail: f.nav.hz - Math.abs(chain.z) };
      st.facing = pose.yaw + (chain.z > 0 ? Math.PI : 0);
      st.stance = st.life = null;
    }
    st.blow = hit ? b : null; st.action = null; st.clip = null; st.face = this.mien ?? (f.awake ? FACES.fight : null);
    st.lookAt = f.awake && !lying ? { x: hero.x, y: hero.y + 1.5, z: hero.z } : null;
    if (fin) { const k = finisherOf(f.id); st.action = { name: k.foe, t: setPiece(k.hero, fin.t, fin.move.wind, fin.move.end) }; st.face = FACES.hurt; }
    else if (crawls) st.face = FACES.wind;
    else if (lying) st.face = FACES.dead;
    else if (f.st === 'stagger') { st.action = { name: 'stagger', t: Math.min(0.999, f.stT / FOES.stagger), from: b.t < 1 ? b.from : undefined }; st.face = FACES.hurt; }
    else if (f.broken) { st.action = { name: 'broken', t: Math.min(0.88, f.stT / FOES.broken[f.rank]) }; st.face = FACES.hurt; }
    else if (act && own?.glances?.includes(act.a.id)) { const { at } = act.tell; st.lookAt = { x: at.x, y: at.y + 3, z: at.z }; }
    else if (act) {
      if (act !== this.acted) { this.turns = this.acted?.a.id === act.a.id && f.fight.time - this.actedAt < 0.8 ? this.turns + 1 : 0; this.acted = act; } this.actedAt = f.fight.time;
      const a = act.a, told = !act.tell.struck, meant = f.mind?.look?.as, clip = (this.turns % 2 && own?.again?.[a.id]) || (meant?.startsWith(a.id) && own?.blows[meant]) || own?.blows[a.id], wind = act.tell.strikeAt - act.tell.t0;
      if (clip) st.clip = { name: clip, u: clockOf(told ? Math.min(wind - 1e-3, f.fight.time - act.tell.t0) : wind + Math.max(0, act.t), wind, a.recover) };
      else st.action = { name: CLIP[a.id] ?? (a.strike === 'shot' ? 'aim' : 'shove'), t: told ? coming(tellProgress(act.tell, f.fight.time), act.tell.strikeAt - f.fight.time, act.tell.strikeAt - act.tell.t0) : act.t < 0.17 ? 1.08 + Math.max(0, act.t) : 1.25 + Math.min(0.999, (act.t - 0.17) / Math.max(0.1, a.recover - 0.15)) * 0.75 };
      st.hookTarget = act.tell.to ?? { x: hero.x, y: hero.y + 1.2, z: hero.z };
      st.face = told ? FACES.wind : FACES.blow;
    }
    // (whoever runs in his blow is drawn turned the way he runs, and squares up to him for the last of it; what the rules know of his facing stays)
    const left = act && !act.tell.struck ? act.tell.strikeAt - f.fight.time : 0, runs = st.clip && left > 0 && Math.hypot(f.vel.x, f.vel.z) > 2 && FOE_BLOWS[st.clip.name]?.runs;
    const into = runs ? Math.max(-1.45, Math.min(1.45, angDiff(f.facing, Math.atan2(f.vel.x, f.vel.z)))) * Math.min(1, Math.max(0, left - 0.1) / 0.2) : 0; this.into += (into - this.into) * Math.min(1, dt * 16); if (Math.abs(this.into) > 0.01) st.facing += this.into;
    if ((f.kind.id as string) === 'luk') this.luk(f, st, dt); else if ((f.kind.id as string) === 'tsang') this.tsang(f, st);
    emptyHands(this.body, true); this.body.update(dt, st);
    if (this.thing?.follow) { this.body.group.updateMatrixWorld(true); this.thing.follow(st.clip?.u ?? 0); }
    // (what his mind shows and his hands hold: the hook man's red rag, up before he throws)
    // (where his lance or his long gun ends: the flame and the red line begin there)
    if (this.thing?.end) { const { gripR } = this.body.sockets, at = TIPS.get(f) ?? { x: 0, y: 0, z: 0 }; gripR.updateWorldMatrix(true, false); _end.set(0, this.thing.end, 0).applyMatrix4(gripR.matrixWorld); at.x = _end.x; at.y = _end.y; at.z = _end.z; TIPS.set(f, at); }
    if (this.thing?.shows) { this.body.group.updateMatrixWorld(true); this.thing.shows(f.mind?.look, dt); }
  }
}
