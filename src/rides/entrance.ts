// A pair of sliding pocket doors on the end of car 3. The yellow catch
// belongs to the lookout, so stays behind as the car leaves.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { lerp } from '../core/rng';
import { Shape } from '../look/parts/shape';
import { PAINTS, plain } from './cable-look';

export { GATE } from './cable-look';
export const TRAVEL = .815;
const enamel = plain(.92, .42, .049, { wet: .4, grime: .35 });
const { red, cream, bright, dark, iron, rubber } = PAINTS;
const ease = (from: number, to: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - k * 2);
};

/** In car space. One step aligning with the gate, then cross the sill
 *  straight and slow down facing Ho. All events are on this same clock. */
export class Crossing {
  readonly threshold: number;
  readonly duration: number;
  private readonly here: Vec;
  private readonly start: Vec;

  constructor(p: Vec) {
    this.start = { ...p };
    this.here = { x: p.x, y: Math.min(.64, Math.max(.03, p.y)), z: Math.max(8.37, p.z) };
    this.threshold = .69 + Math.hypot(p.x, this.here.z - 8.37) * .239;
    this.duration = this.threshold + 1.18;
  }

  at(t: number) {
    const p = this.here, before = this.threshold, u = t - before;
    const inStep = ease(.02, before, t);
    const inside = ease(.08, 1.18, u);
    const stride = Math.PI * (u * 3.5 + .23);
    const weight = ease(0, .22, t) * (1 - ease(.6, 1.14, u));
    const across = ease(-.37, 1.18, u);
    const feet = {
      x: p.x * (1 - inStep),
      y: lerp(this.start.y, .05, inStep),
      z: lerp(this.start.z, 8.37, inStep) * (1 - across) + 3.4 * across,
    };
    const sill = Math.exp(-((u + .015) ** 2) / .006);
    const eye = {
      x: p.x * (1 - inStep) + .62 * inside + .024 * weight * Math.sin(stride),
      y: 1.6 + p.y * (1 - inStep) + .033 * weight * Math.cos(2 * stride) - .04 * sill,
      z: lerp(p.z, 8.37, inStep) * (1 - across) + 3.05 * across,
    };
    // Two independent drives. The catch is already down before his
    // leading foot crosses. The heavier doors close once his coat is clear.
    return {
      feet, eye, roll: Math.sin(stride - .24) * weight * .009 + .004 * sill,
      pitchTo: 1.32 - .71 * (1 - ease(-.16, .59, u)), fov: 57 - 13 * ease(.36, 1.18, u),
      gate: ease(0, .34, t) * (1 - ease(.28, .68, u)),
      door: ease(.01, .51, t) * (1 - ease(.34, 1.09, u)),
    };
  }
}

function leaf(sign: number) {
  const s = new Shape(), g = new Shape();
  const a = sign < 0 ? -.799 : .01, b = sign < 0 ? -.01 : .799;
  const x = a + .09, r = b - .09, bottom = .86, top = 2.045;
  // Both panels run on the inside face, clear of the masonry sill.
  s.box([a, .035, 7.172], [b, .71, 7.24], red, { bevel: .016 });
  s.box([a, .7, 7.169], [b, .763, 7.246], bright, { bevel: .009 });
  s.box([a, .761, 7.172], [b, bottom, 7.24], cream);
  s.box([a, top, 7.172], [b, 2.294, 7.24], cream);
  for (const [l, h] of [[a, x], [r, b]]) {
    s.box([l, bottom, 7.172], [h, top, 7.24], cream);
    for (const y of [.819, 2.1]) s.box([l + .034, y, 7.24], [l + .056, y + .022, 7.251], bright);
  }
  // The dark back of the window rebate and the nickel strip on the seal.
  for (const y of [bottom, top]) s.box([x, y - .023, 7.164], [r, y + .023, 7.247], rubber);
  for (const u of [x, r]) s.box([u - .021, bottom, 7.164], [u + .021, top, 7.247], rubber);
  g.quad([x, bottom, 7.211], [r, bottom, 7.211], [r, top, 7.211], [x, top, 7.211], PAINTS.lamp);
  const seal = sign * .018;
  s.box([seal - .018, .034, 7.161], [seal + .018, 2.293, 7.253], rubber, { bevel: .008 });
  const pull = sign * .072;
  s.tube([[pull, .91, 7.239], [pull, .95, 7.282], [pull, 1.31, 7.282], [pull, 1.35, 7.239]], .013, bright, 7);
  // Worn buffing strip and a pressed, inset kick plate.
  s.box([a + .062, .101, 7.239], [b - .062, .32, 7.25], iron, { bevel: .005 });
  for (let i = 0; i < 4; i++) {
    const y = .13 + i * .048;
    s.box([a + .09, y, 7.249], [b - .09, y + .018, 7.258], bright, { bevel: .004 });
  }
  return { s, g };
}

export function entrance(materials: { steel: THREE.Material; glass: THREE.Material }) {
  const car = new THREE.Group();
  const add = (s: Shape) => {
    const mesh = new THREE.Mesh(s.build(), materials.steel);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  const leaves = [-1, 1].map((sign) => {
    const { s, g } = leaf(sign);
    const pane = new THREE.Mesh(g.build(), materials.glass);
    pane.renderOrder = 2;
    const part = new THREE.Group().add(add(s), pane);
    car.add(part);
    return { part, sign };
  });
  const bar = new Shape();
  bar.tube([[-.88, .76, 0], [.88, .76, 0]], .037, dark, 8, true);
  bar.tube([[-.88, .5, 0], [.88, .5, 0]], .018, iron, 7, true);
  for (let x = -.85; x < .8; x += .15) bar.tube([[x, .76, 0], [x + .078, .76, 0]], .0385, enamel, 8, true);
  for (const side of [-1, 1]) {
    const x = side * .82;
    bar.tube([[x, -.06, 0], [x, .76, 0]], .032, bright, 7);
    bar.tube([[x, .5, 0], [x - side * .26, .76, 0]], .016, iron, 6);
  }
  const quay = new THREE.Group(), slide = add(bar);
  quay.add(slide);
  car.name = 'car 3 sliding doors';
  quay.name = 'lookout boarding catch';
  return { car, quay, set(open: number, gate: number) {
    for (const { part, sign } of leaves) part.position.x = sign * TRAVEL * open;
    slide.position.y = -.86 * gate;
    slide.visible = gate < .95;
  } };
}
