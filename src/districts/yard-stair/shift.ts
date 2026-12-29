// Hold the trolley on the brass stop. When the line of checking light
// disappears, the two jackets fit and the worker gives the all-clear.
// You can leave at any time. Nothing in this operation belongs to a save.
import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import type { Extra, Game, Told } from '../../../pages/one/types';
import type { Mover } from '../../../pages/parts/stage';
import type { Vec } from '../../core/hook';
import type { Bend } from '../../crowd/poses';
import type { Live } from '../../crowd/view';
import { Shape, type V3 } from '../../look/parts/shape';
import { brings } from '../../zone/people';
import { GREEN, IRON, RUST, STEEL } from '../edge-gate-yard/paint';
import { AXLE, DECK, HOUSE, TURN, half } from './cooling';
import { BED, BLUE, BRASS, STOP, ZINC } from './return';
import { GROUND } from './where';

const yaw = TURN * Math.PI / 180, c = Math.cos(yaw), s = Math.sin(yaw);
const onWall = (x: number, y: number, z: number): Vec => ({ x: HOUSE[0] + x * c + z * s, y: GROUND + y, z: HOUSE[2] - x * s + z * c });
export const MARK = onWall(0, 0, STOP);
const stand = onWall(1.37, DECK, 5.056);
const open = (hour: number): boolean => hour >= 6 && hour < 22;
const ease = (a: number): number => { const k = Math.min(1, Math.max(0, a)); return k * k * (3 - 2 * k); };
const approach = (value: number, goal: number, step: number): number => value + Math.max(-step, Math.min(step, goal - value));

/** Only a stop on the tracks produces a perfect fit. Between visits they
 * periodically try an empty rack. The shutter covers the departing worker. */
export class ColdShift {
  lift = 1;
  turn = 0;
  fit = 0;
  signal = 0;
  private speed = 0;
  private hold = 0;
  private pressure = 0;
  private cycle = 0;

  get seam(): number { return (1 - ease((this.fit - .32) / .6)) * this.lift; }
  get present(): boolean { return this.lift > .065; }

  start(hour: number): void {
    this.lift = Number(open(hour));
    this.turn = this.fit = this.signal = this.speed = this.hold = this.pressure = this.cycle = 0;
  }

  tick(dt: number, hour: number, at: Vec, grounded: boolean): void {
    const on = open(hour);
    if (!on && !this.lift && !this.speed) return;
    this.lift = approach(this.lift, Number(on), dt * .72);
    const d = (at.x - MARK.x) ** 2 + (at.z - MARK.z) ** 2;
    const aligned = grounded && on && d < 1.16 ** 2 && Math.abs(at.y - MARK.y) < .28;
    this.hold = aligned ? 1.76 : Math.max(0, this.hold - dt);
    this.cycle = (this.cycle + dt) % 13;
    const inspect = ease(this.cycle - 5.7) * (1 - ease(this.cycle - 8));
    this.pressure = approach(this.pressure, on && this.hold > 0 ? 1 : inspect * .49 * this.lift, dt * 1.24);
    this.fit = ease(this.pressure);
    this.speed = approach(this.speed, this.lift * (1.23 + 5.4 * this.fit), dt * 4.2);
    this.turn = (this.turn + dt * this.speed) % (2 * Math.PI);
    this.signal = approach(this.signal, this.fit >= .995 && on ? 1 : 0, dt * 2.5);
  }
}

function fan(rotor: Shape): void {
  const tip = (r: number, a: number, z: number): V3 => [r * Math.sin(a), r * Math.cos(a), z];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    rotor.quad(tip(.095, a, .016), tip(.1, a + .64, -.019), tip(.512, a + .92, -.019), tip(.512, a + .49, .016), i === 1 ? BRASS : ZINC);
  }
}

/** All five are carried in Dress's one shared moving batch. Each matrix is
 * written over, including scale, every time the renderer asks for it. */
