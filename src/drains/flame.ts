// The lamp as it is drawn (row K14): a flame in a glass, in his right hand, and one light that says the same on the walls.
// It decides nothing: `Lamp` (air.ts) has the numbers. The light is there from the start and only ever changes its power, for
// a light that comes or goes makes every material compile again.
import * as THREE from 'three/webgpu';
import { cameraPosition, clamp, float, mix, normalize, normalWorld, positionLocal, positionWorld, sin, smoothstep, time, uniform, uv, vec3, vec4 } from 'three/tsl';
import type { Hero } from '../hero/hero';
import { Doll } from '../town/jobs';
import type { Lamp } from './air';

/** the flame at its tallest, and how wide it is (m). Larger than life: he reads it from four metres behind */
export const FLAME = { tall: 0.27, wide: 0.05 };
const YELLOW = { light: new THREE.Color().setRGB(1, 0.55, 0.2), power: 5.5, reach: 13 }, BLUE = { light: new THREE.Color().setRGB(0.12, 0.32, 1), power: 2.6, reach: 5.2 };
const IRON = new THREE.MeshStandardNodeMaterial({ color: 0x2a2622, roughness: 0.6, metalness: 0.5 });

export class LampView {
  readonly group = new THREE.Group();
  /** it falls off slower than a real one: a wall at arm's length would go white, and the flame before it would be gone */
  readonly light = new THREE.PointLight(0xffffff, 0, YELLOW.reach, 1.2);
  private readonly tall = uniform(1); private readonly blue = uniform(0); private readonly lean = uniform(new THREE.Vector2()); private readonly lit = uniform(1);
  private readonly flame: THREE.Mesh; private readonly glow: THREE.Sprite;
  private t = 0;
  constructor() {
    const { tall, blue, lean, lit } = this;
    // a drop: round below, drawn out to a tip
    const shape = Array.from({ length: 15 }, (_, i) => { const y = i / 14; return new THREE.Vector2(i === 0 || i === 14 ? 0 : Math.sin(Math.PI * y ** 0.55) ** 0.9 * (1 - 0.25 * y), y); });
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), y = positionLocal.y;
    // the foot stays on the wick and the tip goes over: farther up, farther over, and no longer for it
    const over = y.mul(y).mul(0.55).add(y.mul(0.45)), side = lean.mul(over), down = float(1).sub(clamp(lean.length(), 0, 1).mul(0.2).mul(over)), high = tall.mul(FLAME.tall);
    const waver = sin(time.mul(11).add(y.mul(5))).mul(0.05).add(sin(time.mul(17.3).add(y.mul(3))).mul(0.03)).mul(y), wide = mix(float(0.55), float(1), tall).mul(FLAME.wide);
    m.positionNode = vec3(positionLocal.x.mul(wide).add(side.x.add(waver).mul(high)), y.mul(high).mul(down), positionLocal.z.mul(wide).add(side.y.add(waver.mul(0.7)).mul(high)));
    const face = clamp(normalWorld.dot(normalize(cameraPosition.sub(positionWorld))).abs(), 0, 1);
    // (yellow down to the wick: any blue in it means bad air)
    const yellow = mix(vec3(0.75, 0.24, 0.02), mix(vec3(1.05, 0.46, 0.05), vec3(0.95, 0.2, 0.01), smoothstep(0.25, 1, y)), smoothstep(0, 0.12, y)), cold = mix(vec3(0.03, 0.24, 1.3), vec3(0.01, 0.07, 1.1), y);
    m.colorNode = vec4(mix(yellow, cold, blue), smoothstep(0.02, 0.5, face).mul(lit));
    this.flame = new THREE.Mesh(new THREE.LatheGeometry(shape, 14), m); this.flame.frustumCulled = false;
    const g = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), far = uv().sub(0.5).length().mul(2);
    g.colorNode = vec4(mix(vec3(1, 0.5, 0.14), vec3(0.08, 0.26, 1), blue).mul(float(1).sub(smoothstep(0, 1, far)).pow(2.6)).mul(0.13).mul(tall).mul(lit), 1);
    this.glow = new THREE.Sprite(g); this.glow.scale.setScalar(0.75); this.glow.position.y = 0.1;
    // the lamp round it: a foot, a hood, four wires and a ring to hold it by
    const iron = (geo: THREE.BufferGeometry, y: number, x = 0, z = 0) => { const o = new THREE.Mesh(geo, IRON); o.position.set(x, y, z); this.group.add(o); };
    iron(new THREE.CylinderGeometry(0.075, 0.085, 0.05, 14), -0.03); iron(new THREE.CylinderGeometry(0.03, 0.09, 0.05, 14), 0.31);
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) iron(new THREE.CylinderGeometry(0.0035, 0.0035, 0.3, 5), 0.14, x * 0.078, z * 0.078);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.006, 6, 16), IRON); ring.position.y = 0.375; this.group.add(ring, this.flame, this.glow);
    // smoked glass, and only its far side is drawn: whatever stands behind the lamp, the flame is seen against the dark
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.3, 20, 1, true), new THREE.MeshBasicNodeMaterial({ color: 0x0a0705, transparent: true, opacity: 0.86, depthWrite: false, side: THREE.BackSide })); glass.position.y = 0.14; this.group.add(glass);
    glass.renderOrder = 1; this.glow.renderOrder = 2; this.flame.renderOrder = 3;
    this.light.position.y = 0.14; this.group.add(this.light);
  }
  /** `at`: the ring he holds it by */
  draw(lamp: Lamp, at: THREE.Vector3, dt: number): void {
    this.t += dt;
    this.group.position.set(at.x, at.y - 0.4, at.z);
    this.tall.value = Math.max(0.02, lamp.tall); this.blue.value = lamp.blue; this.lean.value.set(lamp.lean.x, lamp.lean.z); this.lit.value = lamp.lit ? 1 : 0; this.flame.visible = lamp.lit;
    const l = this.light, k = lamp.blue, unquiet = 1 + 0.05 * Math.sin(this.t * 11) + 0.03 * Math.sin(this.t * 23.7), small = 0.2 + 0.8 * lamp.tall;
    l.color.copy(YELLOW.light).lerp(BLUE.light, k);
    // (blue has shrunk already: its own power is what is left of it then)
    l.intensity = lamp.lit ? (YELLOW.power * small * (1 - k) + BLUE.power * (0.5 + lamp.tall) * k) * unquiet : 0;
    // blue, it is a small light round himself, and the dark comes closer with every step
    l.distance = YELLOW.reach * (0.5 + 0.5 * lamp.tall) * (1 - k) + BLUE.reach * (0.4 + 1.1 * lamp.tall) * k;
  }
}

