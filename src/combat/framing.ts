// The camera in a melee. In third person the hero stands between the lens and whoever he fights, on a tall
// phone most of all. So in a fight the camera steps back and up, and eases round until the foe shows past him.
// It tries a handful of shots (a little off to either side, tilted down more or less), asks the camera's own
// arm where the lens would really end up in each, and takes the one that shows the most of the foe for the
// least turning: in a lane too narrow to step aside that is the one over the hero's head. While the player
// turns the camera, and a moment after, it turns nothing.
import { CLEAR, type SpringCamera } from '../actors/camera';
import type { Vec } from '../core/hook';
import { angDiff, clamp, damp } from '../core/rng';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import { FRAME } from './data';
import type { Fight } from './fight';

const TOP = 2 * (M.bodyRadius + M.bodyHalfHeight);
/** The car uses the same boom and pivot for a trial view and the real
 *  view. A reserve just outside a longer boom can fill this shorter one. */
interface RoofShot { readonly boom?: number; readonly tilt?: number; readonly rise?: number }
export const roofTilt = (pitch: number): number => Math.min(0, -.2 - pitch);
/**
 * A duel's own: how short the boom is, how much lower it looks (m), so that their feet are in the picture; how steeply it looks down (rad), and what it costs to look steeper; how far to the side of
 * the line it stands, what it costs to stand nearer to it, and the places it tries; where he will be in so long (s), so that it
 * begins to turn as he begins to dash past, and `walks` where she will be: as she goes round him the lens goes round before her, and he does not hide her; how often it looks (s), and how hard it may turn; what a turn costs (a radian), so that he may dash past
 * her and it stays where it is, at the side of them both, and what it costs to be so far to the side; what it is worth to stay on the
 * side it is on; `far`: the boom once they are 4 m apart; `most`: no further to the side than this (rad); and how far from him toward the other the lens hangs, (`middle`: once
 * they are 4 m apart), `front`: what it costs to look at the back of somebody who stands half turned (`open` of her mind); how much longer the boom is while it swings round them, and how fast that goes with them (1/s).
 */
const SWING = { off: [0.34, 0.6, 0.9, 1.2, 1.45], turn: 0.3, most: 9, beside: 0.08, aside: 0.5, hold: 0.25 } as const;
const SAME = { boom: 0.85, level: 0.6, line: 0.35, ahead: 0.2, walks: 0.4, every: 0.05, push: 60, swing: 0.4, follow: 6 } as const;
/** A duel with no room behind him: from so short an arm (m), and all of it so much shorter, the lens hangs this much higher (m), and tilts down (rad); how fast it goes up and down again (1/s) */
const TIGHT = { arm: 2.1, over: 0.8, rise: 0.8, tilt: -0.16, up: 9, down: 2 } as const;
/** a wide picture: behind his shoulder, with the skyline in its upper third. An upright one is narrow, and shows both of them from there only if it stands further off */
const WIDE = { ...SAME, far: 1, rise: -0.58, pitch: -0.14, off: [0.35, 0.48, 0.6], turn: 0.12, most: 0.55, beside: 2, aside: 0.3, hold: 0.15, between: 0.3, middle: 0.42, front: 0.7 } as const;
const TALL = { ...SAME, ...SWING, far: 1.12, rise: -0.5, pitch: -0.1, between: 0.38, middle: 0.52, front: 0.1 } as const;
/** as he dashes, and for so long after it (s), the lens may stay where it is, beside them both: kept to his shoulder it would be thrown right round the two of them */
const LOOSE = 0.7, WIDE_LOOSE = { ...WIDE, ...SWING, front: 0.1 } as const;
/** where on the foe it looks, as shares of height and of radius */
const POINTS = [[0.12, 0], [0.35, -0.7], [0.35, 0.7], [0.6, -0.7], [0.6, 0.7], [0.9, 0]] as const;

/**
 * How fast to turn next (rad/s), turning at `v` now with `d` still to go (rad): eased toward it and no faster than `max`, the
 * change of speed held to `push`, and slowing in time to stop there without it.
 */
export function spin(v: number, d: number, max: number, dt: number, push: number = FRAME.turnPush): number {
  const far = Math.abs(d), want = Math.sign(d) * Math.min((far * (1 - Math.exp(-FRAME.ease * dt))) / dt, Math.sqrt(1.4 * push * far), max);
  return v + clamp(want - v, -push * dt, push * dt);
}

