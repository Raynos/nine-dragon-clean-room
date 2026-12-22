// What the Courier's body does, from what the hero and the fight are doing: the swing's own clock drives the sword arm,
// so a hit-stop holds the body too, and in a cutscene the head, hands and face are the scene's.
import type { Mover } from '../actors/mover';
import { footfall, tread } from './treads';
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import type { CarriageSeat } from '../chapter/carriage';
import { floor } from '../chapter/passengers';
import { angDiff } from '../core/rng';
import { BLOW } from '../hero/anim/animator';
import { phaseOf, type BlowName } from '../hero/anim/blows';
import { ACTIONS, finisherOf, setPiece } from '../hero/anim/clips';
import type { Hero } from '../hero/hero';
import { Rack } from '../hero/weapons/rack';
import type { FacePose } from '../hero/anim/face';
import type { HeroActionName, HeroState } from '../hero/state';
import { M } from '../metrics';
import { speakingFace } from '../scene/bodies';
import type { ActorPose } from '../scene/score';
import { drawn, type Ride, type Rides } from '../core/rides';

/** let up after a beating, he is on his feet in this (s; hero/anim/animator.ts, KNEE.rise) */
const RISES = 1.2;
/** the blade stays out this long after a fight (s) */
const OUT = 4;
/** which of the body's blows a move is (hero/anim/blows.ts) */
const BLOW_OF: Record<string, BlowName> = {
  cut: 'cut', 'back cut': 'back', thrust: 'thrust', 'draw cut': 'cut', left: 'cut', right: 'back', 'left again': 'cut', scissor: 'thrust', 'slip cut': 'thrust',
  'rising cut': 'back', launch: 'back', 'sky cut': 'cut',
};
/** and those that are still one of the old clips, on a foe's clock (hero/state.ts) */
const OLD: Record<string, HeroActionName> = { 'hook reversal': 'backhand', 'lantern sweep': 'sweep', 'nine dragons': 'slam', 'sky fall': 'plunge', 'hook throw': 'shove' };
const oldClock = (u: number): number => u < 1 ? u : u < 2 ? 1 + 0.25 * (u - 1) : 1.25 + 0.75 * (u - 2);

/** The talk on the screen, for the Courier's body: where the eyes of whoever he talks with are, and whether the line now is his own. */
export interface Talking { eyes: Vec; mine: boolean }
/** what a state says when nothing asks for more: left out, the body would keep the last scene's or the last talk's */
const PLAIN = { lookAt: null, gaze: null, face: null, talk: 0, speak: 0, listen: 0 } as const;

