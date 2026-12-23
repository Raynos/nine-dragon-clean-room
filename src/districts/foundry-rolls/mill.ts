// What moves in the rolling street: the red bar on its table, the scale that flies off it between the rolls, and the wheel that drives them. Three draws.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BAR, heads, middle, now, pressed, runs } from './bar';
import { AT, TABLE, TURN, WHEEL } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
const { mix, mx_noise_float, positionLocal, smoothstep, uniform, vec3 } = TSL as unknown as Record<string, any>;
export class Mill {
  readonly group = new THREE.Group(); private readonly bar: THREE.Mesh; private readonly wheel: THREE.Mesh; private readonly gone: { dispose(): void }[]; private turned = 0; private readonly goes = uniform(1); private readonly scale: THREE.InstancedMesh;
  constructor(count: number) {
    const { half, thick } = BAR, one = new THREE.BoxGeometry(thick * 2.4, thick * 2, half * 2, 1, 1, 12), hot = new THREE.MeshStandardNodeMaterial({ roughness: .8, metalness: 0 }), p = positionLocal;
    // white where it runs first, orange behind, red at its end, with flecks of black scale
    const first = smoothstep(-.6, half * .8, p.z.mul(this.goes)), end = smoothstep(-half, -half + 1.6, p.z.mul(this.goes)), scale = smoothstep(.12, .3, mx_noise_float(vec3(p.x.mul(9), p.y.mul(9), p.z.mul(5)))); hot.colorNode = vec3(.05, .03, .025); hot.emissiveNode = mix(mix(vec3(.9, .03, .004), vec3(1, .15, .012), end), vec3(1, .66, .26), first).mul(first.mul(5.5).add(end.mul(3)).add(1.5)).mul(scale.mul(first.mul(.5).sub(.75)).add(1));
    this.bar = new THREE.Mesh(one, hot); this.bar.name = 'bar in the rolls'; this.bar.position.y = TABLE.high + thick;
    const { r } = WHEEL, rim = new THREE.TorusGeometry(r - .09, .09, 8, 36), hub = new THREE.CylinderGeometry(.16, .16, .26, 14).rotateX(Math.PI / 2), arms = [0, 1, 2].map((i) => new THREE.BoxGeometry((r - .1) * 2, .09, .06).rotateZ(i * Math.PI / 3)), parts = [rim, hub, ...arms].map((g) => g.toNonIndexed()), all = mergeGeometries(parts)!, iron = new THREE.MeshStandardNodeMaterial({ color: 0x3a2f2a, roughness: .55, metalness: .6 });
    for (const g of [rim, hub, ...arms, ...parts]) g.dispose(); this.wheel = new THREE.Mesh(all, iron); this.wheel.name = 'wheel of the rolls'; this.wheel.rotation.y = Math.PI / 2; this.wheel.position.set(WHEEL.x, TABLE.high + .3 + .25, 0);
    this.group.name = 'the rolls'; this.group.position.set(...AT); this.group.rotation.y = TURN * Math.PI / 180; const bead = new THREE.BoxGeometry(.014, .014, .07), glow = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(11, 4.2, .8) }); this.scale = new THREE.InstancedMesh(bead, glow, count); this.scale.name = 'scale off the bar'; this.scale.frustumCulled = false; this.scale.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scale.visible = false;
    this.group.add(this.bar, this.wheel, this.scale); this.gone = [one, hot, all, iron, bead, glow];
  }
  private readonly m = new THREE.Matrix4(); private readonly a = new THREE.Vector3(); private readonly b = new THREE.Vector3(); private readonly one = new THREE.Vector3(); private readonly q = new THREE.Quaternion(); private readonly z = new THREE.Vector3(0, 0, 1);
  /** each flies its own bow out of the rolls, the way the bar runs, and lies down on the paving */
  private flies(): void {
    this.scale.visible = pressed(); if (!this.scale.visible) return; const t = now(), to = heads();
    for (let i = 0; i < this.scale.count; i++) {
      const life = .4 + (i * 37 % 11) * .05, k = (t / life + i * .618) % 1, s = k * life, n = Math.floor(t / life + i * .618), out = ((i * 53 + n * 29) % 23 / 11 - 1) * 2.9, on = 1 + ((i * 31 + n * 17) % 19) * .24, rise = .4 + ((i * 29 + n * 7) % 13) * .3, y = TABLE.high + .1 + rise * s - 4.9 * s * s;
      this.a.set(out * s, Math.max(.02, y), to * (.35 + on * s)); this.b.set(out, rise - 9.8 * s, to * on).normalize(); this.q.setFromUnitVectors(this.z, this.b); this.scale.setMatrixAt(i, this.m.compose(this.a, this.q, this.one.setScalar(1 - k * .7)));
    }
    this.scale.instanceMatrix.needsUpdate = true;
  }
  draw(dt: number): void { this.goes.value = heads(); this.flies(); this.bar.position.z = middle(); this.turned += dt * (runs() ? 4.2 : 1.4); this.wheel.rotation.z = this.turned; this.bar.position.y = TABLE.high + BAR.thick + (runs() ? Math.sin(now() * 31) * .006 : 0); }
  end(): void { for (const g of this.gone) g.dispose(); this.scale.dispose(); this.group.clear(); }
}
