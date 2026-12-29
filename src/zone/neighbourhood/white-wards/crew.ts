// A second pair of hands at the mangle. The washer, the porter at the
// other roller, the ward sister and their original hours all stay put.
import { Vector3 } from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import type { Bend } from '../../../crowd/poses';
import type { Live } from '../../../crowd/view';
import { HEAD } from '../../../districts/ring-below/where';
import { W } from '../../../districts/white-wards/paint';
import { RAD, STEP, TOWER, turnOf } from '../../../districts/white-wards/where';
import { EVERY, STREET } from '../../../kit/breath';
import type { Shape } from '../../../look/parts/shape';
import type { RGB } from '../../../town/clothes';
import { brings } from '../../people';
import type { Scenery } from '../scenery';
import { darkWard, stalled } from './breath';
import { BRASS, CORD, grip, seat } from './chair';
import { spool } from './linen';
import { post } from './places';
import { WARDS } from './signs';

const lower = 'ring-below';
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const level = (t: number, z: number) => clamp((t - (.35 - .24 * z)) / 1.55) * STEP;
type Location = Vec & { facing: number };
/** The short stair runs diagonally across the ring. On the outside the
 * first riser starts later than at the rail. Join the flats at every door. */
export function climb(bay: number, z: number): Location {
  const n = Math.floor(bay), f = bay - n, a = post(n, -1.36, z), b = post(n + 1, -1.36, z);
  const r = Math.hypot(b.x - a.x, b.z - a.z);
  return { x: mix(a.x, b.x, f), y: a.y + level(r * f - 1.36, z) + .017,
    z: mix(a.z, b.z, f), facing: (90 + turnOf(bay)) * RAD };
}

type Actor = Live & { idle: boolean; seat?: number };
function actor(id: string, seed: number, coat: RGB): Actor {
  return {
    who: { id: 'visitor/white-wards/' + id, seed, role: 'watcher', voice: seed % 2 ? 'bun' : 'porter', stops: [], walks: [], pace: .95 },
    pos: { ...TOWER.min }, vel: { x: 0, y: 0, z: 0 }, facing: 0, look: null, doing: 'stand',
    far: 0, idle: true, act: null, job: null, many: true, wears: { coat, trim: [.7,.43,.19], legs: [.055,.068,.086] },
  };
}
function step(a: Actor, q: Location, speed: number, pose: Live['pose'] = null) {
  a.pos.x = q.x; a.pos.y = q.y; a.pos.z = q.z; a.facing = q.facing;
  a.vel.x = Math.sin(q.facing) * speed; a.vel.z = Math.cos(q.facing) * speed;
  a.doing = speed ? 'walk' : 'stand'; a.idle = !speed; a.seat = undefined;
  a.pose = pose; a.holds = undefined;
}
const reach = new Vector3(), pole = new Vector3();
/** The left cuff stays on the rail. The right lifts as the next slip
 * arrives, then settles back onto the line on the shared long breath. */
const takeSlip: Bend = d => {
  d.solve();
  d.reach('armL', 'foreL', 'handL', reach.set(.225, 1.054, .52), pole.set(.52, -.91, -.1));
  d.reach('armR', 'foreR', 'handR', reach.set(-.113, 1.23 + .286 * STREET.swell, .37), pole.set(-.68, -.95, -.19));
};
const push = (lift: () => number): Bend => d => {
  d.solve();
  const h = .947 + lift();
  d.reach('armL', 'foreL', 'handL', reach.set(.209, h, .433), pole.set(.51, -.92, -.097));
  d.reach('armR', 'foreR', 'handR', reach.set(-.209, h, .433), pole.set(-.51, -.92, -.097));
};

/** A stopped clock for the off half of the breath. On a continuous
 * street t and now advance together, so the moving half catches up. */
export const count = (now: number, t = STREET.t) => now - t + Math.min(2 * t, EVERY);
// Three breaths in motion and a fourth at each clip, including the
// lowest one. Advance the paper and its volunteer by the same amount.
const leg = (now: number, t: number) => count(now, t) / (4 * EVERY) % 10;
export function slipAt(now: number, t = STREET.t): number {
  const k = leg(now, t), d = Math.floor(k) + clamp((k % 1) * 4 / 3);
  return k < 5 ? 5 + d : 15 - d;
}