export class CourierBody {
  private readonly tread = Object.assign(
    (x: number, z: number) => tread(this.hero.place.phys, x, z, this.hero.pos.y), { plant: footfall }
  );
  private readonly rack: Rack;
  private since = Infinity;
  private hurt = Infinity;
  /** where the blow that hurt him came from (rad, as `facing`); and how long he has held a parry */
  private from = 0; private wards = 0;
  /** beaten: for how long, and when he was let up again (s; -1: he is not, and was not) */
  private lain = -1; private up = Infinity;
  /** the car they were drawn in last, and where it was */
  private car: { r: Ride; i: number; x: number; y: number; z: number; yaw: number; on?: ActorPose['on'] } | null = null;
  constructor(
    readonly body: Hero, private readonly hero: Mover, private readonly fight: Fight, private readonly rides: Rides, /** something overhead */ private readonly over: () => Vec | null,
    /** the talk on the screen, if there is one */ private readonly talking: () => Talking | null = () => null,
    /** his mouth on his own line: fills the face's shapes, gives how loud (audio/voices/teller.ts, mouth) */ private readonly mouth: (face: FacePose) => number = () => 0,
  ) {
    this.rack = new Rack(body);
    fight.on((e) => { if (e.type === 'hurt') { this.hurt = 0; const p = e.tell.foe.pos, at = fight.hero.pos; this.from = Math.atan2(p.x - at.x, p.z - at.z); } });
  }
  /** stands to be looked at, turned this way (game/portrait.ts) */
  posed: number | null = null;
  private weatherTime = 0;
  private readonly current = { x: 0, y: 0, z: 0 };
  state(feet: Vec, acted: (ActorPose & { talk?: number }) | null): HeroState {
    if (this.posed !== null) return { pos: feet, facing: this.posed, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', sprinting: false, hookTarget: null, armed: false, travelling: true, action: null, ...PLAIN };
    const { hero: h, fight } = this, { fighter } = fight, a = fighter.act;
    const over = this.over(), talk = acted || a ? null : this.talking();
    let action: HeroState['action'] = null, clip: HeroState['clip'] = null;
    if (acted) action = acted.action && acted.action.name in ACTIONS ? { name: acted.action.name as HeroActionName, t: acted.action.t } : null;
    // (a finisher is one of two, the same one the foe's body plays its half of; it and the counter say themselves when they land)
    else if (a?.kill) { const name = finisherOf(a.kill.id).hero; action = { name, t: setPiece(name, a.t, a.move.wind, a.move.end) }; }
    else if (a?.move.id === 'counter') action = { name: 'counter', t: setPiece('counter', a.t, a.move.wind, a.move.end) };
    else if (a && !a.move.id.startsWith('guandao-')) {
      const u = phaseOf(a.t, a.move.wind, a.move.active, a.move.end, a.late), old = OLD[a.move.id];
      if (old) action = { name: old, t: oldClock(u) }; else clip = { name: BLOW_OF[a.move.id] ?? 'cut', u };
    }
    // (the blade up across his face, for as long as he holds it there)
    else if (fighter.parrying > 0) action = { name: 'parry', t: Math.min(0.28, this.wards) };
    else if (h.zip && h.zip.t < M.grappleWindup) action = { name: 'hookFire', t: h.zip.t };
    // (beaten, he goes down on a knee and over; let up, he is on his feet again in RISES)
    const beaten = this.lain >= 0 && !acted && h.grounded;
    return {
      pos: feet, facing: h.facing, vel: h.vel, grounded: h.grounded, mode: beaten ? 'down' : acted?.low ? 'cower' : acted?.seat ? 'sit' : h.st, seat: acted?.seat, contact: acted?.contact, sprinting: h.sprinting, hookTarget: h.zip?.a ?? h.hook ?? null,
      down: beaten ? { t: this.lain, up: this.up, knee: true } : null,
      travelling: !acted && !beaten && h.st === 'move',
      armed: !acted && fighter.drawn === 'melee' && this.since < OUT, action, clip,
      // (struck, he goes with the blow, away from whoever struck it)
      blow: !acted && this.hurt < BLOW.dur ? { from: this.from, t: this.hurt, power: 0.75 } : null,
      ...PLAIN,
      ...(acted ? { lookAt: acted.lookAt, gaze: acted.gaze, face: speakingFace(acted.face, acted.line !== null), talk: acted.talk ?? 0 } : talk ? this.talks(talk) : over && !a ? { lookAt: over, gaze: over } : {}),
    };
  }
  /** In a talk he looks at whoever he talks with; on his own line his mouth and a hand speak, on theirs he listens. */
  private talks(t: Talking): Partial<HeroState> {
    if (!t.mine) return { lookAt: t.eyes, gaze: t.eyes, listen: 1 };
    const face: FacePose = {}, loud = this.mouth(face);
    return { lookAt: t.eyes, gaze: t.eyes, face, talk: loud, speak: 1 };
  }
  /** `k`: how far this picture is from the last tick to this one */
  draw(dt: number, feet: Vec, acted: (ActorPose & { talk?: number }) | null, k: number, seat?: CarriageSeat | null): void {
    const r = this.rides.carrying, was = this.car;
    this.car = null;
    if (r) {
      this.car = { r, i: r.aboard!, ...drawn(r.cars[r.aboard!], k), on: acted?.on };
      if (was?.r === r && was.i === r.aboard) {
        // Entering a gradient, the deck at either end rises before its centre.
        if (was.on && this.car.on) this.body.carried(was.on, this.car.on);
        else this.body.carried(was, this.car);
      }
    }
    this.hurt += dt; this.wards = this.fight.fighter.parrying > 0 ? this.wards + dt : 0;
    const down = this.fight.fighter.down;
    if (down && this.lain < 0) { this.lain = 0; this.up = Infinity; } else if (this.lain >= 0) {
      this.lain += dt;
      if (!down && this.up === Infinity) this.up = this.lain;
      if (this.lain > this.up + RISES) this.lain = -1;
    }
    this.since = this.fight.fighting || this.fight.fighter.act ? 0 : this.since + dt;
    const st = this.state(feet, acted);
    if (acted && this.car) {
      st.pos = acted.pos; st.facing = acted.facing; st.vel = acted.vel;
    }
    if (!acted && seat && this.car?.i === seat.car) {
      st.pos = floor(this.car, seat.at);
      st.facing = this.car.yaw + seat.yaw;
      st.mode = 'sit'; st.seat = seat.at.y; st.armed = false;
      st.vel = { x: 0, y: 0, z: 0 };
    }
    // The street breathes through cross-passages. The solver already
    // carries the cloth through each stride and stop. Add only the air
    // itself, with a stronger current above the shop roofs.
    this.weatherTime += dt;
    if (!acted && !seat && this.posed === null) {
      const t = this.weatherTime, phase = .087 * feet.x + .032 * feet.z;
      const gust = .67 + .31 * Math.sin(t * 1.38 + phase) + .18 * Math.sin(t * 2.61 + 1);
      const air = gust * (feet.y > 259 ? 1.36 : 1);
      this.current.x = -1.07 * air + .37 * Math.cos(phase + .85 * t);
      this.current.y = .25 * gust;
      this.current.z = -1.79 * air;
      st.wind = this.current;
    }
    this.rack.pose(dt, this.fight.fighter, st, !!acted);
    // Cinematic marks and the interpolated carriage have their own floor.
    this.body.ground = st.travelling && st.grounded && this.posed === null && !this.car ? this.tread : null;
    this.body.update(dt, st);
    this.rack.drawOn(this.fight.fighter, st, !!acted);
  }
}
