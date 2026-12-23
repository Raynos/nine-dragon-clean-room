// What moves in the rolling street: the red bar on its table, and the wheel that drives the rolls. Two draws.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BAR, middle, now, runs } from './bar';
import { AT, TABLE, TURN, WHEEL } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
const { mix, mx_noise_float, positionLocal, smoothstep, vec3 } = TSL as unknown as Record<string, any>;
export class Mill {
  readonly group = new THREE.Group(); private readonly bar: THREE.Mesh; private readonly wheel: THREE.Mesh; private readonly gone: { dispose(): void }[]; private turned = 0;
  constructor() {
    const { half, thick } = BAR, one = new THREE.BoxGeometry(thick * 2.4, thick * 2, half * 2, 1, 1, 12), hot = new THREE.MeshStandardNodeMaterial({ roughness: .8, metalness: 0 }), p = positionLocal;
    // orange in its middle, darker to the ends, with flecks of black scale
    const end = smoothstep(half, half - .9, p.z.abs()), scale = smoothstep(.12, .3, mx_noise_float(vec3(p.x.mul(9), p.y.mul(9), p.z.mul(5)))); hot.colorNode = vec3(.05, .03, .025); hot.emissiveNode = mix(vec3(1, .07, .01), vec3(1, .3, .06), end).mul(end.mul(2.2).add(.8)).mul(scale.mul(-.6).add(1));
    this.bar = new THREE.Mesh(one, hot); this.bar.name = 'bar in the rolls'; this.bar.position.y = TABLE.high + thick;
    const { r } = WHEEL, rim = new THREE.TorusGeometry(r - .09, .09, 8, 36), hub = new THREE.CylinderGeometry(.16, .16, .26, 14).rotateX(Math.PI / 2), arms = [0, 1, 2].map((i) => new THREE.BoxGeometry((r - .1) * 2, .09, .06).rotateZ(i * Math.PI / 3)), parts = [rim, hub, ...arms].map((g) => g.toNonIndexed()), all = mergeGeometries(parts)!, iron = new THREE.MeshStandardNodeMaterial({ color: 0x3a2f2a, roughness: .55, metalness: .6 });
    for (const g of [rim, hub, ...arms, ...parts]) g.dispose(); this.wheel = new THREE.Mesh(all, iron); this.wheel.name = 'wheel of the rolls'; this.wheel.rotation.y = Math.PI / 2; this.wheel.position.set(WHEEL.x, TABLE.high + .3 + .25, 0);
    this.group.name = 'the rolls'; this.group.position.set(...AT); this.group.rotation.y = TURN * Math.PI / 180; this.group.add(this.bar, this.wheel); this.gone = [one, hot, all, iron];
  }
  draw(dt: number): void { this.bar.position.z = middle(); this.turned += dt * (runs() ? 4.2 : 1.4); this.wheel.rotation.z = this.turned; this.bar.position.y = TABLE.high + BAR.thick + (runs() ? Math.sin(now() * 31) * .006 : 0); }
  end(): void { for (const g of this.gone) g.dispose(); this.group.clear(); }
}
