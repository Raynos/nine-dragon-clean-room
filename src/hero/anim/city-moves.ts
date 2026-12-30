// The body on walls, lips and in water, in the dash in the air and at the edge of a deadly drop: what src/move/climber.ts
// does, drawn. Each is a whole pose laid over the animator's own by how much it has him.
import { Vector3 } from 'three/webgpu';
import { clamp, lerp, ss } from '../rng';
import type { Rig, Side } from '../skeleton';
import type { HeroState } from '../state';
import { Pose, type Solver } from './pose';

const SIDES: Side[] = ['L', 'R'];
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
const _v = new Vector3(), _w = new Vector3();
const OVER_EDGE = new Vector3(0, -.35, .94).normalize();
/** Full arm cycles per metre along a ledge. */
const CYCLES = 1.3;
/** Travel from one plant to the next by the same foot, in body-scale metres. */
const VERTICAL = 1.52, LATERAL = 3;
/** how fast each has him, and lets him go (1/s) */
const IN = { wallrun: 52, hang: 20, mantle: 26, airdash: 30, swim: 7 } as const, OUT = { wallrun: 14, hang: 16, mantle: 14, airdash: 12, swim: 6 } as const;
type Mode = keyof typeof IN;
const MODES = Object.keys(IN) as Mode[];

export class CityMoves {
  private readonly w: Record<Mode, number> = { wallrun: 0, hang: 0, mantle: 0, airdash: 0, swim: 0 };
  private wEdge = 0;
  private wFall = 0;
  private tuck = 0;
  private t = 0;
  /** the stride on a wall, the hands along a lip (turns) */
  private stride = 0; private along = 0; private travel = 0;
  private side = 0; private up = false;
  private running = false;
  private gap = .37;
  private grade = 0;
  private readonly from = new Vector3();
  private readonly tmp = new Pose();
  private readonly lip = { x: 0, y: 1.9, z: 0.37, grade: 0 };
  private runningStep = false;
  private rail = 0;
  private held = 0;
  private arriving = 0;
  private swing = 0;
  private readonly loose = { L: 0, R: 0 };
  private readonly depth = { L: 0, R: 0 };
  private over = 0;
  private hanging = 0;
  private readonly rest: Record<Side, Vector3>;

  constructor(private readonly S: Solver, rig: Rig, private readonly s: number) {
    const P = rig.restPos, id = rig.id;
    this.rest = { L: P[id.toeL].clone().sub(P[id.footL]), R: P[id.toeR].clone().sub(P[id.footR]) };
  }

