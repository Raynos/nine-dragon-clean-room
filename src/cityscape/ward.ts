// A single circuit feeds the court theatre and the evacuation cage. The
// selector, two motors and service lamps follow the chapter's same state.
import * as THREE from 'three/webgpu';
import { streetSet } from '../look/ranges';
import type { Vec } from '../core/hook';
import { SQUARE_Y } from '../ground/atlas';
import { Geo, S, V3 } from '../look/geo';
import { abs, attribute, float, step, uniform } from '../look/tsl';
import { EVAC, WARD_POWER } from '../places/stack/ward';
import { BOTH, CIRCLE, JADE, LINEN, STEEL, workshopMetal } from './hoist';
import { legends } from './plates';
import { dentistry, kitchen, neighbourhood, rowSigns, waterGate } from './ward-street';
import { clinician, examination, REPAIRS, WAIST } from './ward-dentist';
import { Pharmacy } from './pharmacy';
import { hookEye } from './yard';

export type Battery = {
  power: 'lift' | 'theatre' | null;
  phase: 'idle' | 'blackout' | 'manual' | 'restored';
  seconds: number;
  at: Vec | null;
  liftReady?: boolean;
  theatreLit?: boolean;
};
const PI = Math.PI, IRON = 0x293033, RED = 0xb42719, BRASS = 0xb98748;
const WHITE = 0xddd9c2, MINT = 0x63908a, GOLD = 0xd7a34d, DARK = 0x191c1f;
const ground = -30, top = -20;

function service() {
  const light = new THREE.MeshBasicNodeMaterial();
  const lift = uniform(1), room = uniform(1), town = uniform(1), warn = uniform(0);
  const c = attribute('aCol', 'vec4'), is = (k: number) => float(1).sub(step(.4, abs(c.w.sub(k))));
  const on = is(S.tile).mul(lift).add(is(S.paper).mul(room)).add(is(S.gold).mul(town)).add(is(S.rubber).mul(warn));
  light.colorNode = c.rgb.mul(on.add(.017));
  light.name = 'Taiping • working and reserve lamps';
  return { light, lift, room, town, warn };
}

function controls(g: Geo, lamp: Geo, handles: THREE.Group, paint: THREE.Material) {
  for (const [i, { x, z, d }] of WARD_POWER.entries()) {
    const yaw = d ? d * PI / 2 : PI, lever = new Geo();
    g.at(x, ground, z, yaw); lamp.at(x, ground, z, yaw);
    g.hex(IRON).post(.834, .213, .573);
    g.hex(i ? MINT : RED).post(.738, 1.277, .485, 0, .204);
    g.hex(IRON).box(.862, .076, .573, 0, 1.516);
    for (let j = 0; j < 5; j++) g.hex(STEEL).box(.55, .027, .066, 0, .318 + j * .061, .251);
    g.hex(BRASS).box(.699, .744, .069, 0, 1.03, .251);
    g.hex(DARK).box(.647, .691, .068, 0, 1.029, .273);
    for (const side of BOTH) {
      g.hex(STEEL).cyl(.083, .083, .069, 8, side * .209, 1.277, .301, 'z');
      const feed = i === 0 ? side < 0 ? S.paper : S.tile : i === 1 ? S.paper : S.tile;
      lamp.surf(feed).color(.217, 2.873, 1.441).sphere(.056, side * .209, 1.277, .383, 7, 4);
      g.hex(BRASS).cyl(.032, .031, .523, 7, side * .322, .101, -.22);
    }
    g.hex(IRON).cyl(.115, .115, .089, 10, 0, .93, .28, 'z');
    g.hex(DARK).cyl(.121, .121, .08, 8, 0, 1.529);
    lamp.surf(S.rubber).color(3.295, .146, .017).sphere(.11, 0, 1.614, 0, 9, 5);
    if (i === 1) {
      lever.hex(RED).tube(Array.from({ length: 25 }, (_, k) => V3(.307 * Math.cos(k * PI / 12), .307 * Math.sin(k * PI / 12), 0)), .032);
      for (let k = 0; k < 4; k++) lever.at(0, 0, 0, 0, 0, k * PI / 2).hex(RED).box(.042, .28, .043, 0, .142).pop();
      lever.hex(BRASS).cyl(.053, .053, .177, 8, .303, 0, 0, 'z');
    } else {
      lever.hex(BRASS).box(.076, .417, .078, 0, .184);
      lever.hex(i ? RED : LINEN).box(.184, .122, .139, 0, .392);
    }
    const turn = new THREE.Mesh(lever.build(), paint);
    const axle = new THREE.Group();
    axle.rotation.y = yaw;
    axle.position.set(x, ground, z);
    turn.position.set(0, .93, .429);
    axle.add(turn); handles.add(axle);
    g.pop(); lamp.pop();
  }
}

