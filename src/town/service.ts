// Close workers pick up the tool on their own bench. Far figures retain
// their baked work clip. Shared body leases and voices are unchanged.
import * as T from 'three/webgpu';
import type { Hero } from '../hero/hero';
import { workHat } from './work-hats';
import type { HeroState, ContactPoint } from '../hero/state';
import type { Vec } from '../core/hook';
import { STALLS } from '../places/stack/counters';
import { metalwork } from '../cityscape/fixtures';
import { Geo } from '../look/geo';
import { CART, HATCH, type Task } from '../look/worktop';
import { carriedBy, givesWay } from './clearing';
import { Stitch } from './silk-work';
import { GRIP, instrument } from './instruments';

type P = readonly [number, number, number];
const forward: P = [0, -0.36, 0.93],
  back: P = [0, 0.95, 0.32],
  down: P = [0.34, -0.88, 0.34],
  side: P = [-0.98, -0.1, -0.19];
type Motion = {
  at: P;
  hold: P;
  pitch?: number;
  turn?: number;
  roll?: number;
  fingers?: P;
  back?: P;
  press?: P;
  outside?: P;
  support?: number;
  lean?: number;
  curl?: number;
  flow?: number;
};

const smooth = (a: number, b: number, t: number) => {
  const f = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return f * f * (3 - 2 * f);
};
const pulse = (a: number, b: number, c: number, d: number, t: number) => smooth(a, b, t) - smooth(c, d, t);
const wave = (t: number) => Math.sin(t * 2 * Math.PI);

// The driver must come straight up between terminals. Traverse in
// reverse on the return trip instead of snapping to the first screw.
function terminal(slot: number) {
  const i = Math.floor(slot % 10),
    fraction = smooth(0.36, 0.95, slot % 1);
  return i < 5 ? i + fraction : 10 - i - fraction;
}