  pose(dt: number, st: HeroState, p: Pose): void {
    this.t += dt;
    const m = st.mode, sin = Math.sin(st.facing), cos = Math.cos(st.facing);
    for (const k of MODES) this.w[k] = damp(this.w[k], m === k ? 1 : 0, m === k ? IN[k] : OUT[k], dt);
    if (m === 'wallrun' && st.wall) {
      const { x, y, z } = st.pos, a = this.from;
      this.side = st.wall.side; this.up = st.wall.up;
      this.gap = clamp(st.wall.gap ?? .37, .27, .7);
      this.grade = clamp(st.vel.y / Math.max(4, Math.hypot(st.vel.x, st.vel.z)), -.42, .42);
      const d = this.up ? y - a.y : (x - a.x) * sin + (z - a.z) * cos;
      // Bring the near boot down first, leaving the last eighth of the
      // cycle to reach the wall. Straight up, lift the knee higher first.
      if (!this.running) this.stride = this.up ? .68 : this.side > 0 ? .875 : .375;
      else this.stride += Math.max(0, d) / (this.s * (this.up ? VERTICAL : LATERAL));
      this.running = true;
      a.set(x, y, z);
    } else this.running = false;
    if ((m === 'hang' || m === 'mantle') && st.lip) {
      const dx = st.lip.x - st.pos.x, dz = st.lip.z - st.pos.z;
      this.lip.y = st.lip.y - st.pos.y; this.lip.z = dx * sin + dz * cos;
      this.lip.grade = st.lip.grade ?? 0;
      this.over = m === 'mantle' ? st.lip.over : 0;
      if (!this.held) this.runningStep = m === 'mantle' && !st.lip.rail && this.over < .25 &&
        this.lip.y >= .5 * this.s && this.lip.y < 1.42 * this.s;
      if (m === 'hang') this.hanging = this.lip.y;
      this.rail = st.lip.rail ?? 0;
      // A handhold may be on a sheer wall, a corner, or the outer edge
      // of a projecting eave. Let a boot that misses the wall swing free.
      for (const sd of SIDES) {
        const behind = st.lip.brace?.[sd];
        this.loose[sd] = damp(this.loose[sd], behind === null ? 1 : 0, this.held ? 20 : 90, dt);
        this.depth[sd] = behind ?? 0;
      }
      this.held += dt;
      this.swing = (.32 + .12 * this.arriving) * Math.sin(3.7 * this.held) * Math.exp(-1.95 * this.held);
      const along = m === 'hang' ? st.vel.x * cos - st.vel.z * sin : 0;
      this.along += dt * along * CYCLES;
      this.travel = damp(this.travel, Math.min(1, Math.abs(along) / .5), 23, dt);
    } else {
      this.held = 0;
      this.hanging = 0;
      this.arriving = Math.min(1, Math.hypot(st.vel.x, st.vel.z) / 7);
    }
    this.wEdge = damp(this.wEdge, m === 'move' && st.grounded && st.teeter ? 1 : 0, st.teeter ? 9 : 6, dt);

    // a long fall: the faster and longer, the more it throws him about
    this.wFall = damp(this.wFall, m === 'move' && !st.grounded && st.vel.y < -17 ? 1 : 0, st.vel.y < -17 ? 2.2 : 12, dt);

    const w = this.w, q = this.tmp;
    if (this.wFall > 0.01) { this.fall(q.copy(p), st); p.lerp(q, this.wFall); }
    if (this.wEdge > 0.01) { this.edge(q.copy(p)); p.lerp(q, this.wEdge); }
    if (w.airdash > 0.002) { this.dash(q); p.lerp(q, w.airdash); }
    if (w.wallrun > 0.002) { if (this.up) this.runUp(q); else this.runAlong(q); p.lerp(q, w.wallrun); }
    if (w.swim > 0.002) { this.swim(q, Math.hypot(st.vel.x, st.vel.z), st.vel.y); p.lerp(q, w.swim); }
    // Carry the load straight from the hang into the pull. Blending each
    // with the jump underneath used to pull both hands through the rim.
    if (w.hang > .002) { this.hang(q); p.lerp(q, m === 'mantle' ? Math.min(1, w.hang + w.mantle) : w.hang); }
    if (w.mantle > 0.002) { this.climbOver(q); p.lerp(q, w.mantle); }
    // A conical hat is taller than the capsule. Fold through the knees
    // and upper back on the way up, release as he leaves the ceiling.
    if (m !== 'move') this.tuck = 0;
    else if (st.headroom !== undefined || this.tuck > .002) {
      const tuck = st.headroom === undefined ? 0 : 1 - ss(1.78, 2.15, st.headroom / this.s);
      this.tuck = Math.max(tuck, this.tuck * Math.exp(-14 * dt));
      p.hips.y -= .102 * this.s * this.tuck;
      p.spine.x += .09 * this.tuck; p.chest.x += .11 * this.tuck;
      p.neck.x += .06 * this.tuck; p.head.x += .08 * this.tuck;
    }
  }

  /** a foot's sole flat against something: where the ball of it goes, how far the toes point down */
  private sole(p: Pose, sd: Side, x: number, y: number, z: number, pitch: number, yaw: number, roll = 0): void {
    // Invert the same YXZ rotation the solver applies to the ankle.
    // On a wall the roll moves the ball several centimetres sideways.
    const ft = p.foot(sd), r = this.rest[sd], c = Math.cos(roll), n = Math.sin(roll);
    const x0 = r.x * c - r.y * n, y0 = r.x * n + r.y * c, cp = Math.cos(pitch), sp = Math.sin(pitch);
    const y1 = y0 * cp - r.z * sp, z1 = y0 * sp + r.z * cp, cy = Math.cos(yaw), sy = Math.sin(yaw);
    ft.pos.set(x - x0 * cy - z1 * sy, y - y1, z - z1 * cy + x0 * sy);
    ft.pitch = pitch; ft.yaw = yaw; ft.roll = roll; ft.spread = 0;
  }