function evacuation(g: Geo, lamp: Geo, paint: THREE.Material) {
  const { x, z, w, d } = EVAC, cage = new Geo();
  g.at(x, ground, z); lamp.at(x, ground, z);
  for (const h of BOTH) for (const v of BOTH) {
    g.hex(STEEL).post(.178, 13.318, .176, h * (w / 2 - .093), 0, v * (d / 2 - .093));
    g.hex(BRASS).post(.049, 11.726, .047, h * (w / 2 - .061), 0, v * (d / 2 - .013));
    cage.hex(JADE).post(.087, 2.301, .088, h * .938, .047, v * .912);
  }
  for (const v of BOTH) {
    g.at(0, 0, v * 1.259);
    for (let i = 0; i < 5; i++) {
      g.hex(IRON).box(w, .132, .145, 0, i * 2.5 + .117);
      if (i === 0 || i === 4) {
        for (let j = -6; j <= 6; j++) g.hex(STEEL).post(.032, 2.354, .046, j * .172, i * 2.5 + .166);
      } else for (const side of BOTH)
        g.hex(MINT).tube([V3(side * 1.142, i * 2.5, 0), V3(-side * 1.142, i * 2.5 + 2.523, 0)], .051, 4);
    }
    g.pop();
    for (let i = 0; i < 5; i++) {
      g.hex(IRON).box(.118, .147, d, v * 1.209, i * 2.5 + .111);
      for (let j = 0; j < 12; j++)
        g.hex(STEEL).post(.027, 2.462, .033, v * 1.194, i * 2.5 + .091, (j - 5.5) * .174);
    }
    cage.hex(STEEL).box(2.029, .169, 1.93, 0, v < 0 ? .131 : 2.355);
    cage.hex(MINT).box(.084, 1.011, 1.907, v * .968, .629);
    cage.hex(LINEN).box(.096, .152, 1.938, v * .968, .774);
    cage.hex(BRASS).box(1.902, .069, .071, 0, 1.149, v * .927);
    // Bright crosses on two faces, readable from the balcony and pump.
    for (const h of BOTH) cage.hex(RED).box(.107, h < 0 ? .501 : .113, h < 0 ? .129 : .489, v * .969, .782);
    g.hex(IRON).cyl(.026, .026, 12.58, 5, v * .729, .263, 0);
    g.hex(BRASS).cyl(.296, .296, .239, 14, v * .736 - .116, 12.962, 0, 'x');
    g.hex(STEEL).box(.192, .407, 1.61, v * 1.113, 12.656);
    lamp.surf(S.tile).color(.447, 1.839, 1.498).box(.029, .091, 1.463, v * 1.276, 2.791);
    lamp.box(.029, .091, 1.463, v * 1.276, 12.791);
  }
  g.hex(IRON).box(2.733, .161, 2.741, 0, 13.279);
  g.pop(); lamp.pop();
  g.hex(RED).box(.183, .261, 12.515, x - w / 2, top - .169, 1.647);
  for (let j = 0; j < 8; j++) {
    const z = -4.011 + j * 1.592;
    g.hex(BRASS).box(2.566, .141, .151, x, top - .279, z);
    g.hex(STEEL).tube([V3(x - 1.1, top - .195, z), V3(50.937, top - 2.364, z)], .116, 5);
  }
  hookEye(g, x - w / 2 - .217, top + .244, 1.21, -PI / 2);
  const car = new THREE.Mesh(cage.build(), paint);
  car.position.set(x, ground, z);
  return car;
}

function theatre(g: Geo, lamp: Geo) {
  g.at(27.961, ground, 0, PI / 2); lamp.at(27.961, ground, 0, PI / 2);
  g.hex(MINT).post(5.273, 3.459, .144, 0, 0, -1.792);
  g.hex(WHITE).box(5.427, .213, 4.196, 0, 3.448, .166);
  for (const d of BOTH) {
    g.hex(STEEL).post(.212, 3.408, .199, d * 2.501, 0, 2.023);
    g.hex(JADE).post(.239, .957, .244, d * 2.5, 0, 2.024);
    g.hex(BRASS).box(5.214, .071, .093, 0, 2.706, d * 1.764);
    g.hex(IRON).post(1.116, 1.41, .337, d * 1.819, 1.133, -1.513);
    g.hex(LINEN).box(.965, 1.251, .031, d * 1.819, 1.851, -1.341);
    for (let j = 0; j < 3; j++) {
      g.hex(MINT).box(.994, .058, .137, d * 1.819, 1.251 + .418 * j, -1.227);
      for (let k = -2; k <= 2; k++) g.hex(j % 2 ? JADE : BRASS).cyl(.061, .056, .257, 7, d * 1.819 + k * .184, 1.287 + .418 * j, -1.263);
    }
    g.hex(WHITE).box(.426, .044, 2.982, d * 1.504, 3.289, .15);
    lamp.surf(S.paper).color(.914, 2.117, 2.456).box(.297, .057, 2.85, d * 1.504, 3.239, .15);
  }
  g.hex(STEEL).post(.738, .843, 1.238);
  g.hex(IRON).box(1.496, .149, 3.316, 0, .819);
  g.hex(WHITE).box(1.469, .229, 3.177, 0, .957);
  g.hex(JADE).box(1.488, .251, 2.017, 0, .978, .519);
  g.hex(LINEN).sphere(.341, 0, 1.051, -1.061, 10, 5, .612, 1.581, 1.091);
  g.hex(STEEL).tube([V3(0, 3.381, 0), V3(0, 2.937, 0), V3(.614, 2.737, -.551), V3(.614, 2.549, -.551)], .07);
  g.hex(LINEN).cyl(.546, .284, .228, 15, .614, 2.368, -.551);
  g.hex(IRON).cyl(.531, .531, .079, 15, .614, 2.309, -.551);
  for (let i = 0; i < 7; i++) lamp.surf(S.paper).color(2.893, 2.979, 2.309).sphere(.114,
    .614 + .32 * Math.cos(i * CIRCLE / 7), 2.312, -.551 + .32 * Math.sin(i * CIRCLE / 7), 8, 4, .592);
  g.pop(); lamp.pop();
}

