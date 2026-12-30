// The third-person camera: a spring arm. The lens is a ball, and everywhere it goes it travels there from
// inside the hero's own body through clear space: up to the look point, out to the shoulder, back along the
// boom with the shake already in it. So it cannot end in a solid or behind a wall, however tight the alley,
// and there is no least distance to break that. Plain numbers, no three.js: the tests run it headless.
import type { Vec } from '../core/hook';
import { G_PLATFORM, G_SHELL, G_VEIL, G_WORLD, groups, type Physics } from '../core/physics';
import { angDiff, clamp, damp, lerp, smooth, vnoise } from '../core/rng';
import { M } from '../metrics';
import { STEADY, SteadyLens } from './steady';

/** the near plane: M.lensRadius must hold all of it, at any window shape (tests/camera.test.ts) */
export const NEAR = 0.1;
/** and at the least, when the lens brushes along a wall on its way in. Nearer to one than M.lensRadius the picture begins closer in proportion, so that none of its corners cuts that wall open.
 *  This is for 2 mm: nearer than that counts as behind the wall (`cutAway`). At 0.003 it reached into a wall 2 mm off */
const CLOSEST = 0.0009;
export const FOV_WIDE = 52;
export const FOV_TALL = 74;
/** highest point of the hero's capsule axis: a lens ball here is always inside the body */
const NECK = M.bodyRadius + 2 * M.bodyHalfHeight;
/** nearer the body's middle than this, and there is nothing to see but the inside of a coat */
export const CLEAR = 2 * M.bodyRadius + M.lensRadius;
/** kept off what it touched, so the next leg starts free */
const GAP = 0.01;
/** Nothing but the floor is seen steeper than `floor` (rad). A wall at the hero's back pushes the lens into their coat, and they are gone from the picture. With less room than `least` to
 *  the body (m; `enough` to be done with it) it looks for another place: from higher up, looking down [so much more] (rad), and where that shows him from less than `shown`, over his head, [so much higher] (m),
 *  a little to the `side` of him (m; on an upright phone `sideTall`), and looking down just so far that his head and shoulders are in the picture, `steep` at most, `by` so much at a time.
 *  Something else between them, as goods or a cloth over his head: it comes [so near] (m) on the same line, and looks up or down at him by so much as it takes, `peek` at most (rad).
 *  It NEVER turns round him by itself: he walks where the picture looks, so a turn that nobody asked for sends him somewhere else, and in a small room that was at every wall.
 *  Only in a fight (`fights`), where the picture follows the foes anyway, and only while his feet rest for so long (`idle`, s), it also goes [how far round] (rad). */
const CRAMPED = { least: 1.5, enough: 1.85, shown: 1.02, /** each metre that it is nearer to him than `least` weighs as much as looking down so much more (rad); and what costs no more than `mild` is taken at once */ close: 0.6, mild: 0.4, down: [0, 0.35, 0.7, 1.05], over: [0, 0.35, 0.6, 0.85, 1.1], steep: -1.25, by: 0.1, near: [M.crampedBoom, 1.9, 1.5, 1.2, 1], peek: 0.5, side: 0.4, sideTall: 0.203, up: 0.3, round: [0, 0.45, 0.9, 1.4, 2, 2.7], idle: 0.3, post: 0.6, every: 0.1, /** it looks for one so many times a picture, and goes on in the next: all of it at once took too long */ probes: 6, /** and only so often while he is in the picture, and neither he nor it has moved (s) */ again: 0.5, /** and so long he may be out of it, standing, before the place counts as tried in vain (s) */ vain: 0.6, go: 8, /** in a fight (1/s) */ fight: 7, back: 2, floor: -0.9, /** never slower than so on the way (m/s, rad/s): the last centimetres are what brings him into the picture */ pace: 1.2, /** so far inside the picture's edge it wants him (parts of half the picture) */ spare: 0.04, /** and so much farther down it looks till he is in it (rad) */ more: 0.12, /** and the arm (m/s) */ arm: M.crampedOut, /** the arm and the look down while he isn't drawn (m/s, rad/s) */ blind: 5, /** farther from him than that it comes from somewhere else, and waits for nothing (m) */ anew: 9, /** outside a fight, standing, it waits only so long behind a post (s) */ brief: 0.2, /** kept under the ceiling up there (m) */ under: 0.02 } as const;
/** so far round him (rad) it looks for a place that is not in his coat */
const ASIDE = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.25, -2.25, Math.PI] as const;
/** If he would be out of the picture: the fastest it is asked to turn to him (rad/s), how briskly it lets go again (1/s), and how far from its middle he may be, as a share of the half picture.
 *  In a fight with nobody picked out that holds only while he stands: after so long without him (s), until there is so much boom again (m), and not while the player looks up past `up` (rad). */
const KEEP = { rate: 8, back: 5, room: 0.5, after: 0.05, near: 1.5, up: 0.3 } as const;
/** the look point stays this far under a roof or a cloth: hard against a sloping one, every way back from there is shut at once */
const UNDER = 0.35;
/** from here up a cloth over him is felt for (m over his feet) */
const WAIST = 0.45;
/** Give the player time to start walking after a deliberate camera turn. */
const FOLLOW_IDLE = 1.6;
/** Seconds for the runner to face forward again after a lateral step. */
const SIDE_WAIT = .3;
/** so far ahead (s) it feels for walls that will be at its back, and begins to come in before they are */
const AHEAD = [0.15, 0.3, 0.5, 0.75] as const;

/** its way out of a cramped place: how much lower it looks (rad, 0 or less), higher over him (m), round him (rad, only in a fight), no longer an arm than so (m), the picture alone tilted (rad), and the side of him it keeps to over his head (1 right, -1 left, 0 the one it is on) */
interface Out { down: number; over: number; round: number; near: number; peek: number; side: number }
const NONE: Out = { down: 0, over: 0, round: 0, near: Infinity, peek: 0, side: 0 };

const comes = (at: number, to: number, rate: number, dt: number, pace: number = CRAMPED.pace): number => { const next = damp(at, to, rate, dt), step = pace * dt; return Math.abs(to - next) <= step ? to : Math.abs(next - at) < step ? at + Math.sign(to - at) * step : next; };