  /** Along a wall: the body leans out from it, the feet come down on it, the near hand brushes it. */
  private runAlong(p: Pose): void {
    const S = this.S, s = this.s, side = this.side || 1, th = this.stride * Math.PI * 2, lean = 0.42 * side, bob = Math.cos(2 * th);
    p.hips.set(-side * 0.03 * s, (0.02 + 0.035 * bob) * s, 0);
    p.hipsRot.set(0.3, 0.16 * Math.sin(th) - side * 0.12, lean); p.spine.set(0.08, -0.12 * Math.sin(th), -lean * 0.16); p.chest.set(0.06, -0.2 * Math.sin(th), -lean * 0.2);
    p.neck.set(-0.12, 0, -lean * 0.25); p.head.set(-0.16, -side * 0.12, -lean * 0.3); p.shrugL = p.shrugR = 0.06;
    S.trunk(p);
    for (const sd of SIDES) {
      // The sole travels back by the displacement of the body during
      // support, then folds away before swinging past the other boot.
      const u = (this.stride + (sd === 'L' ? 0 : .5)) % 1;
      const swing = ss(.24, 1, u), lift = 4 * swing * (1 - swing);
      const z = .4 + LATERAL * (swing - u), y = .3 + .28 * lift + this.grade * z;
      this.sole(p, sd, side * (this.gap - (.065 + .255 * lift) * s), y * s, z * s, .08 + .69 * lift, 0, side * 1.02 * (1 - lift));
      p.foot(sd).pole.set(-side * 0.25, 0.35, 1);
    }
    const swing = Math.cos(th), far: Side = side > 0 ? 'R' : 'L', by: Side = side > 0 ? 'L' : 'R', fs = side > 0 ? -1 : 1;
    // the far arm out for balance, driving; the near one low along the wall
    S.arm(p, far, 0.25 + 0.65 * swing * fs, 0.95, 0.75, 0.2); p.hand(far).curl = 0.3; p.hand(far).spread = 0.4;
    S.arm(p, by, 0.35 - 0.45 * swing * fs, 0.3, 1.15, 0.4); p.hand(by).curl = 0.2; p.hand(by).spread = 0.3;
  }

  /** Straight up it: three or four hard steps, chest off the wall, then the hands go up for the lip. */
  private runUp(p: Pose): void {
    const S = this.S, s = this.s, th = this.stride * Math.PI * 2;
    p.hips.set(0, (-.015 + .024 * Math.cos(th * 2)) * s, -.09 * s);
    p.hipsRot.set(-0.1, 0.14 * Math.sin(th), 0); p.spine.set(0.1, -0.1 * Math.sin(th), 0); p.chest.set(0.12, -0.14 * Math.sin(th), 0);
    p.neck.set(-0.3, 0, 0); p.head.set(-0.36, 0, 0); p.shrugL = 0.2 + 0.12 * Math.sin(th); p.shrugR = 0.2 - 0.12 * Math.sin(th);
    S.trunk(p);
    for (const sd of SIDES) {
      const sx = sd === 'L' ? 1 : -1, u = (this.stride + (sd === 'L' ? 0 : .5)) % 1;
      const swing = ss(.32, 1, u), off = 4 * swing * (1 - swing), y = Math.cos(u * Math.PI * 2);
      this.sole(p, sd, sx * .1 * s, (.71 + VERTICAL * (swing - u)) * s, this.gap - (.067 + .19 * off) * s, -1.05 + 1.15 * off, sx * .08);
      p.foot(sd).pole.set(sx * 0.25, 0.5, 1);
      S.arm(p, sd, 2.0 - 0.6 * y, 0.16, 0.75 + 0.35 * y, 0.2); p.hand(sd).curl = 0.18; p.hand(sd).spread = 0.35;
    }
  }