// All targets are measured from the worktop, including the low point
// of each pass. A sole, a blade or a screwdriver has its pivot on the job.
export function swing(task: Task, t: number): Motion {
  switch (task) {
    case 'noodles': {
      const s = t % 3.94,
        lift = pulse(0.72, 1.65, 2.28, 3.37, s),
        drain = pulse(1.64, 1.87, 2.29, 2.72, s);
      return {
        at: [-0.104 + 0.031 * wave(s) + 0.069 * lift, 0.177 + 0.188 * lift + 0.021 * drain * wave(5 * s), 0.016 + 0.04 * wave(s + 0.25)],
        pitch: -0.12 + 0.24 * drain,
        turn: -0.18 * wave(s),
        hold: [0.284, 0.082, -0.046],
        press: [-0.024, -0.078, 0.99],
        outside: [0.95, 0.31, 0],
        lean: 0.21 - 0.099 * lift,
        curl: 0.81,
        support: 0.33,
        fingers: down,
        back: side,
      };
    }
    case 'tea': {
      const s = t % 6.15,
        up = pulse(0.26, 1.38, 4.45, 5.6, s),
        pour = pulse(1.15, 1.89, 3.82, 4.54, s);
      return {
        at: [-0.113 + 0.055 * up, 0.102 + 0.185 * up, -0.038],
        roll: -0.707 * pour,
        flow: smooth(0.71, 0.88, pour),
        hold: [0.184, 0.079, -0.077],
        press: [-0.092, -0.073, 0.97],
        outside: [0.95, 0.31, 0],
        lean: 0.187 - 0.06 * up,
        curl: 0.63,
        fingers: [0.83, -0.38, 0.31],
        back: [-0.47, -0.64, 0.43],
      };
    }
    case 'radio': {
      const step = t / 0.74,
        tip = pulse(0.3, 0.52, 0.77, 1, step % 1);
      return {
        at: [0.064 - 0.044 * terminal(step), 0.035 + 0.076 * tip, -0.041],
        hold: [0.135, 0.069, -0.053],
        lean: 0.245,
        turn: 0.19 * wave(t * 0.6),
        curl: 0.86,
        support: 0.19,
        fingers: down,
        back: side,
      };
    }
    case 'laundry': {
      const press = pulse(0.12, 0.84, 1.23, 1.87, t % 2.13);
      return {
        at: [-0.115 + 0.136 * press, 0.054, -0.011 + 0.041 * wave(0.31 * t)],
        hold: [0.176, 0.093, -0.063],
        lean: 0.216 + 0.041 * press,
        curl: 0.74,
        support: 0.13,
        fingers: [0.24, -0.84, 0.48],
        back: [-0.52, 0.51, 0.42],
      };
    }
    case 'produce': {
      const s = t % 4.57,
        lift = pulse(0.41, 1.21, 3.27, 4.35, s),
        transfer = pulse(0.89, 1.87, 2.71, 3.91, s),
        pour = pulse(1.76, 2.14, 2.54, 2.91, s);
      return {
        at: [-0.121 + 0.187 * transfer, 0.189 + 0.142 * lift - 0.049 * pour, 0.011],
        roll: -1.2 * pour,
        hold: [0.235, 0.101, -0.058],
        press: [-0.079, -0.088, 0.96],
        outside: [0.91, 0.43, 0],
        lean: 0.184 - 0.043 * lift,
        curl: 0.63,
        fingers: down,
        back: side,
      };
    }
    case 'smith': {
      const s = t % 3.51,
        stroke = wave(1.18 * Math.min(s, 2.54)),
        inspect = pulse(2.55, 2.89, 3.06, 3.5, s);
      return {
        at: [0.012 + 0.043 * stroke, 0.078 + 0.126 * inspect, 0.007 + 0.035 * stroke],
        pitch: -0.59 * inspect,
        turn: 0.12 * stroke,
        hold: [0.131 + 0.043 * stroke, 0.124 + 0.126 * inspect, -0.013 + 0.035 * stroke],
        lean: 0.222 + 0.036 * stroke - 0.087 * inspect,
        curl: 0.88,
        support: 0.1,
      };
    }
    case 'pang': {
      const slot = t / 0.7,
        pick = pulse(0.3, 0.54, 0.79, 1, slot % 1);
      return {
        at: [-0.114 + 0.046 * terminal(slot), 0.065 + 0.053 * pick, 0.031],
        turn: wave(t * 1.6) * 1.26,
        hold: [0.16, 0.091, -0.041],
        fingers: [0.28, -0.22, 0.92],
        back: side,
        lean: 0.225,
        curl: 0.88,
        support: 0.39,
      };
    }
    case 'ho': {
      const s = t % 3.69,
        chalk = pulse(0.12, 2.44, 2.85, 3.62, s),
        lift = pulse(2.4, 2.79, 3.29, 3.65, s);
      return {
        at: [-0.18 + 0.251 * chalk, 0.055 + 0.064 * lift, -0.036],
        hold: [0.154, 0.096, -0.047],
        lean: 0.237,
        curl: 0.82,
        support: 0.14,
        fingers: down,
        back: side,
      };
    }
    case 'fei': {
      const s = t % 2.77,
        press = wave(Math.min(2, s) * 2.5),
        lift = pulse(2.05, 2.23, 2.43, 2.77, s);
      return {
        at: [-0.076 + 0.051 * press, 0.126 - 0.012 * Math.abs(press) + 0.057 * lift, 0.016 + 0.034 * wave(t)],
        hold: [0.131, 0.139, -0.039],
        roll: 0.206 - 0.12 * press,
        fingers: down,
        back: [-0.66, 0.44, 0.57],
        lean: 0.237,
        curl: 0.63,
      };
    }
    case 'fong': {
      const s = t % 4.13,
        grind = smooth(1.24, 1.71, s) - smooth(3.52, 4.11, s),
        strike = 0.5 - 0.5 * wave(2.24 * t);
      return {
        at: [0.031 * wave(t) * grind, 0.065 + 0.096 * strike * (1 - grind), 0.005 + 0.032 * wave(t + 0.25) * grind],
        roll: 0.18 + 0.201 * wave(t + 0.17),
        hold: [0.102, 0.159, -0.033],
        fingers: [0.58, -0.31, 0.7],
        back: side,
        lean: 0.204 - 0.022 * strike,
        curl: 0.86,
        support: 0.33,
      };
    }
    case 'chow': {
      const s = t % 1.77,
        twist = pulse(0.083, 0.91, 1.08, 1.67, s),
        lift = pulse(0.85, 1.11, 1.49, 1.73, s);
      return {
        at: [-0.023, 0.157 + 0.05 * lift, 0.015],
        turn: 0.39 - 0.953 * twist,
        hold: [0.153, 0.154, 0.003],
        lean: 0.201 - 0.03 * twist,
        curl: 0.85,
        support: 0.48,
      };
    }
  }
}

const crew = (['noodles', 'tea', 'radio', 'laundry', 'produce'] as const).map(id => ({ key: 'dragon-gate-square/' + id, id, base: HATCH }));
export const WORKERS = [...crew, ...STALLS.map(s => ({ key: s.id + '-apprentice', id: s.id, base: CART }))];

type Bench = { id: Task; base: { y: number; z: number }; root: T.Group; tool: T.Mesh; worn: T.Mesh; stream: T.Mesh | null; phase: number };

const grip = new T.Vector3(),
  spout = new T.Vector3();