export class Shift {
  readonly oi = actor('oi-yan', 1511, [.345,.083,.092]);
  readonly tip = actor('tip', 1513, [.087,.235,.376]);
  readonly chun = actor('chun', 1516, [.343,.288,.124]);
  readonly clinic: Actor[] = [];
  readonly wash: Actor[] = [];
  cart: Location | null = null;
  spare: Location | null = null;
  side = WARDS;
  loaded = false;
  riding = false;
  private readonly bar = push(() => ((this.cart?.y ?? this.tip.pos.y) - this.tip.pos.y) * .37);
  private readonly lift: Bend = d => {
    const q = this.spare;
    if (!q) return;
    const p = this.oi.pos, z = Math.hypot(p.x - q.x, p.z - q.z), h = q.y - p.y + .741;
    d.solve();
    d.reach('armL', 'foreL', 'handL', reach.set(.254, h, z), pole.set(.53, -.91, -.12));
    d.reach('armR', 'foreR', 'handR', reach.set(-.254, h, z), pole.set(-.53, -.91, -.12));
  };

  private put(a: Actor, b: number): void { (b <= HEAD ? this.wash : this.clinic).push(a); }
  private manual(): void {
    for (const [i, a] of [this.oi, this.tip, this.chun].entries()) {
      const p = post(4, -2.36 + .752 * i, 2.81, .028);
      step(a, { ...p, facing: (turnOf(4) + 180) * RAD }, 0, 'bag');
      a.holds = ['bag'];
      this.put(a, 4);
    }
  }

  private countSlips(now: number): void {
    const b = slipAt(now), k = leg(now, STREET.t), down = k >= 5;
    const rest = clamp((k % 1) * 4 - 3);
    const atRail = Math.min(Math.abs(b - 6), Math.abs(b - 7));
    const p = climb(b, 2.863 + .922 * (1 - clamp(atRail * 4)));
    // A spare, with no patient's number. Turn with it at the ends, or
    // set it flat on the landing before turning to the rail for the paper.
    const end = b === 5 || b === 10;
    p.facing += Math.PI * ((down ? 1 : 0) + (end ? down ? -rest : rest : 0));
    const lower = end ? 0 : clamp(Math.min(rest, 1 - rest) * 4);
    const q = grip(p, p.facing, 1 - lower);
    q.y += .013 + .096 * (1 - lower);
    this.spare = q;
    const collect = atRail < .01 && lower === 1;
    if (collect) p.facing += Math.PI * (down ? .5 : -.5) * clamp(Math.min(rest - .25, .75 - rest) * 7);
    step(this.oi, p, rest || STREET.t > EVERY / 2 ? 0 : 1.34, collect ? takeSlip : this.lift);
    this.put(this.oi, b);
  }

  private laundry(t: number): void {
    // 148 seconds for 32 doors. Push up loaded. Unload by the ward
    // arch and come back empty. Folding and loading happen at door -26.
    const up = t < 180;
    const b = -26 + 32 * clamp(((up ? t : 360 - t) - 20) / 148);
    if (t < 20 || t >= 340) {
      const u = clamp((Math.min(t, 360 - t) - 15) / 5);
      const p = post(-26, -.886 - .474 * u, mix(-1.351, 2.261, u), .025);
      step(this.tip, { ...p, facing: (turnOf(-26) + (t < 20 && u > 0 ? 0 : 180)) * RAD }, u ? .723 : 0, u ? null : 'over');
    } else {
      const p = climb(b, 2.261), waiting = t >= 168 && t <= 192;
      p.facing += Math.PI * clamp((t - 175) / 10);
      const cart = climb(b + (up ? .174 : -.174), 2.261);
      cart.facing = p.facing;
      cart.x = p.x + .846 * Math.sin(p.facing); cart.z = p.z + .846 * Math.cos(p.facing);
      this.cart = cart;
      this.side = b <= HEAD ? lower : WARDS;
      this.loaded = t < 174;
      step(this.tip, p, waiting ? 0 : .89, waiting && t < 175 ? 'fold' : this.bar);
    }
    this.put(this.tip, b);
  }