  /** both hands over a lip */
  private grab(p: Pose, out: number, travel: number): void {
    const S = this.S, s = this.s, y = Math.min(this.lip.y, 2.02 * s);
    for (const sd of SIDES) {
      const sx = sd === 'L' ? 1 : -1, h = p.hand(sd);
      // Slightly overlapping holds. The planted hand goes back exactly
      // as far as the body has moved, even when he reverses mid-reach.
      const cycle = this.along + (sd === 'L' ? .27 : .77), u = cycle - Math.floor(cycle);
      const reach = ss(.54, 1, u), go = 4 * reach * (1 - reach) * travel;
      const x = (.27 - u + reach) * travel / CYCLES;
      h.pos.set(sx * out * s + x, y - .015 * s + .085 * go * s, this.lip.z - (.03 + .055 * go) * s);
      // fingers over the edge, palm down
      S.hold(p, sd, _v.copy(h.pos), _w.set(-sx, 0, 0), OVER_EDGE);
      h.pole.set(sx * 0.55, -0.6, -0.55); h.curl = 0.62 - 0.4 * go; h.thumb = 0.35; h.spread = 0.12;
    }
  }

  /** The high boot keeps its purchase as the hips begin to rise. */
  private push(): number {
    return Math.min(.21 * this.s, Math.max(0, this.hanging - this.lip.y)) * (1 - this.loose.L) * (1 - ss(.12, .32, this.over));
  }

  /** By the hands. With both boots free, let the hips settle under the grip. */
  private hang(p: Pose): void {
    const S = this.S, s = this.s, sway = Math.sin(this.t * 1.7) * 0.012, step = Math.sin(this.along * Math.PI * 2) * this.travel;
    const { L, R } = this.loose, both = L * R, bias = R - L;
    p.hips.set((.03 * step + .03 * bias) * s, (-.02 - .055 * both) * s, (.02 + (.165 + this.swing * .37) * both) * s);
    p.hipsRot.set(-.04 + .1 * both, .09 * bias, sway + .05 * step); p.spine.set(-.05 + .09 * both, 0, 0); p.chest.set(-.07 + .1 * both, -.07 * bias, -.03 * step);
    p.neck.set(-0.12, 0, 0); p.head.set(-0.26, 0.05 * Math.sin(this.t * 0.7), 0); p.shrugL = p.shrugR = 0.42;
    S.trunk(p);
    this.grab(p, 0.23, this.travel);
    const wall = this.lip.z - .02 * s - this.rail;
    const swing = this.swing * (.35 + .65 * both);
    this.sole(p, 'L', (.13 + .03 * step) * s, lerp(.3, .117, L) * s - this.push(), lerp(wall + this.depth.L, (.12 + swing) * s, L), lerp(-.25, .55 + swing, L), .12);
    this.sole(p, 'R', (-.1 + .03 * step) * s, lerp(.12, .045, R) * s, lerp(wall + this.depth.R, (.065 + swing * .92) * s, R), lerp(-.1, .46 + swing, R), -.12);
    p.footL.pole.set(0.45, 0.25, 1); p.footR.pole.set(-0.35, 0.2, 1);
  }