/** A number that goes to where it is wanted as a heavy thing does: it gets going, and comes to rest, with no jerk at either end. */
export class Glide {
  private v = 0;
  constructor(public x = 0) {}
  /** somebody else has moved it: it goes on from there, at rest */
  from(x: number): this { if (Math.abs(x - this.x) > 1e-9) { this.x = x; this.v = 0; } return this; }
  /** `rate`: about as quick as damp() at this rate; `most`: its speed changes no faster than this (a second, a second) */
  to(want: number, rate: number, dt: number, most = Infinity): number {
    const w = rate * 1.6, n = Math.max(1, Math.ceil(dt * 60 - 1e-6)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += clamp(w * w * (want - this.x) - 2 * w * this.v, -most, most) * h; this.x += this.v * h; }
    return this.x;
  }
}

export class Framing {
  foe: Foe | null = null;
  /** the second who matters, or null */
  also: Foe | null = null;
  private other: { foe: Foe | null; t: number } = { foe: null, t: 0 };
  private acquiring = false;
  private wantYaw = 0;
  private wantTilt: number = FRAME.level;
  private wantOver = 0;
  private restTilt = 0;
  /** somebody else has the camera: a talk, a ride */
  busy = false;
  /** One against one, and nobody else to look out for: close in and at the height of their shoulders, off the line between them, so that both blades are seen. It steps back as they part. */
  duel = false;
  private readonly climb = new Glide();
  private get over(): number { return this.climb.x; }
  private readonly tilt = new Glide();
  /** how short a duel's arm has been cut by what is at his back, 0 to 1 */
  private tight = 0;
  private boom: number = FRAME.boom;
  private upFor = 0;
  private side = 0;
  private turning = false;
  /** how fast it is turning (rad/s), kept from picture to picture */
  private rate = 0;
  private wait = 0;
  private on = 0;
  private lift = 0;
  private cross = 0;
  /** how far the lens has come in over his head, for want of room behind him (0 to 1) */
  private near = 0;
  private readonly eye: Vec = { x: 0, y: 0, z: 0 };
  private readonly bodies: Foe[] = [];
  /** a wall at his back, and no picture of him from here: the lens goes round beside him, whatever the player's hand does. And how long he has been out of the picture (s) */
  private stuck = false;
  private gone = 0;

  constructor(private cam: SpringCamera, private fight: Fight) {}

  /** what the lens hangs on: him, and in a duel a place between the two, so that his dash does not carry the picture off with him (with a wall between them there is no such place). For cam.update(). `floor`: how fast what they stand on goes through the world (m/s), or on a train it would be left behind */
  hangs(feet: Vec, dt: number, floor?: { x: number; z: number }): Vec {
    const { foe, hub } = this;
    if (!this.duel) { hub.on = false; this.bring = 0; return feet; }
    // (he is never lost out of the picture: rather a piece of the other)
    const out = hub.on && dt > 0 && !this.keeps(feet); this.bring = damp(this.bring, out ? 1 : 0, out ? 14 : 2, dt);
    if (floor && hub.on) { hub.x += floor.x * dt; hub.z += floor.z * dt; }
    const d = foe ? Math.hypot(foe.pos.x - feet.x, foe.pos.z - feet.z) : 0, k = foe && d < 7 && this.fight.clear({ x: feet.x, y: feet.y + 1.1, z: feet.z }, foe.chest) ? (this.own.between + (this.own.middle - this.own.between) * clamp((d - 2.4) / 1.6, 0, 1)) * (1 - this.bring) : 0;
    const x = feet.x + (foe ? (foe.pos.x - feet.x) * k : 0), z = feet.z + (foe ? (foe.pos.z - feet.z) * k : 0), e = hub.on && Math.hypot(hub.x - x, hub.z - z) < 4 ? 1 - Math.exp(-(this.own.follow + 16 * this.bring) * dt) : 1;
    hub.on = true; hub.x += (x - hub.x) * e; hub.z += (z - hub.z) * e;
    // (an upright phone is so narrow that his dash is out of it before the lens has come after him: there it hangs no further from him than the picture is wide)
    if (this.aspect < 1) { const { eye } = this.cam, most = 0.6 * this.aspect * Math.tan((this.cam.fov * Math.PI) / 360) * Math.hypot(feet.x - eye.x, feet.z - eye.z), a = hub.x - feet.x, b = hub.z - feet.z, l = Math.hypot(a, b); if (l > most) { hub.x = feet.x + (a / l) * most; hub.z = feet.z + (b / l) * most; } }
    return { x: hub.x, y: feet.y, z: hub.z };
  }
  /** how far the lens has gone over to him alone (0 to 1), and how wide the picture is */
  private bring = 0;
  private loose = 0;
  private get own(): typeof WIDE | typeof TALL | typeof WIDE_LOOSE { return this.aspect < 1 ? TALL : this.loose > 0 ? WIDE_LOOSE : WIDE; }
  private aspect = 16 / 9;
  /** he was in the last picture, from his knees to his hat, and not at the very edge of it */
  private keeps(feet: Vec): boolean {
    const { eye, look, fov } = this.cam, dx = feet.x - eye.x, dz = feet.z - eye.z, sy = Math.sin(look.yaw), cy = Math.cos(look.yaw), sp = Math.sin(look.pitch), cp = Math.cos(look.pitch), tv = Math.tan((fov * Math.PI) / 360) * (this.aspect < 1 ? 0.78 : 0.92); // (an upright phone is narrow: it has to begin sooner)
    return [0.45, 1.8].every((up) => { const dy = feet.y + up - eye.y, ahead = -sy * cp * dx + sp * dy - cy * cp * dz; return ahead > 0.1 && Math.abs(cy * dx - sy * dz) < ahead * tv * this.aspect && Math.abs(sy * sp * dx + cp * dy + cy * sp * dz) < ahead * tv; });
  }
  /** (that place goes after them and not with them: a dash past her would take the lens right by her) */
  private readonly hub = { x: 0, z: 0, on: false };
  private get rise(): number { return this.duel ? this.own.rise : FRAME.rise; }