export class SpringCamera {
  yaw = 0;
  pitch = -0.08;
  roll = 0;
  fov = FOV_WIDE;
  /** The picture begins this far before the lens (m), and whoever draws must set it, as they set fov. It is NEAR, but for the few pictures in
   *  which a wall has come between: then it lies just behind that wall, so that he is seen through it while the lens comes in. Or closer, right beside a wall. */
  near = NEAR;
  /** something stands between him and the lens in this picture */
  behind = false;
  /** the lens */
  readonly eye: Vec = { x: 0, y: 0, z: 0 };
  /** where it looks, shake and all */
  readonly look = { yaw: 0, pitch: 0 };
  /** lens to look point, now */
  arm = 0;
  /** extra field of view from speed (degrees) */
  speedFov = 0;
  /** aboard a ride: its own rails and walls do not stop the lens (a closed car must be drawn cut away) */
  riding = false;
  /** he looks out of a cabin high over the city: how far it is on foot says nothing there (src/mmo/hud/compass.ts) */
  aloft = false;
  /** ... and where a rider who leaves the camera alone looks, from how high over where it is on foot (core/rides.ts) */
  outlook: { yaw: number; lift: number } | null = null;
  private lift = 0;
  /** A shot someone asks for on top of where the player points it (combat/framing.ts): a tilt (rad), the boom
   *  let out by this factor (and this much faster than it eases out on foot), the look point raised (m). The player's own yaw and pitch stay as they are. */
  readonly shot = { tilt: 0, boom: 1, rise: 0, haste: 1, side: 0 };
  /** the corners of the way the arm took: over the feet, then out at the shoulder */
  readonly hub: Vec = { x: 0, y: 0, z: 0 };
  readonly shoulder: Vec = { x: 0, y: 0, z: 0 };
  private readonly feet: Vec = { x: 0, y: 0, z: 0 };
  /** how much lower it looks than the player asks, to have the hero in the picture (rad, 0 or less) */
  relief = 0;
  /** down the sights it looks where the player points it and nowhere else (combat/lens.ts) */
  aims = false;
  /** In a fight he is never out of the picture (combat/framing.ts sets it): if from where the lens is he would be, it looks at him all the same, until it has come to a better place */
  keeps = false;
  /** there is a fight, or he falls or hangs (combat/framing.ts and move/fall-cam.ts say so before each picture): only then may it turn round him by itself */
  fights = false;
  gliding = false;
  private canopy = 0;
  private drifting = 0;
  private catchTilt = 0;
  private readonly held = { yaw: 0, pitch: 0 };
  /** somebody else has found the place for it: it looks for no other (game/talk-cam.ts) */
  placed = false;
  /** whoever places it is turning it, to there, no faster than so (rad/s): what is in the way is known before it begins */
  bound: { yaw: number; rate: number } | null = null;
  private out: Out = NONE;
  /** how much higher than usual it looks over him, for want of room (m) */ private over = 0;
  /** the longest arm it may have now (m), and how far the picture alone is tilted to him (rad) */ private cap = Infinity; private peek = 0;
  private outT = 0;
  /** for that much lower a look (rad): how much more it takes till he is in the picture from the side of him it really is on, and when that is asked again */ private short = { at: 0, more: 0, both: false, next: 0, until: 0 };
  /** Places it has gone to, standing there, and didn't have him in the picture from, though the search saw him: till he or the picture moves it looks for another. Where that was, and for how long he has been lost there (s) */ private vain: Out[] = []; private vainAt = ''; private lost = 0;
  /** It doesn't step out behind a post when that shortens the arm (update): then it stays short of it, with the long arm. Is he seen from there as well? */
  private stays(feet: Vec, aspect: number, tilt: number): boolean {
    const e = { x: 0, y: 0, z: 0 }, last = { ...e }, far = M.shoulderWide + this.shot.side; if (aspect < 1 || this.side < 0) return true;
    let had = 0; for (let k = 0; k <= 5; k++) { const side = lerp(this.side, far, k / 5), arm = this.probe(feet, aspect, this.yaw, tilt, e, this.shot.rise, side, 0) * this.boomAt(tilt, false); if (k && arm < had - 0.2) return this.shows(last, this.yaw, tilt, feet, aspect); had = arm; Object.assign(last, e); }
    return true;
  }
  private failed(o: Out): boolean { return this.vain.some((v) => v.over === o.over && v.near === o.near && v.side === o.side && !v.peek === !o.peek && Math.abs(v.down + v.peek - o.down - o.peek) < 0.12); }
  private hid = 0;
  private side = 0;
  /** it must be this near the middle in a moment, or a post will stand between (m); null: it need not */
  private tuck: number | null = null;
  private armCrowded = false;
  private slope = 0;
  /** A slow walk normally holds the player's exact pitch. Restore it at
   *  the landing unless the player has already picked a new view. */
  private level: number | null = null;
  private trauma = 0;
  private idle = 0;
  private sideWait = 0;
  private orbitWait: number = CRAMPED.idle;
  private t = 0;

  /** the last step: the lens moves like a thing with weight (steady.ts) */
  readonly steady = new SteadyLens();
  private readonly thumb = { yaw: 0, pitch: 0 };
  private readonly to: Vec = { x: 0, y: 0, z: 0 };
  private readonly going = { x: 0, y: 0, z: 0, yaw: 0, was: 0, pitch: 0, wasPitch: 0 };
  /** he was in the picture in the last one */
  private clear = false;
  private readonly tried2: Vec = { x: 0, y: 0, z: 0 };

  constructor(private phys: Physics) {}