  /** Up and over: a pull, the hands turn from hanging to pushing, a knee and then a foot on the top. */
  private climbOver(p: Pose): void {
    const S = this.S, s = this.s, k = this.over, up = ss(0.05, 0.55, k), in_ = ss(0.55, 0.95, k), y = this.lip.y, z = this.lip.z;
    // From a running jump the hands meet a much lower edge. Fold
    // sooner to keep weight on them while the first knee clears.
    const step = this.runningStep, load = step ? ss(.1, .31, k) * (1 - ss(.33, .73, k)) : 0;
    const bow = up * (1 - in_ * 0.65) + .18 * load;
    p.hips.set(0, (0.04 - 0.3 * bow - .082 * load) * s, (0.05 * up - 0.02) * s);
    p.hipsRot.set(0.55 * bow, 0.1 * bow, 0.1 * bow); p.spine.set(0.3 * bow, 0, 0); p.chest.set(0.22 * bow, -0.08 * bow, 0);
    p.neck.set(-0.2, 0, 0); p.head.set(-0.3 + 0.1 * up, 0, 0); p.shrugL = p.shrugR = lerp(0.42, 0.12, up);
    S.trunk(p);
    this.grab(p, lerp(0.23, 0.27, up), 0);
    // the push: hands stay on the lip while the body goes over them, then come away
    if (in_ > 0) for (const sd of SIDES) { const h = p.hand(sd), x = S.arm(this.free, sd, 0.35, 0.22, 0.9, 0.3); x.curl = 0.4; h.lerp(x, in_); }
    // right knee up beside the hand, then that foot on the top; the left one pushes off the wall and follows
    // A narrow rail is no foothold. Draw the leading knee higher and
    // keep the following boot against the outside of the car.
    const wall = Math.min(z - 0.02 * s - this.rail, 0.34 * s);
    const knee = step ? ss(.025, .29, k) : ss(.19, .445, k);
    const over = step ? ss(.27, .385, k) : ss(.423, .54, k);
    const rise = Math.min((step ? .785 : .59) * s, y + (.05 + .17 * (1 - over)) * s);
    const ry = this.rail ? lerp(.12 * s, y + .16 * s, ss(.3, .7, k)) : lerp(.12 * s, rise, knee);
    const rz = this.rail ? lerp(wall, z + .16 * s, ss(.5, .75, k)) : lerp(wall - .12 * knee * s, z + .16 * s, over);
    // Set the leading foot at the height of the board under the toe,
    // then drop the heel to the same pitch as the eave takes his weight.
    const grade = this.lip.grade, pitch = Math.atan(grade);
    this.sole(p, 'R', -.12 * s, ry + Math.max(0, rz - z) * grade, rz, lerp(-.1, .15, up) - pitch * over, -.1);
    // Push off with the high foot before swinging it clear. Its initial
    // purchase stays on the wall as the hips rise past it.
    const brace = (1 - this.loose.L) * (1 - ss(.12, .32, k));
    const ly = lerp(.3 * s - this.push(), Math.max(y + .06, .02), ss(.62, 1, k));
    const lz = lerp(wall + this.depth.L * brace, z + .05 * s, ss(.72, 1, k));
    const follow = lerp(-.25, .5, ss(.6, .85, k)) * (1 - ss(.9, 1, k));
    this.sole(p, 'L', .12 * s, ly + Math.max(0, lz - z) * grade, lz, follow - pitch * ss(.87, 1, k), .1);
    if (this.over > 0.98) { p.footR.pos.y = Math.max(p.footR.pos.y, 0); }
    p.footR.pole.set(-0.3, 0.45, 1); p.footL.pole.set(0.4, 0.3, 1);
  }
  private readonly free = new Pose();

  /** The dash in the air: thrown flat along its way, one shoulder first, legs trailing together. */
  private dash(p: Pose): void {
    const S = this.S, s = this.s;
    p.hips.set(0, 0.1 * s, 0);
    p.hipsRot.set(0.95, 0.28, 0.08); p.spine.set(0.05, 0.08, 0); p.chest.set(0.02, 0.14, 0); p.neck.set(-0.3, -0.18, 0); p.head.set(-0.42, -0.2, 0); p.shrugL = 0.1; p.shrugR = 0.05;
    S.trunk(p);
    S.arm(p, 'L', 0.9, 0.2, 1.5, 0.6); S.arm(p, 'R', -0.75, 0.3, 0.35, 0); p.handL.curl = 0.7; p.handR.curl = 0.5;
    S.leg(p, 'L', 0.35, 0.04, 1.1); S.leg(p, 'R', -0.25, 0.05, 0.3);
    p.footL.pitch = 0.7; p.footR.pitch = 1; p.footL.yaw = p.footR.yaw = 0; p.footL.spread = p.footR.spread = 0;
  }