export class Ward {
  readonly group = new THREE.Group();
  private readonly circuit = service();
  private readonly handles = new THREE.Group();
  private readonly car: THREE.Mesh;
  private readonly curtain: THREE.Mesh;
  private readonly pharmacy: Pharmacy;
  private readonly dentist: THREE.Mesh;
  private last = 0;
  constructor(scene: THREE.Scene, private phone: boolean, private taskLight?: (blackout: boolean) => void) {
    this.group.name = 'Taiping Ward';
    this.group.position.y = SQUARE_Y;
    const paint = workshopMetal(), g = new Geo(), lamp = new Geo();
    const cloth = new Geo(), shops = new Geo();
    waterGate(shops, lamp, phone);
    dentistry(shops, lamp, cloth, phone);
    this.pharmacy = new Pharmacy(this.group,paint,phone);
    const upper = new Geo(), [x, z, side] = REPAIRS;
    clinician(upper, phone);
    this.dentist = new THREE.Mesh(upper.build(), paint);
    this.dentist.name = 'Dentist Row • mirror examination';
    this.dentist.position.set(x + side * WAIST.z, ground + WAIST.y, z - side * WAIST.x);
    this.dentist.rotation.y = side * PI / 2;
    this.group.add(this.dentist);
    kitchen(shops, lamp, phone);
    neighbourhood(shops, lamp, phone);
    this.curtain = new THREE.Mesh(cloth.build(), paint);
    this.curtain.scale.y = .036;
    this.group.add(this.curtain, streetSet(shops.build(), paint));
    rowSigns(this.group);
    controls(g, lamp, this.handles, paint);
    theatre(g, lamp);
    this.car = evacuation(g, lamp, paint);
    this.group.add(streetSet(g.build(), paint), new THREE.Mesh(lamp.build(), this.circuit.light), this.handles, this.car);
    legends(this.group, [
      ['手動', 'Manual', 31.234, -29.391, 0, .691, PI / 2, 'gold'],
      ['電源', 'Power', 44, -29.391, 5.706, .691, PI, 'gold'],
      ['升降機', 'Lift brake', 44.726, -29.391, -8, .691, -PI / 2, 'gold'],
      ['手術室', 'Theatre', 30.294, -26.832, 0, 3.871, PI / 2, 'jade'],
      ['救護梯', 'Evacuation lift', 46.191, -26.754, -6.075, 2.379, -PI / 2, 'wine'],
    ]);
    scene.add(this.group);
  }

  detachDetails(): void { this.pharmacy.release(); }

  update(eye: Vec, seconds: number, blackout = false, battery?: Battery | null) {
    this.group.visible = Math.hypot(eye.x - 27, eye.y - 224, eye.z + 9) < (this.phone ? 88 : 117);
    this.taskLight?.(blackout);
    this.pharmacy.update(eye,seconds);
    if (!this.group.visible) return;
    const phase = battery?.phase ?? 'idle', out = phase === 'blackout' || phase === 'manual';
    const lift = battery?.liftReady ?? (!out || battery?.power === 'lift');
    const theatre = battery?.theatreLit ?? (!out || battery?.power === 'theatre');
    const dt = Math.min(.121, Math.max(0, seconds - this.last));
    this.last = seconds;
    this.curtain.scale.y += ((blackout ? 1 : .036) - this.curtain.scale.y) * (1 - Math.exp(-dt * 6.8));
    this.curtain.position.y = -27.384 * (1 - this.curtain.scale.y);
    this.dentist.rotation.z = examination(seconds, this.curtain.scale.y);
    this.circuit.lift.value = lift ? 1 : 0;
    this.circuit.room.value = theatre ? 1 : 0;
    this.circuit.warn.value = out || blackout ? .671 + .307 * Math.sin(seconds * 8.71) : 0;
    this.circuit.town.value = blackout ? .041 : 1;
    this.handles.children[0].rotation.z = battery?.power === 'lift' ? -.691 : battery?.power === 'theatre' ? .691 : 0;
    this.handles.children[1].rotation.z = theatre ? -.827 : .347;
    this.handles.children[2].rotation.z = lift ? .511 : -1.07;
    const target = lift && (phase === 'restored' || phase === 'manual') ? top : ground;
    this.car.position.y += Math.max(-dt * 2.13, Math.min(dt * 2.13, target - this.car.position.y));
  }
}