  private fresh = true;
  /** The next picture is a cut: the lens is simply there. For whoever puts him somewhere else, or takes the camera from somebody. */
  cut(): void {
    this.steady.cut(); this.fresh = true; this.sideWait = 0;
    // Don't bring the old room's ceiling, shoulder or unfinished search to a
    // new doorway. Keep the player's turn and the shot asked for by the scene.
    this.looking = null; this.seenAt = ''; this.outT = 0; this.out = NONE;
    this.hid = this.lost = this.unseen = 0; this.vain.length = 0;
    this.arm = this.over = this.relief = this.peek = this.side = this.slope = 0;
    this.level = null;
    this.drifting = this.catchTilt = 0;
    this.held.yaw = this.held.pitch = 0; this.cap = Infinity; this.tuck = null;
    this.armCrowded = this.beside = this.clear = false;
    Object.assign(this.going, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, wasPitch: 0 });
  }

  turn(dx: number, dy: number): void {
    if (dx || dy) { this.idle = 0; this.orbitWait = FOLLOW_IDLE; this.out = { ...this.out, round: 0 }; }
    const was = this.pitch;
    this.yaw -= dx;
    this.pitch = clamp(this.pitch - dy, -1.35, 1.3);
    this.thumb.yaw -= dx; this.thumb.pitch += this.pitch - was;
  }
  /** turned by the game, not by the player */
  ease(dyaw: number): void { this.yaw += dyaw; }
  /** ... by whoever has chosen the shot: its own way out of a corner waits meanwhile. Two that turn it against each other hold it where it is, looking at the ground */
  leads(dyaw: number): void { this.yaw += dyaw; this.out = { ...this.out, round: 0 }; this.orbitWait = Math.max(this.orbitWait, 2 * CRAMPED.every); }
  /** seconds since the player last turned it */
  get handsOff(): number { return this.idle; }
  /** horizontal and vertical look the player has asked for since the last picture (radians) */
  get yawInput(): number { return this.thumb.yaw; }
  get pitchInput(): number { return this.thumb.pitch; }
  /** Keep the current pitch of a downward shot when a pan levels the
   *  player's aim. Only the unabsorbed motion goes straight to the lens. */
  levelShot(): void {
    const old = this.shot.tilt;
    this.shot.tilt = Math.min(0, old - this.thumb.pitch);
    this.thumb.pitch += this.shot.tilt - old;
  }
  shake(amount: number): void { this.trauma = Math.min(1, this.trauma + amount * this.shakes); }
  /** knocked to one side (rad), and the picture closed in (degrees, under 0) or thrown open: both are gone again in a moment */
  kick(yaw: number, pitch: number): void { this.kicked.yaw += yaw * this.shakes; this.kicked.pitch += pitch * this.shakes; }
  punch(deg: number): void { this.punched += deg * this.shakes; }
  private readonly kicked = { yaw: 0, pitch: 0 };
  private punched = 0;
  /** how much of every shake they want (ui/settings.ts) */
  shakes = 1;

  /** how far a point is from the upright line through a body standing at `feet`: the lens may be short of boom and still well over their head */
  private off(p: Vec, feet: Vec): number { return Math.hypot(p.x - feet.x, p.y - clamp(p.y, feet.y + M.bodyRadius, feet.y + NECK), p.z - feet.z); }
  /** the hero is drawn only when the lens is clear of the body */
  get heroShown(): boolean { return this.off(this.eye, this.feet) > CLEAR; }

  private sweep(p: Vec, dx: number, dy: number, dz: number, max: number, gap = GAP): number {
    const free = this.phys.sweepBall(M.lensRadius, p.x, p.y, p.z, dx, dy, dz, max, G_WORLD | G_SHELL | (this.riding ? 0 : G_PLATFORM));
    const open = free < max ? Math.max(0, free - gap) : max;
    // not behind a cloth or a shutter either (aboard, they go by); one that hangs on the hero's own head counts for nothing
    if (this.riding || open <= 0) return open;
    const veil = this.phys.sweepBall(M.lensRadius, p.x, p.y, p.z, dx, dy, dz, open, G_VEIL);
    if (veil >= open) return open;
    // A shelf can touch the outer lens sphere without touching its centre.
    // Only escape a fitting that already encloses the eye itself.
    if (veil <= GAP && this.phys.holds(NEAR * .4, p, G_VEIL)) return open;
    return Math.max(0, veil - gap);
  }

  /** Look around the other shoulder when the preferred side is against
   * a fitting. Both legs stay swept, including the spring on the way back.
   * The portrait lens is centred, so it needs clearance on either side. */
  private slide(p: Vec, floor: number, rx: number, rz: number, tall: boolean, dt?: number, over = this.over): number {
    // Keep the landing visible past the rim of a full-sized umbrella.
    // This target still has to clear the same fittings on both shoulders.
    const side = lerp(tall ? M.shoulderTall : M.shoulderWide, M.shoulderGlide, this.canopy) + this.shot.side;
    // (over his head it keeps a little to one side of him, whichever it is on)
    if (over > 0 && !this.riding && !this.aims && !this.placed) {
      const k = clamp(over / CRAMPED.over[1], 0, 1), s = this.tries || this.out.side || (this.side < -0.05 ? -1 : 1), own = k < 1 ? this.slide(p, floor, rx, rz, tall, undefined, 0) : 0, want = lerp(own, (tall ? CRAMPED.sideTall : CRAMPED.side) * s, k), step = dt === undefined ? 0 : .5 * M.runSpeed * dt, next = dt === undefined ? want : clamp(comes(this.side, want, CRAMPED.go, dt), this.side - step, this.side + step);
      return Math.sign(next) * this.sweep(p, rx * Math.sign(next), 0, rz * Math.sign(next), Math.abs(next));
    }
    if (this.riding || this.aims || this.placed) {
      const end = this.sweep(p, rx, 0, rz, side);
      return dt === undefined ? end : clamp(damp(this.side, end, M.boomOut, dt), 0, end);
    }
    const reach = Math.max(.48, side);
    if (!side && (dt === undefined || this.side === 0) &&
      !this.phys.holds(reach + M.lensRadius, p, G_WORLD | G_PLATFORM | G_SHELL | G_VEIL)) return 0;
    // In landscape the lens rides over the right shoulder. Feel one body
    // width beyond that shoulder so it can tuck in before a corner hits
    // the boom. The portrait view starts centred.
    const margin = tall ? 0 : 2 * M.bodyRadius;
    let right = this.sweep(p, rx, 0, rz, reach + margin);
    if (right === reach + margin && side === reach && (dt === undefined || this.side >= 0))
      return dt === undefined ? side : Math.min(side, damp(this.side, side, M.boomOut, dt));
    let left = this.sweep(p, -rx, 0, -rz, reach);

    // A pendant at shoulder height can pinch both sides. Try a little
    // lower on the vertical segment already swept above the neck.
    const room = Math.max(left, right);
    if (room < M.lensRadius && p.y > floor + NECK + .15) {
      const high = p.y;
      p.y -= Math.min(high - floor - NECK, M.lensRadius - room);
      const r = this.sweep(p, rx, 0, rz, reach + margin), l = this.sweep(p, -rx, 0, -rz, reach);
      if (Math.max(r, l) > room + .14) { right = r; left = l; }
      else p.y = high;
    }
    const target = clamp(Math.min(side, right) + right - left - margin, -left, Math.min(reach, right));
    if (dt === undefined) return target;
    const rate = !tall && target < this.side ? 2 * M.boomOut : M.boomOut;
    // A post can change the preferred shoulder in one tick. Ease that
    // move at most half as fast as a run. Keep the collision limits last
    // so a real obstruction can always pull the shoulder in immediately.
    const step = .5 * M.runSpeed * dt;
    const wanted = this.cramped && !this.fights ? comes(this.side, target, rate, dt) : damp(this.side, target, rate, dt);
    const offset = clamp(tall && (this.fights || !this.cramped) ? wanted : clamp(wanted, this.side - step, this.side + step), -left, right);
    return Math.abs(offset) < .001 ? 0 : offset;
  }

  // The back of the camera rises when the player looks down. Probe above
  // the requested height as well, so a sloping ceiling lowers the shoulder
  // before the spring arm hits it. The chest is on the same capsule axis.
  private liftPoint(p: Vec, feet: Vec, pivot: number, pitch: number, over: number): void {
    // Only duck for a downward view the player asked for. The automatic
    // pitch adjustment can otherwise lower the shoulder while looking up.
    const down = -Math.max(pitch, this.pitch + this.shot.tilt);
    const lean = this.riding || this.aims || this.placed ? 0 : clamp(down / .12, 0, 1);
    const base = NECK - M.bodyRadius * lean;
    // (over his head it goes as near to the ceiling as it can: there is no way back from there that a slope could shut)
    const room = lerp(lerp(UNDER, 2 * M.bodyRadius, lean), CRAMPED.under, clamp(over / CRAMPED.over[1], 0, 1));
    p.x = feet.x; p.y = feet.y + Math.min(base, pivot); p.z = feet.z;
    // His head is up in an awning (a leap, a stall he stands on): the eye stays under it, or it would come out on top with the cloth between them.
    if (!this.riding) {
      const own = p.y - feet.y - WAIST, under = own > 0 ? this.phys.sweepBall(M.lensRadius, p.x, p.y - own, p.z, 0, 1, 0, own, G_VEIL) : own;
      if (under < own) { const neck = p.y; p.y += under - own; if (!this.phys.holds(M.lensRadius * .9, p, G_VEIL)) { p.y -= Math.min(under, GAP); return; } p.y = neck; }
    }
    const up = Math.max(0, pivot - base);
    p.y += Math.min(up, this.sweep(p, 0, 1, 0, up + room * lean, room));
  }

  private pivot(tall: boolean, rise = this.shot.rise): number { return (tall ? M.pivotTall : M.pivotWide) + rise + this.lift; }
  private boomAt(pitch: number, tall: boolean): number { return (tall ? M.boomTall : M.boomWide) * (1 + clamp(-pitch, -0.9, 1) * 0.28) * this.shot.boom; }
  /** Looking down from a moving umbrella, the shoulder alone clears
   * the landing but loses the man beneath it. Ease the last part of
   * the orbit out behind him. Resting inspection keeps its full arc. */
  private framedPitch(input = this.pitch): number {
    const aim = clamp(input + this.shot.tilt, -1.35, 1.3);
    if (!this.drifting || this.placed || this.aims || aim >= -.55) return aim;
    const down = -aim - .55;
    return lerp(aim, -.55 - down / (1 + 2.25 * down), this.drifting);
  }
  /** the whole boom at this window shape, as the player has it pitched */
  boom(aspect: number): number { return this.boomAt(this.framedPitch(), aspect < 1); }
  /** Where the lens would come to rest, turned this way: the same legs as update(), with no easing and no shake. */
  probe(feet: Vec, aspect: number, yaw: number, pitch: number, out: Vec, rise = this.shot.rise, beside?: number, over = this.over): number {
    const tall = aspect < 1, pivot = this.pivot(tall, rise + over), cp = Math.cos(pitch), boom = this.boomAt(pitch, tall);
    this.liftPoint(out, feet, pivot, pitch, over);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw), side = beside === undefined ? this.slide(out, feet.y, rx, rz, tall, undefined, over) : !beside ? 0 : Math.sign(beside) * this.sweep(out, rx * Math.sign(beside), 0, rz * Math.sign(beside), Math.abs(beside));
    out.x += rx * side; out.z += rz * side;
    const bx = Math.sin(yaw) * cp, by = -Math.sin(pitch), bz = Math.cos(yaw) * cp, free = this.sweep(out, bx, by, bz, boom);
    out.x += bx * free; out.y += by * free; out.z += bz * free;
    return free / boom;
  }

  /** how long the arm may be (m) all the way round from one turn to another, posts and all */
  round(feet: Vec, aspect: number, from: number, to: number, pitch: number): number {
    const boom = this.boomAt(pitch, aspect < 1), n = Math.max(1, Math.ceil(Math.abs(to - from) / 0.25)), last = { x: 0, y: 0, z: 0 }, e = this.tried;
    let least = boom;
    for (let i = 0; i <= n; i++) {
      least = Math.min(least, this.probe(feet, aspect, from + ((to - from) * i) / n, pitch, e) * boom);
      const n1 = { ...e }, clear = i ? this.open(last, n1) : 1;
      if (clear < 0.98) least = Math.min(least, this.probe(feet, aspect, from + ((to - from) * (i - 1 + Math.min(1, clear + 0.08))) / n, pitch, e) * boom);
      Object.assign(last, n1);
    }
    return least;
  }

  private get solid(): number { return G_WORLD | G_SHELL | (this.riding ? 0 : G_PLATFORM | G_VEIL); }
  /** where the picture towards a point begins: at the lens, or behind what is cut away. What is drawn of the way there is from here on */
  begins(p: Vec): Vec {
    const e = this.eye, { yaw, pitch } = this.look, x = p.x - e.x, y = p.y - e.y, z = p.z - e.z, ahead = Math.sin(pitch) * y - Math.cos(pitch) * (Math.sin(yaw) * x + Math.cos(yaw) * z);
    const u = this.behind && ahead > 1e-3 ? Math.min(1, this.near / ahead) : 0;
    return { x: e.x + x * u, y: e.y + y * u, z: e.z + z * u };
  }
  /** the nearest place where a lens that touches a wall is clear of it, on the side that the shoulder sees; null: there is none so near */
  private outOf(at: Vec): Vec | null {
    const hit = this.phys.world.projectPoint(at, false, undefined, groups(0xffff, this.solid));
    if (!hit) return null;
    const { point: p } = hit, s = this.shoulder, x = at.x - p.x, y = at.y - p.y, z = at.z - p.z, d = Math.hypot(x, y, z);
    if (d < 1e-4 || d > M.lensRadius + STEADY.brush) return null;
    const k = ((x * (s.x - p.x) + y * (s.y - p.y) + z * (s.z - p.z) < 0 ? -1 : 1) * (M.lensRadius + GAP)) / d, to = { x: p.x + x * k, y: p.y + y * k, z: p.z + z * k };
    return this.open(s, to) >= 1 ? to : null;
  }
  /** what stands between him and the lens is cut away: the picture begins behind it. (Beside him, a wall he is seen past stays as it is.) */
  private cutAway(feet: Vec): void {
    const e = this.eye, { yaw, pitch } = this.look, cp = Math.cos(pitch), ax = -Math.sin(yaw) * cp, ay = Math.sin(pitch), az = -Math.cos(yaw) * cp;
    /** how far before the lens the last thing between it and there ends (m); null: nothing is */
    const last = (p: Vec): number | null => {
      const x = e.x - p.x, y = e.y - p.y, z = e.z - p.z, l = Math.hypot(x, y, z);
      const hit = l < 1e-3 ? null : this.phys.cast(p.x, p.y, p.z, x / l, y / l, z / l, l, this.solid);
      // (who stands in a wall himself sees nothing)
      return hit && hit.t > 0.02 ? Math.max(0, -(x * ax + y * ay + z * az) * (1 - hit.t / l)) : null;
    };
    this.near = NEAR;
    const wall = this.phys.holds(M.lensRadius, e, this.solid) ? this.phys.world.projectPoint(e, false, undefined, groups(0xffff, this.solid)) : null;
    // (while it hurries in, his chest alone is enough: a ledge that goes past in a fall hides that first)
    const hub = last(this.hub), side = last(this.shoulder), chest = this.steady.hurried ? last({ x: feet.x, y: feet.y + 1.2, z: feet.z }) : null;
    this.behind = this.phys.holds(0.002, e, this.solid) || (hub !== null && side !== null) || chest !== null;
    if (!this.behind) { if (wall) this.near = NEAR * clamp(Math.hypot(e.x - wall.point.x, e.y - wall.point.y, e.z - wall.point.z) / M.lensRadius, CLOSEST / NEAR, 1); return; }
    let far = Math.max(hub ?? 0, chest ?? 0);
    for (const up of [0.35, 0.9, 1.5]) far = Math.max(far, last({ x: feet.x, y: feet.y + up, z: feet.z }) ?? 0);
    // (never into him: a wall may be as near to him as his own radius)
    const him = (feet.x - e.x) * ax + (feet.y + 0.9 - e.y) * ay + (feet.z - e.z) * az;
    this.near = Math.max(NEAR, Math.min(far + 0.05, him - M.bodyRadius + 0.02));
  }
  /** how much of the way from one place to another is open to the lens, 0 to 1 */
  private open(from: Vec, to: Vec): number {
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, l = Math.hypot(dx, dy, dz);
    return l < 1e-4 ? 1 : this.sweep(from, dx / l, dy / l, dz / l, l) / l;
  }
  /** How long the arm may be now, for what will be behind it in a moment, the way he goes and the picture turns: it has to be in by then. */
  private foresee(feet: Vec, aspect: number, pitch: number, len: number): number {
    const g = this.going, speed = Math.hypot(g.x, g.y, g.z);
    if (this.riding || this.aims || ((!this.bound || Math.abs(angDiff(this.yaw, this.bound.yaw)) < 0.05) && speed < 0.5 && Math.abs(g.yaw) < 0.2 && Math.abs(g.pitch) < 0.2)) { this.tuck = null; return len; }
    const p = { x: feet.x, y: feet.y + M.bodyRadius + M.bodyHalfHeight, z: feet.z }, falls = g.y < -3 && g.y > -20, last = AHEAD.at(-1)!;
    const down = (t: number): number => g.y * t - (falls ? 0.5 * M.gravityDown * t * t : 0), most = Math.hypot(g.x * last, down(last), g.z * last);
    // (as far as he can go himself: he does not go through the wall before him, or the ground he falls to)
    const way = most > 1e-3 ? this.phys.sweepBall(M.bodyRadius * 0.8, p.x, p.y, p.z, (g.x * last) / most, down(last) / most, (g.z * last) / most, most, G_WORLD | G_SHELL | G_PLATFORM) : 0;
    const { bound } = this, left = bound ? angDiff(this.yaw, bound.yaw) : 0;
    const round = (t: number): number => this.yaw + (bound ? clamp(left, -bound.rate * t, bound.rate * t) : g.yaw * t);
    let least = len, before = 0;
    this.tuck = null;
    const tilt = (t: number): number => clamp(pitch + g.pitch * Math.min(t, 0.3), -1.35, 1.3), seen = this.tried2;
    Object.assign(seen, this.steady.eye);
    for (const t of AHEAD) {
      const far = Math.hypot(g.x * t, down(t), g.z * t), k = far > 1e-3 ? Math.min(1, way / far) : 0, at = { x: feet.x + g.x * t * k, y: feet.y + down(t) * k, z: feet.z + g.z * t * k };
      const as = (side: number): number => this.probe(at, aspect, round(t), tilt(t), this.tried, this.shot.rise, side) * len;
      let arm = this.probe(at, aspect, round(t), tilt(t), this.tried) * len;
      // (turning, a post may slip through between one look ahead and the next: so along the way from one to the other as well)
      if ((bound ? Math.abs(left) > 0.3 : Math.abs(g.yaw) > 1) && t > before) {
        const e = this.tried, n = { ...e }, clear = this.open(seen, n);
        if (clear < 0.98) {
          const m = before + (t - before) * Math.min(1, clear + 0.05), u = far > 1e-3 ? (k * m) / t : 0, there = this.probe({ x: feet.x + g.x * t * u, y: feet.y + down(t) * u, z: feet.z + g.z * t * u }, aspect, round(m), tilt(m), e) * len;
          least = Math.min(least, there + 0.08 * STEADY.push * m * m);
        }
        Object.assign(seen, n); before = t;
      }
      if (arm < len - 0.1) arm = Math.max(arm, as(this.side));
      // (short at either shoulder: a step to the middle may be all it takes, if there is the time for that)
      if (arm + 0.08 * STEADY.push * t * t < least && Math.abs(this.side) > 0.02) for (const in_ of [0.7, 0.35, 0]) {
        const there = Math.abs(this.side) * in_, free = Math.abs(this.side) - there < .5 * M.runSpeed * t ? as(Math.sign(this.side) * Math.max(there, 1e-6)) : 0;
        if (free > arm + 0.4) { arm = free; this.tuck = Math.min(this.tuck ?? Infinity, there); if (free > len - 0.1) break; }
      }
      // what it can still do in that time
      least = Math.min(least, arm + 0.08 * STEADY.push * t * t);
    }
    // (what may come does not put the lens in his coat: that waits until it is there. In a fall the camera must know, to turn to where there is room: move/fall-cam.ts)
    return falls ? least : Math.max(least, Math.min(len, 1.1));
  }

  /** No room where the arm would put it, only the inside of his coat: the nearest free place round him, at the height of his hat, from where one sees him. It stays with the side it has taken.
   *  (Goods and awnings may lie on the way there, as when he stands on a stall among them. A wall may not) */
  private aside(e: Vec, feet: Vec, least: number): boolean {
    const a = Math.atan2(e.x - feet.x, e.z - feet.z), y = Math.max(e.y, feet.y + 1.75), { hub } = this;
    for (const more of [0, 0.5, 1.1]) for (const turn of [this.step, ...ASIDE]) {
      const far = least + more, p = { x: feet.x + Math.sin(a + turn) * far, y, z: feet.z + Math.cos(a + turn) * far }, dx = p.x - hub.x, dy = p.y - hub.y, dz = p.z - hub.z, d = Math.hypot(dx, dy, dz);
      if (this.phys.sweepBall(M.lensRadius, hub.x, hub.y, hub.z, dx / d, dy / d, dz / d, d, G_WORLD | G_SHELL | G_PLATFORM) < d || this.phys.holds(M.lensRadius, p, G_WORLD | G_SHELL | G_PLATFORM | G_VEIL) || !this.free(p, feet)) continue;
      this.step = turn; Object.assign(e, p); return true;
    }
    return false;
  }
  /** In a fight, with nobody picked out: he stands somewhere and has been out of the picture for some time, as among the goods on a stall, and there still is no room behind him */
  private stands(dt: number, feet: Vec, aspect: number): boolean {
    const still = dt > 0 && Math.hypot(feet.x - this.stood.x, feet.y - this.stood.y, feet.z - this.stood.z) < 0.4 * dt; Object.assign(this.stood, feet);
    if (!still || this.riding || this.pitch > KEEP.up) { this.unseen = 0; return false; }
    if (this.unseen < KEEP.after) this.unseen = this.sees(feet, aspect) ? 0 : this.unseen + dt; else if (this.arm > KEEP.near) this.unseen = 0;
    return this.unseen >= KEEP.after;
  }
  private readonly stood: Vec = { x: 0, y: 0, z: 0 }; private unseen = 0;
  /** is nothing between there and his chest and head? */
  private free(p: Vec, feet: Vec): boolean { return [1.2, 1.6].every((up) => { const x = feet.x - p.x, y = feet.y + up - p.y, z = feet.z - p.z, d = Math.hypot(x, y, z); return d <= M.bodyRadius || !this.phys.cast(p.x, p.y, p.z, x / d, y / d, z / d, d - M.bodyRadius, G_WORLD | G_PLATFORM | G_SHELL | G_VEIL); }); }
  private step = 0; /** it stands in such a place */ private beside = false;
  /** What the lens is asked to look at is turned to him, no more than it has to be for his chest and head to be in the picture; and let go again more slowly. How it gets there is steady.ts's: it starts and stops softly */
  private holds(dt: number, e: Vec, feet: Vec, aspect: number, up: number, keeps: boolean): void {
    const { held: h } = this, x = feet.x - e.x, z = feet.z - e.z, flat = Math.hypot(x, z), tv = ((aspect < 1 ? FOV_TALL : FOV_WIDE) * Math.PI) / 360;
    // from how far to how far it may be turned for him to be in the picture: outside of that it goes there, inside it lets go. In his coat it stays as it is
    const to = (v: 'yaw' | 'pitch', off: number, room: number): void => { const at = clamp(h[v], off - room, off + room); h[v] = at !== h[v] ? h[v] + clamp(at - h[v], -KEEP.rate * dt, KEEP.rate * dt) : clamp(h[v] * Math.exp(-KEEP.back * dt), off - room, off + room); };
    if (dt <= 0 || (keeps && this.off(e, feet) <= CLEAR)) return;
    // (his chest in the lower part of the picture)
    to('pitch', keeps ? Math.atan2(feet.y + 1.35 - e.y, Math.max(flat, 0.05)) - up : 0, keeps ? KEEP.room * tv : 9);
    // (the shorter way from where it looks now, which is not always the shorter one from where the arm looks. And right over him there is no left and right)
    if (Math.abs(h.yaw) > Math.PI + 0.5) h.yaw -= 2 * Math.PI * Math.sign(h.yaw);
    to('yaw', keeps ? h.yaw + angDiff(this.yaw + h.yaw, Math.atan2(-x, -z)) : 0, keeps && flat > 0.25 ? KEEP.room * Math.atan(Math.tan(tv) * aspect) : 9);
  }
  /** it is on a way of its own out of a cramped place */
  private get cramped(): boolean { const { out } = this; return out.down !== 0 || out.over !== 0 || out.peek !== 0 || out.near < Infinity; }
  /** is he in the picture there is now? */
  sees(feet: Vec, aspect: number): boolean { return this.off(this.eye, feet) > CLEAR && this.shows(this.eye, this.look.yaw, this.look.pitch, feet, aspect); }

  /** are the hero's chest and head in the picture from there, with nothing before them? */
  private shows(e: Vec, yaw: number, pitch: number, feet: Vec, aspect: number, spare = 0): boolean {
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), tv = Math.tan(((aspect < 1 ? FOV_TALL : FOV_WIDE) * Math.PI) / 360), x = feet.x - e.x, z = feet.z - e.z;
    for (const up of [1.2, 1.6]) {
      const y = feet.y + up - e.y, ahead = -sy * cp * x + sp * y - cy * cp * z, d = Math.hypot(x, y, z);
      if (ahead < 0.1 || Math.abs(cy * x - sy * z) > (0.92 - spare) * ahead * tv * aspect || Math.abs(sy * sp * x + cp * y + cy * sp * z) > (0.95 - spare) * ahead * tv) return false;
      if (d > M.bodyRadius && this.phys.cast(e.x, e.y, e.z, x / d, y / d, z / d, d - M.bodyRadius, G_WORLD | G_PLATFORM | G_SHELL | G_VEIL)) return false;
    }
    return true;
  }
  private readonly tried: Vec = { x: 0, y: 0, z: 0 }; /** the side a look ahead asks about */ private tries = 0;
  /** the search that is going on, where and how he and the picture stood at the last one, for how long that has held (s), and whether it only waits for him to come out behind a post */
  private looking: Generator<void, Out> | null = null; private seenAt = ''; private same = 0; private waits = false;
  /** In a fight: where else the lens could be when there is no room for it here, the least it has to turn */
  private wayRound(feet: Vec, aspect: number): Out {
    const none = NONE, pitch = this.framedPitch(), room = (down: number, round: number): number => {
      const yaw = this.yaw + round, tilt = Math.min(pitch, Math.max(CRAMPED.floor, pitch - down)); this.probe(feet, aspect, yaw, tilt, this.tried, this.shot.rise, undefined, 0);
      return this.shows(this.tried, yaw, tilt, feet, aspect) ? this.off(this.tried, feet) : Math.min(0.6, 0.4 * this.off(this.tried, feet));
    };
    const had = room(0, 0), begun = this.out.down !== 0 || this.out.round !== 0;
    if (this.riding || this.aims || this.placed || had >= (begun ? CRAMPED.enough : CRAMPED.least)) { this.hid = 0; return none; }
    // (a post they walk past is no reason to turn: only one they stay behind)
    if (!begun && this.off(this.eye, feet) > CRAMPED.least && (this.hid += CRAMPED.every) < CRAMPED.post) return none;
    let best = none, least = Infinity, most = 0;
    const still = this.orbitWait === 0;
    for (const down of CRAMPED.down) for (const round of still ? CRAMPED.round : [0]) for (const s of round ? [1, -1] : [1]) {
      const r = Math.min(room(down, round * s), CRAMPED.enough), cost = round + down * 1.6;
      // (what is begun is gone on with; and where nothing is enough, the most there is)
      if (r > most + 0.05 || (r > most - 0.05 && cost - (this.out.round * s > 0 ? 0.3 : 0) < least)) { most = Math.max(most, r); least = cost; best = { ...none, down: Math.min(0, Math.max(CRAMPED.floor - pitch, -down)), round: round * s }; }
    }
    return best;
  }
  /** Where else the lens could be when there is no room for it here, without a turn: looking down on him from higher up, or over his head and looking down as far as it takes to see his head and shoulders, and no farther.
   *  Where the ceiling is too low for that as well he is not drawn (`heroShown`), and one sees what he sees. Whoever looks up on purpose is left to it */
  private *wayOut(feet: Vec, aspect: number): Generator<void, Out> {
    const none = NONE, pitch = this.framedPitch(), e = this.tried, { out } = this;
    let done = 0; const room = (tilt: number, over: number): number => { done++; this.probe(feet, aspect, this.yaw, tilt, e, this.shot.rise, undefined, over); return this.off(e, feet); }, seen = (tilt: number, spare = 0): boolean => this.shows(e, this.yaw, tilt, feet, aspect, spare);
    const begun = out.down !== 0 || out.over !== 0 || out.near < Infinity, had = room(pitch, 0), clear = had >= (begun ? CRAMPED.enough : CRAMPED.least) && seen(pitch) && !this.failed(none);
    if (this.riding || this.aims || this.placed || clear) { this.hid = 0; return none; }
    // (a post they walk past is no reason to go up: only one they stay behind)
    const walks = this.orbitWait >= CRAMPED.idle; if (!begun && (walks || had > CLEAR) && this.off(this.eye, feet) > CRAMPED.least && this.off(this.eye, feet) < CRAMPED.anew && (this.hid += CRAMPED.every) < (walks ? CRAMPED.post : CRAMPED.brief)) { this.waits = true; return none; }
    let best = none, most = 0, least = Infinity;
    // (what is begun is gone on with, unless something else is clearly better)
    const tight = (off: number): number => CRAMPED.close * Math.max(0, CRAMPED.least - off);
    for (const down of [0, 0.2, 0.35, 0.5, 0.7, 1.05]) {
      if (done >= CRAMPED.probes) { done = 0; yield; }
      const tilt = Math.min(pitch, Math.max(CRAMPED.floor, pitch - down)), same = begun && !out.over && out.near === Infinity && Math.abs(tilt - pitch - out.down) < 0.01, far = room(tilt, 0); if (far > most) most = far;
      const cost = pitch - tilt + tight(far) - (same ? 0.15 : 0); if (cost < least && far >= CRAMPED.shown - (same ? 0.03 : 0) && seen(tilt) && !this.failed({ ...none, down: tilt - pitch })) { const it = { ...none, down: tilt - pitch }; if (this.stays(feet, aspect, tilt)) { least = cost; best = it; } else /* (and that holds while he stands: from another place it looked good again) */ this.vain.push(it); }
    }
    if (least <= CRAMPED.mild) return best;
    // nearer on the same line, and the picture tilted to him
    yield; done = 1; const whole = this.probe(feet, aspect, this.yaw, pitch, e, this.shot.rise, undefined, 0) * this.boomAt(pitch, aspect < 1), end = { ...e }, cp = Math.cos(pitch);
    for (const arm of CRAMPED.near) {
      if (arm > whole) continue; const back = whole - arm; e.x = end.x - Math.sin(this.yaw) * cp * back; e.y = end.y + Math.sin(pitch) * back; e.z = end.z - Math.cos(this.yaw) * cp * back; if (this.off(e, feet) <= CLEAR + 0.03) break;
      for (let k = 0; k * CRAMPED.by <= CRAMPED.peek; k++) for (const s of k ? [1, -1] : [1]) { const peek = k * s * CRAMPED.by, cost = 0.2 + k * CRAMPED.by + tight(this.off(e, feet)) - (arm === out.near ? 0.15 : 0); if (cost < least && this.shows(e, this.yaw, pitch + peek, feet, aspect) && !this.failed({ ...none, near: arm, peek })) { least = cost; best = { ...none, near: arm, peek }; } }
    }
    // over his head: the picture alone tilts, so that the lens keeps what little room there is behind him; and where that is not enough, the arm with it
    const own = out.side || (this.side < -0.05 ? -1 : 1);
    if (this.pitch <= CRAMPED.up) for (const alone of [true, false]) for (const over of CRAMPED.over) for (const side of over ? [own, -own] : [0]) {
      const same = begun && over === out.over && side === out.side && alone === !!out.peek, clear = CLEAR + (same ? 0.003 : 0.006); if (done >= CRAMPED.probes) { done = 0; yield; } this.tries = side;
      if (!alone || room(pitch, over) > clear) for (let tilt = Math.min(pitch, 0); ; tilt = Math.max(CRAMPED.steep, tilt - CRAMPED.by)) {
        const cost = pitch - tilt + over * 0.4 + (side === own ? 0 : 0.1) - (same ? 0.15 : 0); if (cost >= least) break;
        /* (only as far down as it looks already may he be at the very edge of the picture: less far down it found him there, let go, lost him from it and came down again, 18 degrees every second and a third for as long as he stood) */
        const kept = same && tilt - pitch <= (out.down || out.peek) + 0.01; if ((alone || room(tilt, over) > clear) && seen(tilt, kept ? 0 : CRAMPED.spare)) { const it = alone ? { ...none, over, side, peek: tilt - pitch } : { ...none, down: tilt - pitch, over, side }; if (!this.failed(it)) { least = cost; best = it; break; } }
        if (tilt <= CRAMPED.steep) break; if (done >= CRAMPED.probes) { done = 0; this.tries = 0; yield; this.tries = side; }
      }
      this.tries = 0;
    }
    if (least < Infinity) return best; if (begun && this.vain.length) return out; // (nothing else is left: it stays where it is, and still)
    for (const over of CRAMPED.over) if (over && room(pitch, over) > CLEAR + (over === out.over ? 0.01 : 0.03)) return { ...none, over };
    return most > CLEAR ? best : { ...none, over: CRAMPED.over[2] };
  }

  /** looking down so much he is in the picture from the side of him it is on now: 0 more. Or only a little farther down: so much more (rad). Or `both`: then on the way it may go that little too far, and is there sooner */
  private falls(feet: Vec, aspect: number, down: number, had: number): { more: number; both: boolean } {
    const own = this.framedPitch(), e = this.tried, seen = (more: number): boolean => { const tilt = Math.max(CRAMPED.steep, own + down - more); this.probe(feet, aspect, this.yaw, tilt, e, this.shot.rise, this.side, this.out.over); return this.off(e, feet) > CLEAR && this.shows(e, this.yaw, tilt, feet, aspect); };
    const here = seen(0), lower = seen(CRAMPED.more); return { more: /* (once it is needed it stays: it moves the shoulder too, and on and off it nodded) */ had || (!here && lower ? CRAMPED.more : 0), both: here && lower };
  }

  /**
   * @param feet the hero's feet
   * @param follow the hero's heading and level speed: the camera drifts behind a runner who leaves it alone
   * @param move movement input, including when a wall or train stops the hero
   */
  update(dt: number, feet: Vec, aspect: number, follow?: { facing: number; speed: number; onFoot?: boolean }, move?: { x: number; y: number }): void {
    const fresh = this.fresh;
    const canopy = this.gliding && !this.aims && !this.placed ? smooth(.48, 1.04, -this.pitch - this.shot.tilt) : 0;
    this.canopy = fresh ? canopy : damp(this.canopy, canopy, 10, dt);
    if (this.canopy < .001) this.canopy = 0;
    if (fresh) {
      this.fresh = false;
      Object.assign(this.feet, feet);
      this.going.was = this.yaw;
    }
    this.t += dt;
    this.idle += dt;
    // (a fight's own turn waits until the stick rests, and one in progress ends on the first moving frame: he walks where the picture looks)
    this.orbitWait = Math.max(0, this.orbitWait - dt);
    const moving = !!(move?.x || move?.y);
    // Travel is relative to this yaw. Chasing his facing while he holds
    // right turns a straight crossing into a circle. Allow small stick drift.
    this.sideWait = move && (Math.abs(move.x) > .04 || move.y < 0) ? SIDE_WAIT : Math.max(0, this.sideWait - dt);
    if (moving) { this.orbitWait = Math.max(CRAMPED.idle, this.orbitWait); if (this.out.round) this.out = { ...this.out, round: 0 }; }
    if (dt > 0) {
      const g = this.going, k = 1 - Math.exp(-20 * dt), far = Math.hypot(feet.x - this.feet.x, feet.y - this.feet.y, feet.z - this.feet.z) > Math.max(1.5, STEADY.jump * dt);
      for (const a of ['x', 'y', 'z'] as const) g[a] = far ? 0 : g[a] + ((feet[a] - this.feet[a]) / dt - g[a]) * k;
      g.yaw = far ? 0 : g.yaw + (angDiff(g.was, this.yaw) / dt - g.yaw) * k; g.was = this.yaw;
      const drift = this.gliding && !this.placed && !this.aims ? smooth(.2, 1.25, Math.hypot(g.x, g.y, g.z)) : 0;
      this.drifting = damp(this.drifting, drift, 11, dt);
      if (this.drifting < .001) this.drifting = 0;
    }
    // how steep the ground is they run on (a fall or a jump is not ground): down a stair the lens looks down it, not out over it
    const run = Math.hypot(feet.x - this.feet.x, feet.z - this.feet.z), up = feet.y - this.feet.y;
    this.slope = damp(this.slope, run > 1e-3 && run < 1 && Math.abs(up) < run ? up / run : 0, 2.5, dt);
    Object.assign(this.feet, feet);
    if (follow && this.idle > FOLLOW_IDLE && follow.speed > 3) {
      this.level = null;
      const d = angDiff(this.yaw, follow.facing + Math.PI);
      if (!this.sideWait && Math.abs(d) < 0.76 * Math.PI) this.yaw += d * Math.min(1, dt * 0.9);
      this.pitch = damp(this.pitch, -0.1 + clamp(this.slope, -0.7, 0.4) * 0.55, Math.abs(this.slope) > 0.15 ? 1.6 : 0.5, dt);
    } else if (follow?.onFoot && this.idle > FOLLOW_IDLE && !this.sideWait && !this.aims && !this.outlook &&
      !this.gliding && !this.riding && !this.placed && Math.abs(angDiff(this.yaw, follow.facing + Math.PI)) < .7) {
      // A thumb just off centre can spend two seconds descending one
      // flight. Tip the view towards the next landing without steering.
      const descent = smooth(.12, .52, -this.slope);
      if (this.level === null && descent > 0 && follow.speed > .8 && this.pitch > -.46 && this.pitch < .38) this.level = this.pitch;
      if (this.level !== null) {
        const aim = this.level - (this.level + .46) * descent;
        this.pitch += clamp(damp(this.pitch, aim, 4, dt) - this.pitch, -1.1 * dt, 1.1 * dt);
        if (!descent && Math.abs(this.pitch - this.level) < .001) { this.pitch = this.level; this.level = null; }
      }
    } else this.level = null;
    const o = this.outlook;
    this.lift = damp(this.lift, (o?.lift ?? 0) * (aspect < 1 ? 1 : 0.5), 1.2, dt); // (a wide picture has less room below)
    if (o && this.idle > FOLLOW_IDLE) {
      this.yaw += angDiff(this.yaw, o.yaw) * Math.min(1, dt * 1.1);
      this.pitch = damp(this.pitch, -0.15 * o.lift, 0.8, dt);
    }
    const tall = aspect < 1;
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const s = this.trauma * this.trauma;
    const n = (o: number) => vnoise(this.t * 34 + o, o * 7.3) * 2 - 1;

    const { fights } = this;
    this.outT -= dt;
    if (fights) { this.looking = null; this.seenAt = ''; if (this.outT <= 0) { this.outT = CRAMPED.every; this.out = this.wayRound(feet, aspect); } } else {
      const now = `${feet.x.toFixed(2)} ${feet.y.toFixed(2)} ${feet.z.toFixed(2)} ${this.yaw.toFixed(2)} ${this.pitch.toFixed(2)} ${this.shot.tilt.toFixed(2)} ${aspect.toFixed(2)}`;
      if (now !== this.vainAt) { this.vainAt = now; this.vain = []; this.lost = 0; } this.lost = this.sees(feet, aspect) ? 0 : this.lost + dt; if (this.lost > CRAMPED.vain) { this.lost = 0; this.vain.push(this.out); this.looking = null; this.outT = 0; this.seenAt = ''; }
      if (!this.looking && this.outT <= 0 && (now !== this.seenAt || (this.same += CRAMPED.every) >= CRAMPED.again || !this.sees(feet, aspect))) { this.waits = false; this.same = 0; this.seenAt = now; this.looking = this.wayOut({ ...feet }, aspect); } else if (!this.looking && this.outT <= 0) this.outT = CRAMPED.every;
      /* (three portions in one picture while he is out of it: it was 0.1 s late) */ let found = this.looking?.next(); for (let i = /* (at 30 pictures a second twice as many, or it takes twice as long) */ dt > 0.025 ? -3 : 0; i < 2 && found && !found.done && !this.sees(feet, aspect); i++) found = this.looking!.next();
      if (found?.done) { this.looking = null; this.outT = CRAMPED.every; this.out = found.value; if (this.waits) this.seenAt = ''; }
    }
    /* (the last bit of a tilt comes slowly: till he is in the picture it wants a little more. And there it stays, by its own reckoning of what is seen from there, or that little lower: asked of each picture whether he was in it, it nodded at him for ever) */
    const { down } = this.out, sees = this.sees(feet, aspect); if (down && !fights && (Math.abs(this.short.at - down) > 1e-6 || (!sees && this.t > this.short.next))) this.short = { at: down, ...this.falls(feet, aspect, down, Math.abs(this.short.at - down) > 1e-6 ? 0 : this.short.more), next: this.t + CRAMPED.every, until: Math.abs(this.short.at - down) > 1e-6 ? this.t + 0.6 : this.short.until }; if (!down) this.short.at = 0;
    /* (it has found another way out: the last one is done with at once. It dragged on for two seconds, and the picture with it) */ const other = !fights && this.cramped;
    this.relief = (down || other) && !fights ? comes(this.relief, down - (!down ? 0 : !sees && (this.relief > down + 0.005 || (this.short.both && this.t < this.short.until)) ? CRAMPED.more : this.short.more), CRAMPED.go, dt, this.heroShown ? CRAMPED.pace : CRAMPED.blind) : damp(this.relief, down, down ? CRAMPED.fight : CRAMPED.back, dt);
    this.over = this.out.over || other ? comes(this.over, this.out.over, CRAMPED.go, dt) : damp(this.over, 0, CRAMPED.back, dt); if (!this.out.over && this.over < 1e-3) this.over = 0;
    this.cap = this.out.near < Infinity ? damp(Math.min(this.cap, Math.max(this.arm, this.out.near)), this.out.near, CRAMPED.go, dt) : Infinity; this.peek = this.out.peek || other ? comes(this.peek, this.out.peek, CRAMPED.go, dt) : damp(this.peek, 0, CRAMPED.back, dt);
    /* (but not off a place beside him that it has found: from there he is seen) */ if (this.out.round && (this.beside || !this.fights)) this.out = { ...this.out, round: 0 };
    if (this.out.round && this.orbitWait === 0) { const turn = this.out.round * (1 - Math.exp(-4 * dt)); this.yaw += turn; this.out = { ...this.out, round: this.out.round - turn }; }
    const own = this.framedPitch(), pitch = Math.min(own, Math.max(fights ? CRAMPED.floor : CRAMPED.steep, own + this.relief)), pivot = this.pivot(tall, this.shot.rise + this.over);
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw), cp = Math.cos(pitch);
    const fx = -Math.sin(this.yaw) * cp, fy = Math.sin(pitch), fz = -Math.cos(this.yaw) * cp;

    if (dt > 0) { const g = this.going, r = (pitch - g.wasPitch) / dt; g.pitch = Math.abs(r) > 12 ? 0 : g.pitch + (r - g.pitch) * (1 - Math.exp(-20 * dt)); g.wasPitch = pitch; }

    // up to the look point, then out to the shoulder: in at once, out with ease
    const e = this.to;
    this.liftPoint(e, feet, pivot, pitch, this.over);
    const beside = this.side;
    // Start at the requested shot if it's available. The fight director
    // and the search in a tight corner both need the spring right away.
    const ready = fresh && !fights && !this.looking && !this.cramped;
    this.side = this.slide(e, feet.y, rx, rz, tall, ready ? undefined : dt);
    if (this.tuck !== null && Math.abs(this.side) > this.tuck) { const step = .5 * M.runSpeed * dt; this.side = clamp(Math.sign(this.side) * this.tuck, beside - step, beside + step); }
    Object.assign(this.hub, e);
    const out = (side: number): void => { e.x = this.hub.x + rx * side; e.z = this.hub.z + rz * side; };

    // the boom, aimed at the place the shaken lens wants; looking up pulls it in, looking down lets it out
    const boom = this.boomAt(pitch, tall);
    const bx = -fx * boom, by = -fy * boom, bz = -fz * boom;
    const len = Math.hypot(bx, by, bz), back = (): number => this.sweep(e, bx / len, by / len, bz / len, len);
    out(this.side);
    let room = back();
    // (it does not step out behind a post he has just gone by: it waits where it is until there is room there too)
    if (room < len - 0.1 && Math.abs(this.side) > Math.abs(beside) + 1e-4 && this.side * beside >= 0 && !this.riding && !this.aims && !this.placed) {
      out(beside);
      const stay = back();
      if (stay > room + 0.2) { this.side = beside; room = stay; } else out(this.side);
    }
    Object.assign(this.shoulder, e);
    const free = Math.min(room, this.cap, this.foresee(feet, aspect, pitch, len));
    const eased = !fights && !this.riding && !this.aims && !this.placed && (this.cramped || !this.heroShown) ? comes(this.arm, free, M.boomOut * this.shot.haste, dt, this.heroShown ? CRAMPED.arm : CRAMPED.blind) : damp(this.arm, free, M.boomOut * this.shot.haste, dt);
    const recover = moving && !this.riding && !this.aims && !this.placed;
    // While the obstruction has the lens in the Courier's coat, let the
    // boom follow a receding surface at running speed. Return to the
    // spring as soon as there is room to draw the Courier again.
    const opening = recover && this.armCrowded ? Math.max(eased, this.arm + M.runSpeed * dt) : eased;
    this.arm = ready ? free : Math.min(free, opening);
    e.x += (bx / len) * this.arm; e.y += (by / len) * this.arm; e.z += (bz / len) * this.arm;
    const lens = this.steady;
    // (where it should be he is seen: on its way there it does not slip into his coat, which would take him out of the picture)
    const least = CLEAR + 0.01, keeps = !this.aims && !this.placed && (this.keeps || (fights && this.stands(dt, feet, aspect))); this.keeps = this.fights = false;
    this.beside = keeps && this.off(e, feet) < least + 0.02 && this.aside(e, feet, least + 0.15); if (!this.beside) this.step = 0;
    const shown = this.clear && this.off(e, feet) > least;
    this.holds(dt, fresh ? e : lens.eye, feet, aspect, pitch, keeps); const { held } = this;
    // The spring accepts a swipe immediately. Give it the same arc as
    // the boom, or the last part of a fast swipe overshoots and rebounds.
    if (this.drifting && this.thumb.pitch) this.thumb.pitch = own - this.framedPitch(this.pitch - this.thumb.pitch);
    lens.step(dt, e, this.yaw + held.yaw, clamp(pitch + held.pitch + this.peek, -1.4, 1.4), feet, this.shoulder, this.hub, this.thumb, (p) => this.open(this.shoulder, p), this.behind || free < len - 0.05, (at) => {
      const d = this.off(at, feet);
      if (!shown || d >= least || d < 1e-3) return null;
      const y = clamp(at.y, feet.y + M.bodyRadius, feet.y + NECK), k = least / d, p = { x: feet.x + (at.x - feet.x) * k, y: y + (at.y - y) * k, z: feet.z + (at.z - feet.z) * k };
      return this.open(at, p) >= 1 ? p : null;
    }, (at) => this.outOf(at));
    this.clear = this.off(lens.eye, feet) >= CLEAR;
    this.thumb.yaw = this.thumb.pitch = 0;
    Object.assign(this.eye, lens.eye);
    // (a shake is no jolt, it is meant: it comes on top, and keeps out of the walls as well)
    if (s > 1e-4) {
      const p = { x: lens.eye.x + n(41) * s * 0.12, y: lens.eye.y + n(51) * s * 0.12, z: lens.eye.z }, k = this.open(lens.eye, p);
      for (const a of ['x', 'y', 'z'] as const) this.eye[a] = lerp(lens.eye[a], p[a], k);
    }
    this.armCrowded = recover && (this.armCrowded || eased >= free) && !this.heroShown;

    const gone = Math.exp(-11 * dt);
    this.kicked.yaw *= gone; this.kicked.pitch *= gone; this.punched *= Math.exp(-8 * dt);
    // (down the sights it looks where the player points, and nowhere else)
    if (this.aims) lens.face(this.yaw, pitch);
    this.look.yaw = lens.yaw + n(11) * s * 0.045 + this.kicked.yaw;
    this.look.pitch = lens.pitch + n(1) * s * 0.045 + this.kicked.pitch;
    // From this lower shoulder the tall frame has enough room to tilt
    // down past him to the net. Ease out of it as a wall reels him in.
    if (this.drifting) {
      const arc = own - clamp(this.pitch + this.shot.tilt, -1.35, 1.3);
      this.look.pitch -= arc * (tall ? .57 : .31) * smooth(M.glideBoomNear, M.glideBoomFar, this.arm);
    }
    this.roll = n(31) * s * 0.05;
    this.fov = lerp(FOV_WIDE, FOV_TALL, tall ? 1 : 0) + this.speedFov + this.punched;
    // Pulling out of a dive, his body still drops several metres while the
    // arm comes round. Follow the chest with the lens alone near the lower
    // edge. Leave the arm, the controls and a deliberate look untouched.
    if (this.placed || this.aims) this.catchTilt = 0;
    else if (this.catchTilt) {
      // Keep the current framing for the swipe itself. Unwind as the
      // cloth checks his fall, even if the player is still turning.
      const hold = this.gliding ? smooth(8, 16, -this.going.y) * smooth(.3, .06, this.handsOff) : 0;
      this.catchTilt = Math.max(0, this.catchTilt - dt * .85 * (1 - hold));
    }
    if (this.drifting && this.gliding && this.going.y < -7 && this.handsOff > .17 && !this.placed && !this.aims) {
      const ahead = (this.eye.x - feet.x) * Math.sin(this.look.yaw) + (this.eye.z - feet.z) * Math.cos(this.look.yaw);
      if (ahead > 1.6) {
        const angle = Math.atan2(feet.y + 1.28 - this.eye.y, ahead);
        const low = this.look.pitch - angle - Math.atan(.32 * Math.tan(this.fov * Math.PI / 360));
        if (low > 0) this.catchTilt = Math.max(this.catchTilt, Math.min(.22, low * low / (low + .09)) * this.drifting *
          smooth(7, 14, -this.going.y) * smooth(1.6, 4, ahead) * smooth(.17, .37, this.handsOff));
      }
    }
    this.look.pitch -= this.catchTilt;
    // The near plane is perpendicular to this frame's look. Using the
    // previous turn here leaves a strip of roof across his face mid-swipe.
    this.cutAway(feet);
  }
}
