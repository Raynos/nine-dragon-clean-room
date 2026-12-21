// The post line is geared to the railway. A circuit of the railway yields one
// whole circuit of the carriers, including a complete stop during boarding.
import * as T from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Ride } from '../core/rides';
import { Geo, NY, PY, S, V3 } from '../look/geo';
import { M } from '../metrics';
import { SHED } from '../places/stack/trestle';

const { deck, west, east, z, radius, rail, bents } = SHED;
const straight = east - west, bend = radius * Math.PI;
const loop = (straight + bend) * 2;
const PAIR = [-1, 1];
const BLACK = 0x1e2929, IRON = 0x3d4443, YELLOW = 0xc68e32, BRASS = 0xb88743;

export function parcelMatrix(out: T.Matrix4, turns: number) {
  let s = (turns - Math.floor(turns)) * loop;
  let x = west, u = z - radius, angle = 0;
  if (s < straight) x += s;
  else if ((s -= straight) < bend) {
    angle = s / radius;
    x = east + radius * Math.sin(angle);
    u = z - radius * Math.cos(angle);
  } else if ((s -= bend) < straight) {
    x = east - s;
    angle = Math.PI;
    u = z + radius;
  } else {
    angle = Math.PI + (s - straight) / radius;
    x += radius * Math.sin(angle);
    u = z - radius * Math.cos(angle);
  }
  return out.makeRotationY(-angle).setPosition(x, deck + rail, u);
}

function basket(bag: boolean, phone: boolean) {
  const g = new Geo();
  g.hex(BLACK).surf(S.bareMetal).box(.314, .239, .303, 0, -.092, 0);
  g.hex(IRON).post(.123, .377, .119, 0, -.489, 0);
  g.hex(BRASS).box(.473, .142, .173, 0, -.427, 0);
  g.hex(BLACK).box(1.019, .124, .665, 0, -1.332, 0);
  if (bag) {
    // Canvas mail sacks gathered into a tied neck, each on its own stool.
    for (const d of PAIR) {
      const x = .211 * d, n = phone ? 5 : 8;
      g.hex(d < 0 ? 0xbc966b : 0x63937b).surf(S.cloth)
        .cyl(.196, .22, .46, n, x, -1.274, 0, 'y', false)
        .cyl(.22, .064, .188, n, x, -.814, 0, 'y', false)
        .cyl(.037, .097, .108, n, x, -.626, 0);
      g.hex(IRON).box(.141, .063, .145, x, -.626, 0);
      g.hex(0x9e3d23).box(.292, .25, .397, x, -1.163, 0);
    }
  } else {
    g.hex(0x9a4c28).surf(S.timber).box(.876, .571, .57, 0, -.99, 0, NY);
    g.hex(YELLOW).box(.899, .131, .598, 0, -.75, 0);
    g.hex(BLACK).box(.332, .211, .587, 0, -.954, 0, PY);
    g.hex(0xf9deb1).box(.253, .141, .592, 0, -.956, 0);
    for (const d of PAIR)
      g.hex(0x393735).surf(S.bareMetal).box(.057, .619, .614, d * .281, -.98, 0);
  }
  for (const d of PAIR) {
    if (!phone) {
      g.hex(BLACK).surf(S.bareMetal).tube([V3(.492 * d, -1.32, -.286), V3(.492 * d, -.68, -.286),
        V3(.492 * d, -.68, .286), V3(.492 * d, -1.32, .286)], .038, 4);
    }
    g.hex(IRON).tube([V3(.493 * d, -1.33, 0), V3(.493 * d, -.643, 0), V3(.183 * d, -.429, 0)], .047, 4);
    g.hex(bag ? 0x297765 : YELLOW).box(.101, .19, .703, d * .49, -1.308, 0);
    g.color(1.49, .323, .055).surf(S.emissive).box(.071, .061, .709, d * .49, -1.308, 0);
  }
  return g.build();
}

// The aspects change when the actual platform door clears. One moving
// pair of lenses at every socket, seen from both ends of the shed.
const sockets = [bents[0], bents[2], bents[4]];
const signalZ = 41.367;
export function signalCases(g: Geo) {
  for (const x of sockets) {
    g.hex(BLACK).surf(S.bareMetal).box(.168, 1.355, .164, x, 4.719, signalZ);
    g.hex(BRASS).surf(S.paintedMetal).box(.355, 1.243, .592, x, 4.099, signalZ);
    g.hex(BLACK).box(.408, 1.164, .523, x, 4.099, signalZ);
    for (let j = 0; j < 3; j++) {
      g.hex(IRON).cyl(.158, .158, .487, 9, x - .244, 4.463 - j * .364, signalZ, 'x');
      g.hex(BLACK).box(.689, .039, .423, x, 4.625 - j * .364, signalZ);
    }
  }
}

function aspect(i: number) {
  const g = new Geo();
  g.surf(S.emissive);
  if (i === 0) g.color(3.986, .119, .034);
  else if (i === 1) g.color(3.58, 1.676, .079);
  else g.color(.079, 3.217, 1.342);
  for (const x of sockets)
    g.cyl(.126, .126, .537, 10, x - .269, deck + 4.463 - i * .364, signalZ, 'x');
  return g.build();
}

export class PostTrain {
  private readonly matrix = new T.Matrix4();
  private readonly carriers: T.InstancedMesh[];
  private readonly bulbs: T.Mesh[];
  private readonly group = new T.Group();
  private last = -1;

  constructor(scene: T.Scene, material: T.Material, phone: boolean,
    private readonly station: number, private readonly door: number) {
    this.group.name = 'Through-Tower post line';
    this.carriers = [false, true].map((bag) => {
      const mesh = new T.InstancedMesh(basket(bag, phone), material, phone ? 6 : 9);
      mesh.name = bag ? 'Mail bags' : 'Express parcels';
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      // Fixed bounds of the whole moving circuit. This keeps cars at the
      // far turnaround in frame after an entire train journey.
      mesh.boundingSphere = new T.Sphere(V3((west + east) * .5, deck + rail - .5, z), straight * .5 + radius + 1);
      return mesh;
    });
    this.bulbs = [0, 1, 2].map((i) => new T.Mesh(aspect(i), material));
    this.group.add(...this.carriers, ...this.bulbs);
    this.group.visible = false;
    scene.add(this.group);
  }

  update(eye: Vec, ride: Ride, k: number) {
    const x = eye.x - (west + east) * .5, y = eye.y - deck - rail, d = eye.z - z;
    this.group.visible = x * x + y * y + d * d < 103 * 103;
    if (!this.group.visible) return;
    const light = ride.at === this.station && ride.doorAt[0]?.[this.door] > .53 ? 2 :
      ride.to === this.station ? 1 : 0;
    for (let i = 0; i < this.bulbs.length; i++) this.bulbs[i].visible = light === i;
    const step = (ride.s - (1 - k) * ride.v * M.tick) / ride.track.length;
    if (step === this.last) return;
    this.last = step;
    for (let j = 0; j < this.carriers.length; j++) {
      const mesh = this.carriers[j];
      for (let i = 0; i < mesh.count; i++)
        mesh.setMatrixAt(i, parcelMatrix(this.matrix, step + (i + j * .436) / mesh.count));
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