export function fittings(shift: ColdShift): Mover[] {
  const frame = new Matrix4().makeRotationY(yaw).setPosition(...HOUSE);
  const local = new Matrix4(), scale = new Vector3();
  const place = (x: number, y: number, z: number, angle = 0, w = 1, h = 1): Matrix4 =>
    local.makeRotationZ(angle).scale(scale.set(w, h, 1)).setPosition(x, y, z);
  const piece = (draw: (shape: Shape) => void, move: () => Matrix4): Mover => {
    const shape = new Shape();
    draw(shape);
    return { shape, at: (_, m) => { m.multiplyMatrices(frame, move()); } };
  };
  const slit = { scan: 'plain', tint: [1, .43, .084], glow: .23 } as const;
  return [
    piece(fan, () => place(...AXLE, shift.turn)),
    piece(s => half(s, true), () => place(AXLE[0] + .91 * (1 - shift.fit), AXLE[1], AXLE[2])),
    piece(s => {
      s.box([.09, -1.73, -.04], [2.63, 0, .014], BLUE);
      for (let i = 0; i < 8; i++) s.box([.09, -1.66 + i * .21, .01], [2.63, -1.62 + i * .21, .051], i === 0 ? BRASS : GREEN);
    }, () => place(0, 4.195, 5.65, 0, 1, 1 - .944 * shift.lift - .036 * shift.fit)),
    piece(s => {
      s.box([-.092, 0, -.069], [.092, .44, .077], RUST, { bevel: .014 });
      for (const y of [.074, .33]) s.box([-.097, y, -.072], [.097, y + .045, .081], STEEL);
    }, () => place(-.2, 3.57 - 1.076 * shift.lift - .061 * shift.fit, 5.602)),
    piece(s => {
      s.quad([-.041, 0, STOP - 4.7], [.041, 0, STOP - 4.7], [.064, 0, 0], [-.064, 0, 0], slit);
      s.box([-.06, -.005, -.025], [.06, .234, .008], slit);
    }, () => place(.915, shift.seam > .005 ? BED + .025 : -.31, 4.624, 0, Math.max(.005, shift.seam))),
  ];
}

/** One hand steadies against the rail. The other sweeps toward the trolley
 * only once the two halves agree. Feet stay planted on the drying sill. */
function tender(shift: ColdShift): Live {
  const to = new Vector3(), elbow = new Vector3(), axis = new Vector3(1, 0, 0), q = new Quaternion();
  const pose: Bend = (d, t) => {
    const up = ease(shift.signal), reach = .04 * Math.sin(1.8 * t), lean = .12 + .16 * shift.fit - .09 * up;
    d.q[d.rig.id.spine!]!.multiply(q.setFromAxisAngle(axis, lean));
    d.q[d.rig.id.head!]!.multiply(q.setFromAxisAngle(axis, .24 - lean));
    d.solve();
    d.reach('armL', 'foreL', 'handL', to.set(.27, .87, .465), elbow.set(.6, -.8, -.18));
    d.reach('armR', 'foreR', 'handR', to.set(-.31 - .23 * up, 1.01 + .49 * up + reach, .34 + .07 * shift.fit), elbow.set(-.72, -.9, -.1));
  };
  return {
    who: { id: 'yard-stair/vent', role: 'watcher', voice: 'porter', seed: 19451, pace: 0, stops: [], walks: [] },
    pos: { ...stand }, vel: { x: 0, y: 0, z: 0 }, facing: yaw, doing: 'stand', look: null,
    far: 0, idle: true, act: null, job: null, pose, tall: .96,
    wears: { coat: [.62, .3, .092], trim: [.8, .69, .48], legs: [.08, .128, .146] },
  };
}

/** This area already has the iron flower. Share its existing tick and stop,
 * including a stop during loading, with no listener or list of players. */
type Yard = Pick<Game, 'scene'> & { readonly hero: Pick<Game['hero'], 'pos' | 'grounded'>; readonly told?: Pick<Told, 'hour'> };
export function onShift(shift: ColdShift, game: Yard, flower: Extra): Extra {
  const { x, y, z } = stand, box = { min: { x: x - 1, y, z: z - 1 }, max: { x: x + 1, y: y + 2, z: z + 1 } };
  const worker = [tender(shift)], away: Live[] = [], hour = (): number => game.told?.hour?.() ?? 18.5;
  shift.start(hour());
  const retire = brings(game.scene, { on: 'yard-stair', box, wakes: 30, mute: true, now: () => shift.present ? worker : away });
  let active = true;
  return {
    tick(dt) {
      if (!active) return;
      flower.tick?.(dt);
      shift.tick(dt, hour(), game.hero.pos, game.hero.grounded);
    },
    stop() {
      if (!active) return;
      active = false;
      retire();
      flower.stop();
    },
  };
}