  /** Head out, coat floating: arms scull, legs tread. Going somewhere he leans into it. */
  private swim(p: Pose, speed: number, vy: number): void {
    const S = this.S, s = this.s, t = this.t * 3.4, go = clamp(speed / 2, 0, 1), sink = ss(-3, -9, vy);
    p.hips.set(0, 0, 0);
    p.hipsRot.set(0.15 + 0.6 * go - 0.3 * sink, 0, 0.04 * Math.sin(t)); p.spine.set(0.05, 0, 0); p.chest.set(-0.06, 0.1 * Math.sin(t) * go, 0); p.neck.set(-0.15 - 0.25 * go, 0, 0); p.head.set(-0.1 - 0.3 * go, 0, 0);
    p.shrugL = p.shrugR = 0.12 + 0.3 * sink;
    S.trunk(p);
    for (const sd of SIDES) {
      const a = t + (sd === 'L' ? 0 : Math.PI);
      S.arm(p, sd, 0.95 + 0.35 * Math.sin(t) + 0.3 * go + 1.2 * sink, 0.55 + 0.3 * Math.cos(t), 0.7 - 0.25 * Math.sin(t), 0.6); p.hand(sd).curl = 0.12; p.hand(sd).spread = 0.05;
      S.leg(p, sd, 0.35 + 0.35 * Math.sin(a) - 0.2 * go, 0.1, 0.7 + 0.4 * Math.cos(a)); p.foot(sd).pitch = 0.7; p.foot(sd).yaw = 0; p.foot(sd).spread = 0;
    }
  }

  /** Falling far: chest to the ground, coat and limbs in the wind, arms and legs always correcting. */
  private fall(p: Pose, st: HeroState): void {
    const S = this.S, s = this.s, t = this.t, go = clamp(Math.hypot(st.vel.x, st.vel.z) / 6, 0, 1), a = Math.sin(t * 7.3), b = Math.sin(t * 5.1 + 1.3), c = Math.sin(t * 9.7 + 0.4);
    p.hips.set(0.012 * c * s, 0.05 * s, 0);
    p.hipsRot.set(0.75 + 0.2 * go + 0.05 * b, 0.1 * b, 0.09 * a); p.spine.set(-0.12, 0.05 * a, 0); p.chest.set(-0.16 + 0.04 * c, 0.08 * b, 0.05 * a);
    p.neck.set(-0.05, 0, 0); p.head.set(0.02 - 0.1 * go, 0.06 * b, 0); p.shrugL = 0.16 + 0.06 * a; p.shrugR = 0.16 - 0.06 * a;
    S.trunk(p);
    S.arm(p, 'L', 0.35 + 0.22 * a, 1.35 + 0.16 * b, 0.55 + 0.16 * c, 0.4); S.arm(p, 'R', 0.2 + 0.22 * b, 1.3 - 0.16 * a, 0.6 - 0.16 * c, 0.4);
    p.handL.curl = p.handR.curl = 0.12; p.handL.spread = p.handR.spread = 0.75;
    S.leg(p, 'L', -0.05 + 0.2 * b, 0.3, 0.75 + 0.22 * a); S.leg(p, 'R', 0.3 - 0.2 * a, 0.26, 1.0 + 0.22 * b);
    p.footL.pitch = p.footR.pitch = 0.8; p.footL.yaw = p.footR.yaw = 0; p.footL.spread = p.footR.spread = 0;
  }

  /** At the edge of a drop that would kill him: weight back, one arm out over it, the other behind. */
  private edge(p: Pose): void {
    const S = this.S, s = this.s, t = this.t, rock = Math.sin(t * 5.2);
    p.hips.z -= 0.09 * s; p.hips.y -= 0.07 * s;
    p.hipsRot.x += -0.1 + 0.02 * rock; p.spine.x += 0.12; p.chest.x += 0.12 + 0.03 * rock; p.chest.y += 0.22; p.neck.x += 0.16; p.head.x += 0.34; p.head.y -= 0.16;
    S.trunk(p);
    S.arm(p, 'L', 0.95 + 0.1 * rock, 0.72 + 0.08 * Math.sin(t * 4.1), 0.32, 0.1); S.arm(p, 'R', -0.45 - 0.12 * rock, 0.8, 0.5, 0);
    p.handL.curl = p.handR.curl = 0.08; p.handL.spread = p.handR.spread = 0.7;
  }
}