  /** before cam.update() */
  update(dt: number, feet: Vec, aspect: number, roof?: RoofShot): void {
    const { cam, fight } = this, { shot } = cam; this.aspect = aspect;
    fight.halfView = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * aspect) + 0.05;
    this.choose(dt); this.loose = fight.hero.dodging >= 0 ? LOOSE : this.loose - dt;
    const foe = fight.fighter.drawn === 'melee' && fight.hero.st !== 'glide' && fight.hero.st !== 'dive' ? this.foe : null;
    this.on = damp(this.on, foe ? 1 : 0, FRAME.blend, dt);
    const late = fight.director.tells.some((t) => !t.struck && t.foe.open && !fight.inView(t.foe)), free = cam.handsOff > (late ? FRAME.handsOffLate : FRAME.handsOff);
    // (he comes first, before calm and before the player's hand: out of the picture, or the lens right over his hat, and it looks for another place at once)
    cam.fights = true; cam.keeps = !!foe && !this.duel && !this.busy; this.gone = cam.keeps && dt > 0 && !cam.sees(feet, aspect) ? this.gone + dt : 0;
    if (!foe || this.busy) this.stuck = false; else if (this.lose && this.close(feet) && !this.stuck) this.wait = Math.min(this.wait, 0);
    if ((this.wait -= dt) <= 0) { this.wait = this.duel ? this.own.every : FRAME.every; if (foe) this.plan(foe, feet, aspect, free, roof); else this.room(feet, aspect, roof); }
    this.upFor -= dt;
    const over = this.wantOver, going = over > this.over;
    this.climb.to(over, going ? FRAME.up : FRAME.down, dt, FRAME.climbPush);
    const air = fight.fighter.airTarget;
    const lead = air ? clamp((air.pos.y - feet.y + Math.max(0, air.vel.y) * 0.1) * 0.35, 0, 0.8) : 0;
    this.lift = damp(this.lift, lead, air ? 10 : 6, dt);
    // (a duel's lens hangs low, for their feet. With a wall or the ropes at his back it is so near to him there that only his legs are in the picture: then it looks over his shoulder)
    const short = foe && this.duel ? clamp((TIGHT.arm - cam.arm) / TIGHT.over, 0, 1) : 0; this.tight = damp(this.tight, short, short > this.tight ? TIGHT.up : TIGHT.down, dt);
    shot.rise = this.rise * this.on + this.over + this.lift + TIGHT.rise * this.tight;
    // (up there with the arm still short, as when the bow is put away, it would look straight down on a hat)
    shot.haste = this.over > 0.3 ? FRAME.haste : 1;
    // (and where the arm is short it comes in over his head: a step beside him and that near, he is out of the picture at its side)
    this.near = damp(this.near, foe && !this.duel && aspect >= 1 ? clamp((2 - cam.arm) / 1.2, 0, 1) * clamp(shot.rise / 0.8, 0, 1) : 0, 5, dt);
    // On the phone the player usually stands to the left. When a new
    // guard arrives from that side, make room before the lens turns.
    const left = roof && foe && free && aspect < 1 ? (feet.x - foe.pos.x) * Math.cos(cam.yaw) - (feet.z - foe.pos.z) * Math.sin(cam.yaw) : 0;
    this.cross = roof ? damp(this.cross, clamp((left - .4) / .8, 0, 1), left > .4 ? 9 : 4, dt) : 0;
    shot.side = this.duel ? -(aspect < 1 ? M.shoulderTall : M.shoulderWide) * this.on : aspect < 1 ? FRAME.sideTall * (1 - this.cross) * this.on : -M.shoulderWide * this.near; // (a duel has two people in it: neither shoulder)
    // (an upright phone is close in while they are, and steps back for whoever runs at them from further off)
    const h = fight.hero.pos, off = Math.max(0, ...[foe, this.also, ...(foe ? fight.director.tells.filter((t) => !t.done && t.foe.alive).map((t) => t.foe) : [])].map((f) => (f ? Math.hypot(f.pos.x - h.x, f.pos.z - h.z) : 0)));
    const [a, b] = FRAME.closeTall, near = this.duel ? this.own.boom + this.own.swing * clamp((Math.abs(angDiff(cam.yaw, this.wantYaw)) * (this.turning ? 1 : 0) - 0.3) / 0.9, 0, 1) : aspect < 1 ? FRAME.boomTall : FRAME.boom, want = near + ((this.duel ? this.own.far : FRAME.boom) - near) * clamp((off - a) / (b - a), 0, 1);
    // A narrow phone can cut the attacker out behind the player's shoulder
    // during a running blow. Let the arm out for the warning, ease it back
    // once the assailant crosses into the frame.
    const swing = roof && foe && aspect < 1 && this.turning ? clamp((Math.abs(angDiff(cam.yaw, this.wantYaw)) - .18) / .65, 0, 1) : 0;
    const room = aspect < 1 && late ? Math.max(want, FRAME.boom) : want + swing * (FRAME.boom + .18 - want);
    this.boom = damp(this.boom, room, room > this.boom ? (this.duel ? 12 : swing ? 8 : 5) : 1.6, dt);
    const long = 1 + (this.boom - 1) * this.on;
    shot.boom = long + (foe ? (FRAME.overBoom - long) * clamp(this.over / FRAME.over[0], 0, 1) : 0);
    // (the look down comes with the climb, or it looks at the sky on the way)
    // (and with a wall at his back, where the arm is short and the lens is over his hat, it looks down as far as it must to have him in the picture)
    const him = foe && !this.duel ? this.down(feet) - cam.pitch : Infinity, least = foe ? Math.max(this.wantTilt, this.floor(this.over) - cam.pitch) : this.restTilt;
    shot.tilt = this.tilt.from(shot.tilt).to(Math.min(least, him) + (foe ? TIGHT.tilt * this.tight : 0), him < least || this.over > 0.3 ? FRAME.up : FRAME.ease, dt, FRAME.turnPush);
    if (dt <= 0) return;
    const { stuck } = this, on = foe && (free || stuck) && this.turning, d = on ? angDiff(cam.yaw, this.wantYaw) : 0, far = clamp((Math.abs(d) - 0.35) / 1.2, 0, 1), max = stuck ? (this.lose ? FRAME.turnLost : FRAME.turnStuck) * Math.min(1, FRAME.stuck / Math.max(cam.arm, 0.1)) : FRAME.turnRate + (FRAME.turnFar * (aspect < 1 ? FRAME.tallFar : 1) - FRAME.turnRate) * far;
    this.rate = spin(this.rate, d, this.duel || late ? max : Math.min(max, FRAME.sweep / Math.max(cam.arm, 0.1)), dt, stuck ? 2 * FRAME.turnDrop : !free ? FRAME.turnDrop : this.duel ? this.own.push : FRAME.turnPush);
    if (this.rate) cam.leads(this.rate * dt);
    if (on && Math.abs(d) < 0.02) this.turning = false;
  }

  /** The reserve has no name plates yet, but their coats still fill the
   *  lens. Collect nearby bodies once for all the shots in this plan. */
  private nearby(feet: Vec): void {
    this.bodies.length = 0;
    if (this.duel) return;
    for (const m of this.fight.foes) {
      if (m.awake && m.alive && !m.gone && !m.yielded &&
          Math.abs(m.pos.x - feet.x) < FRAME.attacker && Math.abs(m.pos.z - feet.z) < FRAME.attacker) this.bodies.push(m);
    }
  }

  /** Between attacks a wall or a guard changing ends may fill the view.
   *  Look down past the hat without changing the player's heading. */
  private room(feet: Vec, aspect: number, roof?: RoofShot): void {
    const { cam, fight } = this, { st } = fight.hero, { shot } = cam;
    if (this.busy || cam.riding || fight.fighter.fp || fight.fighter.sights || (st !== 'move' && st !== 'stun')) { this.wantOver = 0; this.restTilt = 0; return; }
    this.nearby(feet);
    const now = shot.boom;
    let best = Infinity, over = 0, tilt = 0;
    for (const up of [0, ...FRAME.walkOver]) for (const t of up ? FRAME.walkTilt : [0]) {
      shot.boom = roof?.boom ?? 1;
      const pitch = clamp(cam.pitch + (roof ? Math.max(t, roofTilt(cam.pitch)) + (roof.tilt ?? 0) : t), -1.35, 1.3);
      cam.probe(feet, aspect, cam.yaw, pitch, this.eye, up + (roof?.rise ?? 0));
      const cost = this.crowds(feet, aspect, pitch) + FRAME.lostCost * this.lost(feet, aspect, cam.yaw, pitch)
        + .48 * this.screened(feet) + (up ? 0.12 + up * 0.05 : 0) - t * 0.08 - (up === this.wantOver ? FRAME.hold : 0);
      if (cost < best - 1e-6) { best = cost; over = up; tilt = t; }
      if (roof && t <= roofTilt(cam.pitch)) break;
    }
    shot.boom = now;
    // (once up it stays up a while: it must not bob as they walk by a row of doors)
    if (over < this.wantOver && this.upFor > 0) return;
    if (over > this.wantOver) this.upFor = FRAME.overStay;
    this.wantOver = over; this.restTilt = tilt;
  }

  /** one foe at a time, and not a new one at every blow */
  private choose(dt: number): void {
    this.acquiring = false;
    const two = this.fight.focus(FRAME.attacker, FRAME.near);
    const pair = this.fight.fighter.paired ?? this.fight.fighter.airTarget;
    if (pair && !pair.gone) {
      if (this.foe !== pair) this.wait = 0;
      this.foe = pair;
      this.also = two.find((x) => x !== pair) ?? null;
      this.other.foe = null;
      return;
    }
    if (this.foe && !this.foe.open) this.foe = null;
    // of the two, the one it already frames stays first: the other is shown beside him when that can be done
    // (but whoever is about to strike from out of the picture comes first, if the one it frames is not striking himself)
    const tells = this.fight.director.tells.filter((t) => !t.struck && t.foe.open), late = tells.some((t) => t.foe === this.foe) ? undefined : tells.find((t) => two.includes(t.foe) && !this.fight.inView(t.foe))?.foe;
    const foe = late ? late : this.foe && two.includes(this.foe) && Math.hypot(this.foe.pos.x - this.fight.hero.pos.x, this.foe.pos.z - this.fight.hero.pos.z) < FRAME.near ? this.foe : two[0] ?? null;
    this.also = two.find((x) => x !== this.foe) ?? null;
    if (foe === this.foe) { this.other.foe = null; return; }
    if (foe !== this.other.foe) { this.other.foe = foe; this.other.t = 0; }
    this.other.t += dt;
    if (this.foe && !late && this.other.t < FRAME.settle) return;
    this.acquiring = !!foe && this.also === foe;
    this.foe = foe;
    this.also = two.find((x) => x !== foe) ?? null;
    this.wait = 0;
  }

  /** where a foe who runs will be in a moment: one who comes past with his blow is followed as he passes, not once he is gone */
  private soon(foe: Foe): Vec { const t = foe.act ? FRAME.ahead : this.duel && (foe.mind as { walking?: boolean } | null)?.walking ? this.own.walks : 0; return { x: foe.pos.x + foe.vel.x * t, y: foe.pos.y, z: foe.pos.z + foe.vel.z * t }; }
  private floor(over: number): number { return this.duel ? (over > 0.3 ? FRAME.steepDuelOver : FRAME.steepDuel) : over > 0.3 ? FRAME.steepOver : FRAME.steep; }
  private plan(foe: Foe, feet: Vec, aspect: number, free: boolean, roof?: RoofShot): void {
    // On a change of attacker the first plan is for the new threat alone.
    // Once the camera has picked him up it makes room for the second man.
    const { cam } = this, also = this.acquiring ? null : this.also, will = this.soon(foe), v = this.fight.hero.vel, lead = this.duel ? this.own.ahead : 0, to = Math.atan2(feet.x + v.x * lead - will.x, feet.z + v.z * lead - will.z), near = Math.hypot(feet.x - foe.pos.x, feet.z - foe.pos.z);
    let best = -Infinity, yaw = cam.yaw, tilt = this.wantTilt, side = 0, over = 0, longest = 0;
    const now = cam.shot.boom, fightAngle = this.fight.halfView * .7;
    this.nearby(feet);
    // (two alone with a wall at his back: from the side both are seen, from over his hat neither is)
    let tight = false;
    const look = (y: number, s: number, up = 0) => {
      cam.shot.boom = (up ? FRAME.overBoom : this.boom) * (roof?.boom ?? 1);
      // In a duel the attacker can fill the lens from behind the Courier.
      // Value a clear attack line, as well as the number of body points visible.
      const reverse = this.acquiring || also || near < .6 ? 0 : Math.max(0, Math.abs(angDiff(y, to)) - (this.duel && !tight ? Math.min(this.own.most, fightAngle) : fightAngle)) * (this.duel ? (tight ? SWING.beside : this.own.beside) : .35);
      // (straight behind him his own back is in front of both blades, however much of the foe shows round it)
      const behind = !this.duel || near < .6 || up ? 0 : this.own.line * Math.max(0, 1 - Math.abs(angDiff(y, to)) / this.own.aside);
      const open = this.duel ? (foe.mind as { open?: number } | null)?.open ?? 0 : 0, back = open && near > 0.6 && !up ? this.own.front * clamp(-angDiff(to, y) * open / 0.3, 0, 1) : 0;
      let previous = NaN;
      for (const t of up ? FRAME.overTilt : FRAME.tilt) {
        const wished = roof ? Math.max(t, roofTilt(cam.pitch)) + (roof.tilt ?? 0) : t;
        const pitch = clamp(Math.max(cam.pitch + wished, this.floor(up)), -1.35, 1.3);
        // Several steep trials become the very same image on the roof.
        // Only the held tilt can score higher as we pitch past level.
        if (roof && pitch === previous && t < FRAME.level && t !== this.wantTilt) continue;
        previous = pitch;
        const arm = cam.probe(feet, aspect, y, pitch, this.eye, this.rise + up + this.lift + (roof?.rise ?? 0)), whole = cam.boom(aspect);
        if (!up) longest = Math.max(longest, arm * whole);
        // The next guard may run across the shot before the throw ends.
        // Try his next two steps as well as where he stands this frame.
        const score = this.shows(foe, feet, aspect, y, pitch) * (this.acquiring ? 1 + FRAME.second : 1) - reverse - behind - back - FRAME.lostCost * this.lost(feet, aspect, y, pitch) + (also ? FRAME.second * this.shows(also, feet, aspect, y, pitch) : 0) - (this.duel ? this.own.turn : FRAME.turnCost) * Math.abs(angDiff(cam.yaw, y)) - (this.duel ? this.own.level * Math.abs(pitch - this.own.pitch) : FRAME.tiltCost * Math.abs(t - FRAME.level)) - FRAME.shortCost * (up ? 0.5 : 1 - arm) - this.crowds(feet, aspect, pitch) - FRAME.overCost * up - (this.duel ? 0 : FRAME.aboveCost * this.above(feet))
          + (s !== 0 && s === this.side ? (this.duel ? this.own.hold : FRAME.hold) : 0) + (t === this.wantTilt ? FRAME.hold / 2 : 0) + (up && up === this.wantOver ? FRAME.hold : 0)
          - (this.bodies.length < 2 ? 0 : .48 * this.screened(feet) + .38 * this.screened(will, foe) + (also ? .12 * this.screened(also.pos, also) : 0)
            + (roof ? .32 * this.screened(feet, undefined, .15) + .39 * this.screened(feet, undefined, .38) : 0));
        if (score > best) { best = score; yaw = y; tilt = t; side = s; over = up; }
      }
    };
    look(cam.yaw, 0); const here = longest; tight = this.duel && here < FRAME.enough;
    // a wall at their back: up and over
    if (longest < (this.duel ? (this.wantOver ? FRAME.enough : FRAME.stuck) : this.wantOver ? FRAME.roomy : FRAME.cramped) || this.upFor > 0) {
      if (this.upFor > 0) best = -Infinity;
      for (const up of FRAME.over) { look(cam.yaw, 0, up); if (free && near > 0.6) look(to, 0, up); }
      if (free) for (const o of FRAME.round) for (const s of [1, -1]) look(to + o * s, s);
    }
    // No room behind him, and the player's hand is on the picture or his feet are going: it may go round all the same, to the nearest side with room. (Not while it still stands far off and sees him: that is only something going by)
    if (!free && (tight || (!this.duel && this.close(feet) && here < (this.lose || this.stuck ? FRAME.enough : FRAME.stuck)))) { const from = best, off = Math.abs(angDiff(cam.yaw, to)); /* (in a duel, with the other one out of the picture, only towards him: it pulled the other way while the thumb went round to him, and neither got there) */ for (const o of FRAME.aside) for (const s of [1, -1]) if (!this.duel || off < this.fight.halfView || Math.abs(angDiff(cam.yaw + o * s, to)) < off) look(cam.yaw + o * s, 0); this.stuck = best > from && Math.abs(angDiff(cam.yaw, yaw)) > 0.02; }
    else this.stuck = !this.duel && free && this.lose && this.close(feet) && here < FRAME.enough;
    // (nose to nose there is no line to step off)
    if (free && near > 0.6) for (const o of this.duel ? this.own.off : FRAME.off) for (const s of o ? [1, -1] : [0]) look(to + o * s, s);
    if (free && roof && this.bodies.length > 1) for (const s of [1, -1]) look(cam.yaw + .42 * s, 0);
    if (free && also) { const b = Math.atan2(feet.x - also.pos.x, feet.z - also.pos.z); look(to + angDiff(to, b) / 2, 0); look(b, 0); }
    cam.shot.boom = now;
    this.wantTilt = tilt;
    // (down again is down: what was left of its stay would send it up the next moment, with all the room in the world, and so on for ever)
    if (!over) this.upFor = 0; else if (!this.wantOver) this.upFor = FRAME.overStay;
    this.wantOver = over;
    this.side = side || this.side;
    // staying put is a choice too: it only turns for a shot that is worth it
    if ((free || this.stuck) && Math.abs(angDiff(cam.yaw, yaw)) > 0.02) { this.wantYaw = yaw; this.turning = true; } else if (free) this.turning = false;
  }

  /** he has been out of the picture for longer than a picture or two */
  private get lose(): boolean { return this.gone > FRAME.lost; }
  /** the lens itself has been pushed in on him */
  private close(feet: Vec): boolean { return Math.hypot(this.cam.eye.x - feet.x, this.cam.eye.z - feet.z) < FRAME.enough; }
  /** 0 to 1: the lens would hang right over his head, and there is only ground in the picture */
  private above(feet: Vec): number { const e = this.eye; return e.y < feet.y + TOP ? 0 : clamp((FRAME.beside - Math.hypot(e.x - feet.x, e.z - feet.z)) / (FRAME.beside - 0.4), 0, 1); }
  /** what it costs that the hero stands this large in the picture from this.eye, or that it is in their coat */
  private crowds(feet: Vec, aspect: number, pitch: number): number {
    const e = this.eye, up = e.y - (feet.y + TOP / 2), flat = Math.hypot(e.x - feet.x, e.z - feet.z), d = Math.hypot(up, flat);
    const near = Math.hypot(flat, Math.max(0, e.y - (feet.y + TOP - M.bodyRadius)));
    if (near <= CLEAR) return FRAME.insideCost;
    // a capsule d metres off, as tall as it looks from this steep, and as much of it as is on the screen
    const tv = Math.tan((this.cam.fov * Math.PI) / 360), steep = Math.abs(up) / d, half = (TOP * Math.sqrt(1 - steep * steep) + 2 * M.bodyRadius * steep) / (2 * d * tv), mid = Math.tan(clamp(-Math.atan2(up, flat) - pitch, -1.5, 1.5)) / tv;
    const high = Math.max(0, Math.min(1, mid + half) - Math.max(-1, mid - half)) / 2, wide = Math.min(1, M.bodyRadius / (d * tv * aspect));
    return FRAME.coverCost * Math.max(0, high * wide - FRAME.coverFree);
  }
  /** the least it must look down (rad) to have his chest in the picture from where the lens is now, a little steeper than from up and over if it hangs right above him */
  private down(feet: Vec): number {
    const { eye, fov } = this.cam, flat = Math.hypot(feet.x - eye.x, feet.z - eye.z), up = eye.y - feet.y - 1.3;
    return up <= 0 ? Infinity : Math.max(FRAME.steepOver - 0.3, 0.8 * ((fov * Math.PI) / 360) - Math.atan2(up, flat));
  }
  /** the share of the hero that is out of the picture from this.eye: hips, chest and head */
  private lost(feet: Vec, aspect: number, yaw: number, pitch: number): number {
    const e = this.eye, dx = feet.x - e.x, dz = feet.z - e.z, sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), tv = Math.tan((this.cam.fov * Math.PI) / 360);
    let out = 0;
    for (const up of [0.45, 1.1, 1.7]) {
      const dy = feet.y + up - e.y, ahead = -sy * cp * dx + sp * dy - cy * cp * dz;
      if (ahead < 0.1 || Math.abs(cy * dx - sy * dz) > ahead * tv * aspect || Math.abs(sy * sp * dx + cp * dy + cy * sp * dz) > ahead * tv) out++;
    }
    return out / 3;
  }
  /** the share of the foe seen from this.eye */
  private shows(foe: Foe, feet: Vec, aspect: number, yaw: number, pitch: number): number {
    const e = this.eye, p = this.soon(foe), dx = p.x - e.x, dz = p.z - e.z, l = Math.hypot(dx, dz) || 1, hidden = Math.hypot(e.x - feet.x, e.y - clamp(e.y, feet.y + M.bodyRadius, feet.y + TOP - M.bodyRadius), e.z - feet.z) <= CLEAR;
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), tv = Math.tan((this.cam.fov * Math.PI) / 360) * 0.94, th = tv * aspect;
    let ok = 0;
    for (const [up, off] of POINTS) {
      const r = off * foe.kind.radius, x = dx - (dz / l) * r, y = p.y + up * foe.kind.height - e.y, z = dz + (dx / l) * r;
      const ahead = -sy * cp * x + sp * y - cy * cp * z, right = cy * x - sy * z, above = sy * sp * x + cp * y + cy * sp * z;
      if (ahead < 0.1 || Math.abs(right) > ahead * th || Math.abs(above) > ahead * tv) continue;
      if (!hidden && this.behind(feet, x, y, z)) continue;
      ok++;
    }
    return ok && this.fight.clear(e, foe.chest) ? ok / POINTS.length : 0;
  }
  /** How much of the line to a chest is hidden by another man. The soft
   *  edge lets a shot hold as a shoulder or helmet just grazes the line. */
  private screened(p: Vec, target?: Foe, lead = 0): number {
    const e = this.eye, dx = p.x - e.x, dz = p.z - e.z, l = dx * dx + dz * dz;
    if (l < .01) return 0;
    const dy = p.y + (target ? target.kind.height * .65 : 1.14) - e.y;
    let most = 0;
    for (const m of this.bodies) {
      if (m === target) continue;
      const x = m.pos.x - e.x + lead * m.vel.x, z = m.pos.z - e.z + lead * m.vel.z, t = (x * dx + z * dz) / l;
      if (t <= .01 || t >= .98) continue;
      const y = e.y + t * dy - m.pos.y;
      if (y < .18 || y > m.kind.height + .1) continue;
      const a = x - t * dx, b = z - t * dz, r = m.kind.radius + .09;
      most = Math.max(most, Math.min(1, (1 - (a * a + b * b) / (r * r)) * 1.5, (m.kind.height + .1 - y) * 5));
    }
    return most;
  }
  /** does the line from the eye by (x, y, z) pass through the hero's body? */
  private behind(feet: Vec, x: number, y: number, z: number): boolean {
    const e = this.eye, hx = feet.x - e.x, hz = feet.z - e.z, f = x * x + z * z, t = f > 1e-6 ? (hx * x + hz * z) / f : 0;
    if (t <= 0 || t >= 1 || Math.hypot(hx - x * t, hz - z * t) > M.bodyRadius + 0.04) return false;
    const at = e.y + y * t - feet.y;
    return at > -0.05 && at < TOP + 0.05;
  }
}
