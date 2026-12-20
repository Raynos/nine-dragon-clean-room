// The lower city's emergency gates share their origins and widths with
// Escape's colliders. The release wheel stays visible during the choice.
import * as THREE from 'three/webgpu';
import type { Escape } from '../chapter/escape';
import type { Vec } from '../core/hook';
import { Geo, V3 } from '../look/geo';
import { ESCAPE } from '../places/stack/escape';
import { AMBER, BOTH, CIRCLE, JADE, LINEN, OXIDE, STEEL, workshopMetal } from './hoist';
import { legends } from './plates';
import { wheel } from './pressure';

type State = Escape['state'];
const PI = Math.PI, INK = 0x17252a, BRASS = 0xc2904a, RED = 0xc13a19;
const near = (eye: Vec, p: Vec, d: number) => Math.hypot(eye.x - p.x, eye.y - p.y, eye.z - p.z) < d;

function clutch(paint: THREE.Material, phone: boolean) {
  const group = new THREE.Group(), g = new Geo(), led = new Geo(), rim = new Geo();
  const { x, y, z } = ESCAPE.clutch;
  group.name = 'Workers’ evacuation • release wheel';
  group.position.set(x, y, z);
  group.rotation.y = PI;
  g.hex(INK).post(1.24, 0.133, 0.759).post(1.192, 0.096, 0.726, 0, 0.128);
  g.hex(JADE).post(1.137, 1.88, 0.673, 0, 0.214);
  g.hex(INK).post(1.224, 0.447, 0.738, 0, 1.664);
  g.hex(BRASS).post(1.231, 0.048, 0.753, 0, 2.094);
  g.hex(INK).box(1.056, 0.893, 0.081, 0, 1.258, 0.286);
  for (const d of BOTH) {
    const a = 0.493 * d;
    g.hex(BRASS).cyl(0.047, 0.049, 1.441, 8, a, 0.215, 0.325);
    for (const h of [0.349, 0.856, 1.579]) g.hex(INK).box(0.141, 0.071, 0.137, a, h, 0.309);
    g.hex(INK).post(0.134, 1.739, 0.612, d * 0.547, 0.133);
    g.hex(STEEL).box(0.101, 1.189, 0.401, d * 0.58, 1.109);
    g.hex(RED).tube([V3(d * 0.314, 0, -0.366), V3(d * 0.314, 1.102, -0.366),
      V3(d * 0.314, 1.296, -0.238)], 0.097, 9);
    for (const h of [0.531, 0.751]) g.hex(STEEL).cyl(0.128, 0.128, 0.093, 9, d * 0.314, h, -0.366);
    g.hex(INK).cyl(0.131, 0.128, 0.08, 11, d * 0.411, 2.124, 0.071);
    led.color(1, 1, 1).cyl(0.092, 0.089, 0.121, 10, d * 0.411, 2.196, 0.071)
      .sphere(0.089, d * 0.411, 2.312, 0.071, 10, 5, 0.63);
    for (let j = 0; j < 3; j++) {
      const a = j * CIRCLE / 3;
      g.hex(STEEL).cyl(0.008, 0.008, 0.173, 4, d * 0.411 + 0.099 * Math.sin(a), 2.199, 0.071 + 0.099 * Math.cos(a));
    }
    g.hex(STEEL).cyl(0.107, 0.092, 0.026, 9, d * 0.411, 2.364, 0.071);
  }
  g.hex(BRASS).cyl(0.395, 0.394, 0.032, 20, 0, 1.27, 0.326, 'z');
  g.hex(INK).cyl(0.358, 0.341, 0.013, 20, 0, 1.27, 0.35, 'z');
  for (let i = 0; i < 10; i++) {
    const a = i * CIRCLE / 10;
    g.hex(STEEL).cyl(0.023, 0.021, 0.02, 6, 0.292 * Math.sin(a), 1.27 + 0.292 * Math.cos(a), 0.36, 'z');
  }
  g.hex(INK).box(0.834, 0.311, 0.066, 0, 0.495, 0.316);
  for (let i = -5; i <= 5; i++) g.hex(STEEL).box(0.016, 0.285, 0.047, i * 0.073, 0.495, 0.351);
  for (const d of BOTH) {
    g.hex(AMBER).box(0.863, 0.036, 0.062, 0, 0.495 + d * 0.173, 0.343);
    if (!phone) for (let j = 0; j < 3; j++) g.hex(BRASS).cyl(0.036, 0.032, 0.046, 6, d * 0.541, 0.127, j * 0.284 - 0.27);
  }
  g.hex(OXIDE).cyl(0.121, 0.144, 0.092, 12, 0, 1.27, 0.308, 'z');
  wheel(rim, 0.402, RED, 7);
  rim.hex(LINEN).box(0.058, 0.179, 0.056, 0, 0.291, 0.03);
  rim.hex(STEEL).cyl(0.043, 0.044, 0.118, 8, 0, 0.391, 0.009, 'z');
  rim.hex(BRASS).cyl(0.056, 0.058, 0.129, 9, 0, 0.391, 0.12, 'z');
  const handle = new THREE.Mesh(rim.build(), paint);
  handle.position.set(0, 1.27, 0.401);
  handle.rotation.z = 0.758;
  const signal = new THREE.MeshBasicMaterial();
  group.add(new THREE.Mesh(g.build(), paint), new THREE.Mesh(led.build(), signal), handle);
  legends(group, [['疏散閘', 'Gate release', 0, 1.89, 0.385, 1.17, 0, 'gold'],
    ['疏散閘', 'Gate release', 0, 1.89, -0.385, 1.17, PI, 'gold']]);
  return { group, handle, signal };
}

export class Evacuation {
  readonly group = new THREE.Group();
  private readonly release: ReturnType<typeof clutch>;
  private last = -1;
  constructor(scene: THREE.Scene, private readonly phone: boolean) {
    const paint = workshopMetal();
    this.group.name = 'Last train • evacuation';
    this.release = clutch(paint, phone);
    this.group.add(this.release.group);
    scene.add(this.group);
  }

  update(eye: Vec, seconds: number, state: State) {
    const dt = this.last < 0 || seconds - this.last > 1 ? 1 : Math.max(0, seconds - this.last);
    this.last = seconds;
    const { signal, handle, group } = this.release;
    group.visible = near(eye, ESCAPE.clutch, this.phone ? 37 : 61);
    if (group.visible) {
      const active = state.phase === 'vein' && state.branch === 'gates';
      const pulse = active ? 0.61 + 0.39 * Math.sin(6 * seconds) : 0.43;
      if (state.released) signal.color.setRGB(0.1, 2.26, 1.149);
      else signal.color.setRGB(4.71 * pulse, pulse * 0.353, 0.037);
      handle.rotation.z += ((state.released ? -4.91 : 0.758) - handle.rotation.z) * Math.min(1, 6 * dt);
    }
  }
}