  private repair(now: number, hour: number, t: number): void {
    if (this.cart && hour >= 22 && t >= 192) {
      // There is room on the empty trolley on the last trip down.
      step(this.chun, this.cart, 0, 'fold');
      this.chun.doing = 'sit'; this.chun.seat = .454;
      this.riding = true;
      (this.side === WARDS ? this.clinic : this.wash).push(this.chun);
      return;
    }
    if (hour >= 23.25) return;
    const u = now % 72;
    let b = u < 24 ? 7 + 2 * clamp((u - 12) / 12)
      : u < 42 ? 9 + clamp((u - 36) / 6) : 10 - 3 * clamp((u - 54) / 18);
    const lunch = hour >= 12 && hour < 14, closing = hour >= 21.8;
    if (lunch) b = -2 + 9 * clamp((Math.abs(hour - 13) - .54) / .46);
    if (closing) b = 7 - clamp((t - 168) / 10);
    // Keep walking through the intermediate doors. Only the three valve
    // landings have a stop, just over the last riser in front of the dial.
    const valve = !lunch && !closing && (u <= 12 || u >= 24 && u <= 36 || u >= 42 && u <= 54);
    const rests = valve || lunch && b === -2 || closing && b === 6;
    const p = lunch || closing ? climb(b, 1.765) : climb(b + .593, 1.087);
    if (rests) p.facing += Math.PI / 2;
    else if (lunch ? hour < 13 : closing || u > 54) p.facing += Math.PI;
    step(this.chun, p, rests ? 0 : .846, valve ? 'points' : b === -2 ? 'eat' : rests ? 'fold' : null);
    if (b === -2) this.chun.holds = ['bowl','sticks'];
    this.put(this.chun, b);
  }

  update(now: number, hour: number, cut: boolean, quiet: boolean): void {
    this.clinic.length = this.wash.length = 0;
    this.cart = this.spare = null; this.loaded = this.riding = false;
    if (quiet) return;
    if (cut) return this.manual();
    const t = (now + 131) % 360;
    if (hour >= 6 && hour < 22) this.countSlips(now);
    if (hour >= 5 && hour < 23.25) this.laundry(t);
    if (hour >= 7) this.repair(now, hour, t);
  }
}

function trolley(s: Shape): void {
  for (const x of [-.267, .267]) {
    s.tube([[x, .947, -.413], [x, .218, -.315], [x, .218, .285], [x, .454, .299]], .022, W.chrome, 7, true);
    for (const v of [-.222, .217]) {
      s.tube([[x-.034, .144, v], [x+.034, .144, v]], .142, W.rubber, 10, true);
      s.tube([[x-.04, .144, v], [x+.04, .144, v]], .059, BRASS, 7, true);
    }
  }
  s.tube([[-.28, .947, -.413], [.28, .947, -.413]], .026, BRASS, 8, true);
  s.box([-.31,.247,-.31], [.31,.454,.321], W.wood, { bevel: .022 });
  for (const x of [-.23, .23]) s.box([x-.02,.328,-.317], [x+.02,.445,.329], W.iron);
  for (const v of [-.314, .317]) s.box([-.31,.377,v-.012], [.31,.396,v+.012], CORD);
}
function folded(s: Shape): void {
  for (let j = 0; j < 5; j++) {
    const h = .454 + j * .078, x = j % 2 ? .022 : -.022;
    s.box([x-.281, h, -.247], [x+.281, h+.077, .233], j === 1 ? W.jade : W.sheet, { bevel: .016 });
    s.box([x+.229, h+.013, -.252], [x+.248, h+.061, .237], W.jade);
  }
}

export function crew(street: Scenery): void {
  const { o, life } = street, shift = new Shift();
  const centre = { x: 0, y: 326, z: -140 };
  street.add(WARDS, post(7, -1.36, 2.863), s => seat(s, false), {
    range: 51, change(g) {
      const p = shift.spare;
      if (!p) return false;
      g.position.set(p.x, p.y, p.z);
      g.rotation.y = p.facing;
    },
  }).name = 'Oi-yan’s spare chair';
  for (const on of [WARDS, lower]) {
    street.onEnd(brings(o.game.scene, {
      on, box: TOWER, wakes: 24, mute: true,
      now: () => on === WARDS ? shift.clinic : shift.wash,
    }));
    for (const draw of [trolley, folded, spool]) {
      street.add(on, centre, draw, { range: 54, change(g) {
        const a = shift.cart;
        if (!a || shift.side !== on || !o.near(a, 23) ||
          draw === folded && !shift.loaded || draw === spool && !shift.riding) return false;
        const grip = draw === spool;
        g.position.set(a.x + (grip ? .289 * Math.sin(a.facing) : 0), a.y + (grip ? .737 : 0),
          a.z + (grip ? .289 * Math.cos(a.facing) : 0));
        g.rotation.y = a.facing;
      } }).name = draw === spool ? 'Chun’s spare spool' : draw === folded ? 'Folded linen' : 'Laundry trolley';
    }
  }
  street.each((now, hour) => {
    const quiet = o.film || darkWard(o.game.scene) || !o.near(centre, 54);
    shift.update(now, hour, !quiet && stalled(life), quiet);
  });
}
