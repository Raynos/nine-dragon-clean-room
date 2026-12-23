// Smoke under the gate foundry's roof: three thin sheets one behind the other, so that the hall's end lies further off than the street's houses. One draw.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { GATE, HALL } from './hall';
import { FLOOR } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
const { attribute, cameraPosition, mix, mx_noise_float, positionWorld, smoothstep, uniform, uv, vec2, vec3 } = TSL as unknown as Record<string, any>;
/** how far from the gate each hangs, its height, and how thick it is at most */
const SHEETS = [[5, 14, .15], [13, 11, .13], [21, 8.5, .1]] as const;

export class Fume {
  readonly mesh: THREE.Mesh; private readonly t = uniform(0);
  constructor() {
    const at: number[] = [], uvs: number[] = [], thick: number[] = [], index: number[] = [];
    for (const [z, high, k] of SHEETS) { const n = at.length / 3; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) { at.push(HALL.west + (HALL.east - HALL.west) * u, .3 + high * v, z); uvs.push(u, v); thick.push(k); } index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('thick', new THREE.Float32BufferAttribute(thick, 1)); g.setIndex(index);
    const by = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), { x, y } = uv(), p = positionWorld, k = attribute('thick', 'float');
    const n = mx_noise_float(vec3(p.x.mul(.22).add(this.t.mul(.05)), p.y.mul(.3).sub(this.t.mul(.11)), p.z.mul(.2))).mul(.5).add(.62), rim = smoothstep(0, .16, x).mul(smoothstep(1, .84, x)).mul(smoothstep(0, .12, y)).mul(smoothstep(1, .45, y));
    // warm over the pit, violet towards the roof; and nothing of it right before the lens
    by.colorNode = mix(vec3(.42, .19, .08), vec3(.15, .115, .16), smoothstep(0, .55, y)); by.opacityNode = n.mul(rim).mul(k).mul(smoothstep(3, 10, vec2(p.x, p.z).sub(vec2(cameraPosition.x, cameraPosition.z)).length()));
    this.mesh = new THREE.Mesh(g, by); this.mesh.name = 'smoke of the hall'; this.mesh.position.set(GATE.x, FLOOR, GATE.z); this.mesh.rotation.y = GATE.turn * Math.PI / 180; this.mesh.renderOrder = 2;
  }
  draw(dt: number): void { this.t.value += Math.min(dt, .1); }
  end(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