export class Workshops {
  readonly group = new T.Group();
  private readonly benches = new Map<string, Bench>();
  private time = 0;
  get seconds() { return this.time; }
  readonly machine: Stitch;
  constructor(phone = false) {
    const mat = givesWay(new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.68 }), 'body');
    this.machine = new Stitch(mat);
    this.group.add(this.machine.group);
    for (const [i, { id, key, base }] of WORKERS.entries()) {
      const root = new T.Group(),
        tool = metalwork(instrument(id), mat);
      root.name = 'workshop:' + id;
      const worn = metalwork(workHat(id, phone), mat);
      worn.name = 'workwear:' + id;
      root.add(worn);
      tool.name = 'tool:' + id;
      root.add(tool);
      this.group.add(root);
      const stream = id === 'tea' ? metalwork(new Geo().hex(0xc48c48).cyl(0.004, 0.003, 1, 5, 0, -1, 0), mat) : null;
      if (stream) root.add(stream);
      this.benches.set(key, { id, root, tool, worn, stream, base, phase: i * 1.713 });
    }
  }

  begin(dt: number) {
    this.time += dt;
    this.machine.group.visible = false;
    for (const b of this.benches.values()) b.root.visible = b.worn.visible = false;
  }
  station(key: string) {
    return this.benches.get(key);
  }
  wear(b: Bench, actor: Hero, visible: boolean) {
    if (!visible) return;
    const head = actor.bones[actor.rig.id.head];
    if (b.worn.parent !== head) {
      head.add(b.worn);
      carriedBy(b.worn, actor.group);
      carriedBy(b.tool, actor.group);
      if (b.stream) carriedBy(b.stream, actor.group);
      b.worn.scale.setScalar(actor.rig.m.hk);
    }
    b.worn.visible = true;
  }
  move(b: Bench, st: HeroState, customer: Vec | null | undefined) {
    const { tool, root, id, base, stream } = b;
    const t = this.time + b.phase,
      m = swing(id, t);
    const sin = Math.sin(st.facing),
      cos = Math.cos(st.facing);
    const axis = ([x, y, z]: P): P => [cos * x + sin * z, y, cos * z - sin * x];
    const point = (x: number, y: number, z: number) => ({
      x: st.pos.x + cos * x + sin * (z + base.z),
      y: st.pos.y + y + base.y,
      z: st.pos.z + cos * (z + base.z) - sin * x,
    });
    root.position.copy(point(0, 0, 0));
    root.rotation.y = st.facing;
    tool.position.set(...m.at);
    tool.rotation.set(m.pitch ?? 0, m.turn ?? 0, m.roll ?? 0, 'YXZ');
    grip
      .set(...GRIP[id])
      .applyQuaternion(tool.quaternion)
      .add(tool.position);
    const right: ContactPoint = { ...point(grip.x, grip.y, grip.z), palm: { fingers: axis(m.fingers ?? forward), back: axis(m.back ?? back) } };
    const left: ContactPoint = {
      ...point(...m.hold),
      curl: m.support ?? 0.36,
      palm: { fingers: axis(m.press ?? [-0.34, -0.33, 0.88]), back: axis(m.outside ?? [0.45, 0.84, 0.36]) },
    };
    if (stream && (stream.visible = !!m.flow)) {
      spout.set(0.16, 0.064, 0).applyQuaternion(tool.quaternion).add(tool.position);
      stream.position.copy(spout);
      stream.scale.set(m.flow!, Math.max(0.001, spout.y - 0.07), m.flow!);
    }
    const notice =
      customer &&
      Math.hypot(st.pos.x - customer.x, st.pos.y - customer.y, st.pos.z - customer.z) < 3.3 &&
      (customer.x - st.pos.x) * sin + (customer.z - st.pos.z) * cos > 1
        ? id === 'tea'
          ? pulse(4.54, 5, 5.89, 6.14, t % 6.15)
          : id === 'noodles'
            ? pulse(2.97, 3.25, 4.41, 4.78, t % 7.88)
            : id === 'produce'
              ? pulse(3.21, 3.73, 4.89, 5.17, t % 9.14)
              : pulse(1.5, 2, 3.63, 4.27, t % 7.87)
        : 0;
    const target = point(m.at[0] * 0.7, m.at[1] + 0.055, m.at[2]);
    if (customer && notice > 0) {
      target.x += (customer.x - target.x) * notice;
      target.y += (customer.y + 1.56 - target.y) * notice;
      target.z += (customer.z - target.z) * notice;
    }
    if (!st.speak && !st.listen && !st.stare) {
      st.lookAt = st.gaze = target;
      st.face = { ...st.face, smile: notice * 0.37 + 0.035, browUp: notice * 0.31, squint: 0.116 - 0.088 * notice, browDown: 0.093 * (1 - notice) };
    }
    st.contact = { right, left, weight: 1, curl: m.curl, lean: m.lean, tilt: 0.035 - 0.067 * notice };
  }
}