const ACROSS = new THREE.Vector3(1, 0, 0);

/** His right arm holds it out, over whatever the rest of him does. */
export class LampArm {
  private readonly doll: Doll; private readonly turns: THREE.Quaternion[]; private readonly to = new THREE.Vector3(); private readonly bend = new THREE.Vector3(-0.6, -1, -0.2);
  private up = 1; private t = 0; private readonly nod = new THREE.Quaternion();
  constructor(private readonly hero: Hero) { this.doll = new Doll(hero.rig); this.turns = hero.bones.map((b) => b.quaternion); }
  /** after his body is posed. `free`: his hands have nothing else to do. `narrow`: an upright phone, where it must stay nearer. Gives the place of the lamp's ring */
  hold(dt: number, free: boolean, ring: THREE.Vector3, narrow = false, cough = 0): THREE.Vector3 {
    const { hero, doll } = this, { id } = hero.rig;
    if (cough > 0.01) {
      // bent over his own breath
      for (const [bone, by] of [['spine', 0.32], ['chest', 0.3], ['neck', 0.28]] as const) hero.bones[id[bone]].quaternion.multiply(this.nod.setFromAxisAngle(ACROSS, by * cough));
      hero.group.updateMatrixWorld(true);
    }
    this.t += dt; this.up += ((free ? 1 : 0) - this.up) * (1 - Math.exp(-9 * dt));
    if (this.up > 0.02) {
      doll.set(this.turns, hero.bones[0].position); doll.solve();
      const hand = doll.wp[id.handR], tall = hero.rig.m.H / 1.75;
      // out to the side and a little ahead, at the height of his eyes, so that his back is never in front of it
      this.to.set((narrow ? -0.26 : -0.5) * tall, (1.52 + 0.012 * Math.sin(this.t * 1.7)) * tall, (narrow ? 0.52 : 0.36) * tall).lerp(hand, 1 - this.up);
      doll.reach('armR', 'foreR', 'handR', this.to, this.bend);
      for (const b of ['armR', 'foreR']) hero.bones[id[b]].quaternion.copy(doll.q[id[b]]);
      hero.group.updateMatrixWorld(true);
    }
    // on the rungs it hangs from his belt
    hero.bones[id.handR].getWorldPosition(ring); ring.y -= 0.05;
    if (this.up < 0.98) ring.lerp(hero.bones[id.thighR].getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.1, 0)), 1 - this.up);
    return ring;
  }
}
